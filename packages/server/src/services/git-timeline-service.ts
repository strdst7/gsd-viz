import path from 'node:path';
import { simpleGit, SimpleGit } from 'simple-git';
import type {
  ProjectSnapshot,
  TimelineCommitItem,
} from '@gsd-viz/shared';
import { PlanningParserEngine } from '../parser/engine.js';
import { parseRoadmap } from '../parser/roadmap.js';
import { parseState } from '../parser/state.js';
import { parseRequirements } from '../parser/requirements.js';

export class GitTimelineService {
  private workspaceRoot: string;
  private git: SimpleGit;
  private parserEngine: PlanningParserEngine;
  private cache: Map<string, ProjectSnapshot>;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    this.git = simpleGit(this.workspaceRoot);
    this.parserEngine = new PlanningParserEngine(this.workspaceRoot);
    this.cache = new Map();
  }

  public setWorkspaceRoot(newRoot: string): void {
    this.workspaceRoot = newRoot;
    this.git = simpleGit(newRoot);
    this.parserEngine = new PlanningParserEngine(newRoot);
    this.cache.clear();
  }

  /**
   * Retrieves commits touching .planning/ from git log.
   */
  public async getCommits(): Promise<TimelineCommitItem[]> {
    const headSha = (await this.git.revparse(['HEAD']).catch(() => '')).trim();
    const logResult = await this.git.log(['--', '.planning']);

    return logResult.all.map((c) => ({
      hash: c.hash,
      shortHash: c.hash.slice(0, 7),
      author: c.author_name || 'unknown',
      date: c.date,
      subject: c.message,
      stateType: headSha && c.hash === headSha ? 'COMMITTED_HEAD' : 'COMMITTED_HISTORICAL',
      filesChanged: [],
      phaseRef: c.message.match(/(?:phase\s*|feat\(|docs\(|fix\(|chore\()0*([0-9A-Za-z_-]+?)(?:-[0-9]+|\))/i)?.[1],
    }));
  }

  /**
   * Extracts historical planning files using non-destructive git show plumbing.
   */
  public async getSnapshot(commitHash: string): Promise<ProjectSnapshot> {
    if (!commitHash || typeof commitHash !== 'string') {
      throw new Error('Commit hash must be a non-empty string');
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(commitHash)) {
      throw new Error(`Invalid commit hash: "${commitHash}"`);
    }

    if (commitHash === 'working-tree' || commitHash === 'dirty') {
      return await this.parserEngine.parseWorkspace();
    }

    const resolvedHash = (await this.git.revparse([commitHash])).trim();
    if (this.cache.has(resolvedHash)) {
      return this.cache.get(resolvedHash)!;
    }

    let lsOutput = '';
    try {
      lsOutput = await this.git.raw(['ls-tree', '-r', '--name-only', resolvedHash, '.planning']);
    } catch {
      lsOutput = '';
    }

    const treeFiles = new Set(
      lsOutput
        .split(/\r?\n/)
        .map((s) => s.trim().replace(/^"|"$/g, ''))
        .filter((s) => s.length > 0 && s.startsWith('.planning/'))
    );

    const readGitFile = async (filePath: string): Promise<string | null> => {
      if (!treeFiles.has(filePath)) return null;
      try {
        return await this.git.show([`${resolvedHash}:${filePath}`]);
      } catch {
        return null;
      }
    };

    const [rawRoadmap, rawState, rawRequirements, rawProject] = await Promise.all([
      readGitFile('.planning/ROADMAP.md'),
      readGitFile('.planning/STATE.md'),
      readGitFile('.planning/REQUIREMENTS.md'),
      readGitFile('.planning/PROJECT.md'),
    ]);

    let projectName = path.basename(this.workspaceRoot);
    if (rawProject) {
      const titleMatch = rawProject.match(/^#\s*([^\r\n]+)/m);
      if (titleMatch && titleMatch[1].trim()) {
        projectName = titleMatch[1].trim();
      }
    }

    const roadmapData = rawRoadmap
      ? parseRoadmap(rawRoadmap)
      : { name: projectName, overview: '', phases: [] };

    const stateData = rawState
      ? parseState(rawState)
      : {
          activePhase: null,
          activePlan: null,
          currentPosition: '',
          decisions: [],
          blockers: [],
          metrics: {
            totalPhases: 0,
            completedPhases: 0,
            totalPlans: 0,
            completedPlans: 0,
            totalRequirements: 0,
            completedRequirements: 0,
            percentComplete: 0,
          },
        };

    const requirements = rawRequirements ? parseRequirements(rawRequirements) : [];
    stateData.metrics.totalRequirements = requirements.length;
    stateData.metrics.completedRequirements = requirements.filter(
      (r) => r.status === 'completed'
    ).length;

    const snapshot: ProjectSnapshot = {
      workspaceRoot: this.workspaceRoot,
      projectName,
      milestones: [
        {
          id: roadmapData.activeMilestone?.id || stateData.milestone || 'v1.0',
          name: roadmapData.activeMilestone?.name || stateData.milestone_name || 'Active Milestone',
          version: roadmapData.activeMilestone?.version || stateData.milestone || '1.0.0',
          status: 'in-progress',
          phases: roadmapData.phases,
        },
      ],
      phases: roadmapData.phases,
      requirements,
      state: stateData,
      lastUpdated: new Date().toISOString(),
    };

    this.cache.set(resolvedHash, snapshot);
    return snapshot;
  }
}
