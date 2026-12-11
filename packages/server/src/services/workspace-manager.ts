import fs from 'node:fs';
import path from 'node:path';
import type { DiscoveredProject } from '@gsd-viz/shared';
import { assertSafeWorkspacePath } from '../security/sandbox.js';
import { extractProjectSummary } from './project-scanner.js';
import { PlanningWatcher } from '../watcher/planning-watcher.js';
import { CollabDatabase, initCollabDatabase } from '../collab/index.js';
import { SSEHub } from '../streaming/sse-hub.js';
import { PlanningParserEngine } from '../parser/engine.js';

export interface WorkspaceManagerOptions {
  initialWorkspaceRoot: string;
  sseHub: SSEHub;
  enableWatcher?: boolean;
  collabDb?: CollabDatabase;
}

/**
 * WorkspaceManager service encapsulates the active workspace state (workspaceRoot, planningWatcher, collabDb)
 * and provides clean, leak-free async workspace switching with hot-rebound file watchers, sidecar SQLite DBs,
 * and SSE notifications across clients.
 */
export class WorkspaceManager {
  private currentRoot: string;
  private planningWatcher: PlanningWatcher | null = null;
  private collabDb: CollabDatabase;
  private sseHub: SSEHub;
  private enableWatcher: boolean;
  private currentProject: DiscoveredProject | null = null;
  private switchLock: Promise<DiscoveredProject> | null = null;

  constructor(options: WorkspaceManagerOptions) {
    this.currentRoot = assertSafeWorkspacePath(options.initialWorkspaceRoot, options.initialWorkspaceRoot);
    this.sseHub = options.sseHub;
    this.enableWatcher = options.enableWatcher !== false;
    this.collabDb = options.collabDb || initCollabDatabase(this.currentRoot);
  }

  /**
   * Initializes the initial workspace watcher and project metadata.
   */
  public async initialize(): Promise<void> {
    if (this.enableWatcher && !this.planningWatcher) {
      this.planningWatcher = new PlanningWatcher({
        workspaceRoot: this.currentRoot,
        sseHub: this.sseHub,
      });
      await this.planningWatcher.start();
    }

    try {
      this.currentProject = await extractProjectSummary(this.currentRoot);
    } catch {
      this.currentProject = null;
    }
  }

  public getWorkspaceRoot(): string {
    return this.currentRoot;
  }

  public getCollabDb(): CollabDatabase {
    return this.collabDb;
  }

  public getPlanningWatcher(): PlanningWatcher | null {
    return this.planningWatcher;
  }

  public getSSEHub(): SSEHub {
    return this.sseHub;
  }

  public getDiscoveredProject(): DiscoveredProject | null {
    return this.currentProject;
  }

  /**
   * Dynamically switches active workspace root.
   * Ensures sequential execution, cleans up existing watchers/sidecar connections,
   * reinitializes sidecar & watcher on target path, and broadcasts SSE updates.
   */
  public async switchWorkspace(newPath: string): Promise<DiscoveredProject> {
    // If a switch is already in progress, chain onto it to avoid concurrent race conditions
    while (this.switchLock) {
      try {
        await this.switchLock;
      } catch {
        // previous error handled
      }
    }

    const switchPromise = this.performSwitch(newPath);
    this.switchLock = switchPromise;
    try {
      return await switchPromise;
    } finally {
      this.switchLock = null;
    }
  }

  private async performSwitch(newPath: string): Promise<DiscoveredProject> {
    if (!newPath || typeof newPath !== 'string' || !newPath.trim()) {
      throw new Error('Target workspace path must be a non-empty string');
    }

    // Resolve and canonicalize path
    const resolvedPath = path.resolve(newPath);

    // Validate that directory exists
    let stat: fs.Stats;
    try {
      stat = await fs.promises.stat(resolvedPath);
      if (!stat.isDirectory()) {
        throw new Error(`Target path '${newPath}' is not a directory`);
      }
    } catch (err: any) {
      throw new Error(`Target path '${newPath}' does not exist or is inaccessible: ${err.message}`);
    }

    // Validate that .planning folder exists
    const planningDir = path.join(resolvedPath, '.planning');
    try {
      const planningStat = await fs.promises.stat(planningDir);
      if (!planningStat.isDirectory()) {
        throw new Error(`Directory '${resolvedPath}' is missing a valid .planning/ directory`);
      }
    } catch {
      throw new Error(`Directory '${resolvedPath}' is missing a valid .planning/ directory`);
    }

    const canonicalRoot = assertSafeWorkspacePath(resolvedPath, resolvedPath);

    // 1. Teardown existing watcher to prevent file descriptor leaks
    if (this.planningWatcher) {
      await this.planningWatcher.close();
      this.planningWatcher = null;
    }

    // 2. Teardown old SQLite sidecar connection to release file lock / WAL
    if (this.collabDb) {
      this.collabDb.close();
    }

    // 3. Initialize new CollabDatabase for the new repository
    this.collabDb = initCollabDatabase(canonicalRoot);

    // 4. Update workspace root
    this.currentRoot = canonicalRoot;

    // 5. Reinitialize PlanningWatcher if enabled
    if (this.enableWatcher) {
      this.planningWatcher = new PlanningWatcher({
        workspaceRoot: canonicalRoot,
        sseHub: this.sseHub,
      });
      await this.planningWatcher.start();
    }

    // 6. Extract new project metadata summary
    const projectSummary = await extractProjectSummary(canonicalRoot);
    this.currentProject = projectSummary;

    // 7. Parse full snapshot for dashboard hydration
    const parserEngine = new PlanningParserEngine(canonicalRoot);
    let snapshot;
    try {
      snapshot = await parserEngine.parseWorkspace();
    } catch (err) {
      // In case workspace parsing fails, create minimal fallback snapshot
      snapshot = {
        workspaceRoot: canonicalRoot,
        projectName: projectSummary.name,
        milestones: [],
        phases: [],
        requirements: [],
        state: {
          activePhase: null,
          activePlan: null,
          decisions: [],
          blockers: [],
          metrics: {
            totalPhases: projectSummary.progress.phases,
            completedPhases: projectSummary.progress.completedPhases,
            totalPlans: projectSummary.progress.plans,
            completedPlans: projectSummary.progress.completedPlans,
            totalRequirements: 0,
            completedRequirements: 0,
            percentComplete: projectSummary.progress.percent,
          },
        },
        lastUpdated: new Date().toISOString(),
      };
    }

    // 8. Broadcast SSE notifications to all connected clients
    this.sseHub.broadcast('project:switched', { project: projectSummary });
    this.sseHub.broadcast('STATE_SNAPSHOT', snapshot);

    return projectSummary;
  }

  /**
   * Disposes all resources on server shutdown.
   */
  public async close(): Promise<void> {
    if (this.planningWatcher) {
      await this.planningWatcher.close();
      this.planningWatcher = null;
    }
    if (this.collabDb) {
      this.collabDb.close();
    }
  }
}
