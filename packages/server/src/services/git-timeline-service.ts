import path from 'node:path';
import { simpleGit, SimpleGit } from 'simple-git';
import type {
  ProjectSnapshot,
  TimelineCommitItem,
  TimelineCommitsResponse,
  TimelineSnapshotResponse,
  Phase,
  Plan,
} from '@gsd-viz/shared';
import { PlanningParserEngine } from '../parser/engine.js';
import { parseRoadmap } from '../parser/roadmap.js';
import { parsePlan } from '../parser/plan.js';
import { parseState } from '../parser/state.js';
import { parseRequirements } from '../parser/requirements.js';

export interface GitTimelineServiceOptions {
  capacity?: number;
}

/**
 * Extracts phase reference from commit subject (e.g. docs(44): ... -> 44)
 */
function extractPhaseRef(subject: string): string | undefined {
  const match = subject.match(
    /(?:phase\s*|feat\(|docs\(|fix\(|chore\()0*([0-9A-Za-z_-]+?)(?:-[0-9]+|\))/i
  );
  return match ? match[1] : undefined;
}

export class GitTimelineService {
  private workspaceRoot: string;
  private git: SimpleGit;
  private parserEngine: PlanningParserEngine;
  private cache: Map<string, ProjectSnapshot>;
  private readonly lruCapacity: number;
  private cacheHits: number = 0;
  private cacheMisses: number = 0;

  constructor(workspaceRoot: string, options?: GitTimelineServiceOptions) {
    this.workspaceRoot = workspaceRoot;
    this.git = simpleGit(this.workspaceRoot);
    this.parserEngine = new PlanningParserEngine(this.workspaceRoot);
    this.cache = new Map();
    this.lruCapacity = options?.capacity ?? 50;
  }

  public setWorkspaceRoot(newRoot: string): void {
    this.workspaceRoot = newRoot;
    this.git = simpleGit(newRoot);
    this.parserEngine = new PlanningParserEngine(newRoot);
    this.clearCache();
  }

  public getCacheStats(): { size: number; capacity: number; hits: number; misses: number } {
    return {
      size: this.cache.size,
      capacity: this.lruCapacity,
      hits: this.cacheHits,
      misses: this.cacheMisses,
    };
  }

  public clearCache(): void {
    this.cache.clear();
    this.cacheHits = 0;
    this.cacheMisses = 0;
  }

  public setCachedSnapshot(hash: string, snapshot: ProjectSnapshot): void {
    this.cacheSet(hash, snapshot);
  }

  private cacheGet(key: string, countMiss: boolean = true): ProjectSnapshot | undefined {
    if (!this.cache.has(key)) {
      if (countMiss) {
        this.cacheMisses++;
      }
      return undefined;
    }
    const val = this.cache.get(key)!;
    // Promote to most-recently-used
    this.cache.delete(key);
    this.cache.set(key, val);
    this.cacheHits++;
    return val;
  }

  private cacheSet(key: string, val: ProjectSnapshot): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    this.cache.set(key, val);
    if (this.cache.size > this.lruCapacity) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
  }

  /**
   * Retrieves timeline commits touching .planning/, classified with the 3-state domain model:
   * DIRTY_WORKING_TREE, COMMITTED_HEAD, and COMMITTED_HISTORICAL.
   */
  public async getCommits(options?: { signal?: AbortSignal }): Promise<TimelineCommitItem[]> {
    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // 1. Detect uncommitted staged, unstaged, or untracked changes in .planning/
    const status = await this.git.status(['--', '.planning']);

    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // 2. Query current HEAD commit hash
    let headSha = '';
    try {
      headSha = (await this.git.revparse(['HEAD'])).trim();
    } catch {
      // Empty repo or detached HEAD
    }

    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // 3. Query commit log touching .planning/
    const logResult = await this.git.log(['--', '.planning']);

    const commits: TimelineCommitItem[] = logResult.all.map((c) => {
      return {
        hash: c.hash,
        shortHash: c.hash.slice(0, 7),
        author: c.author_name || 'unknown',
        date: c.date,
        subject: c.message,
        stateType: 'COMMITTED_HISTORICAL',
        filesChanged: [],
        phaseRef: extractPhaseRef(c.message),
      };
    });

    // Tag COMMITTED_HEAD on commit matching current branch HEAD
    let hasHead = false;
    for (const item of commits) {
      if (headSha && item.hash === headSha) {
        item.stateType = 'COMMITTED_HEAD';
        hasHead = true;
      }
    }
    // Fallback: If HEAD commit did not touch .planning itself, tag the newest recorded planning commit
    if (!hasHead && commits.length > 0) {
      commits[0].stateType = 'COMMITTED_HEAD';
    }

    // Synthesize DIRTY_WORKING_TREE commit at top if uncommitted changes exist in .planning/
    if (!status.isClean() && status.files.length > 0) {
      const dirtyFiles = status.files.map((f) => f.path);
      const dirtyItem: TimelineCommitItem = {
        hash: 'working-tree',
        shortHash: 'DIRTY',
        author: 'Working Tree',
        date: new Date().toISOString(),
        subject: 'Uncommitted Working Tree Changes',
        stateType: 'DIRTY_WORKING_TREE',
        filesChanged: dirtyFiles,
      };
      commits.unshift(dirtyItem);
    }

    return commits;
  }

  /**
   * Returns a complete TimelineCommitsResponse payload including metadata flags.
   */
  public async getCommitsResponse(options?: {
    signal?: AbortSignal;
  }): Promise<TimelineCommitsResponse> {
    const commits = await this.getCommits(options);
    const dirty = commits.find((c) => c.stateType === 'DIRTY_WORKING_TREE');
    return {
      commits,
      hasWorkingTreeDiff: !!dirty,
      workingTreeChangesCount: dirty ? dirty.filesChanged.length : 0,
      totalCommits: commits.length,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Retrieves a ProjectSnapshot for a given commit hash or 'working-tree'.
   * Uses non-destructive git plumbing (git show / git ls-tree) without modifying or checking out the working tree.
   */
  public async getSnapshot(
    commitHash: string,
    options?: { signal?: AbortSignal }
  ): Promise<ProjectSnapshot> {
    if (!commitHash || typeof commitHash !== 'string') {
      throw new Error('Commit hash must be a non-empty string');
    }

    // T-44-01: Validate commit hash parameter format strictly
    if (!/^[a-zA-Z0-9_.~^-]+$/.test(commitHash)) {
      throw new Error(`Invalid commit hash: "${commitHash}"`);
    }

    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // Handle live working tree snapshot
    if (commitHash === 'working-tree' || commitHash === 'dirty') {
      return await this.parserEngine.parseWorkspace();
    }

    // Check LRU cache directly by commitHash first to avoid child process spawn on cache hit
    const directCached = this.cacheGet(commitHash, false);
    if (directCached) {
      return directCached;
    }

    // Resolve canonical commit hash
    let resolvedHash: string;
    try {
      resolvedHash = (await this.git.revparse([commitHash])).trim();
    } catch (err: any) {
      throw new Error(`Failed to resolve commit hash ${commitHash}: ${err.message}`);
    }

    // Check LRU cache by resolved hash (recording miss if absent)
    const cached = this.cacheGet(resolvedHash, true);
    if (cached) {
      return cached;
    }

    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // List all planning files in this historical commit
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

    // If .planning/ is absent (e.g. commit made prior to GSD initialization), return an empty snapshot
    if (treeFiles.size === 0) {
      const emptySnapshot: ProjectSnapshot = {
        workspaceRoot: this.workspaceRoot,
        projectName: path.basename(this.workspaceRoot),
        milestones: [],
        phases: [],
        requirements: [],
        state: {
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
        },
        lastUpdated: new Date().toISOString(),
      };
      this.cacheSet(resolvedHash, emptySnapshot);
      return emptySnapshot;
    }

    const readGitFile = async (filePath: string): Promise<string | null> => {
      if (!treeFiles.has(filePath)) return null;
      try {
        return await this.git.show([`${resolvedHash}:${filePath}`]);
      } catch {
        return null;
      }
    };

    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // Extract core planning files
    const [rawRoadmap, rawState, rawRequirements, rawProject] = await Promise.all([
      readGitFile('.planning/ROADMAP.md'),
      readGitFile('.planning/STATE.md'),
      readGitFile('.planning/REQUIREMENTS.md'),
      readGitFile('.planning/PROJECT.md'),
    ]);

    if (options?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    // Project name
    let projectName = path.basename(this.workspaceRoot);
    if (rawProject) {
      const titleMatch = rawProject.match(/^#\s*([^\r\n]+)/m);
      if (titleMatch && titleMatch[1].trim()) {
        projectName = titleMatch[1].trim();
      }
    }

    // ROADMAP
    let roadmapData = rawRoadmap
      ? parseRoadmap(rawRoadmap)
      : { name: projectName, overview: '', phases: [] };

    if (roadmapData.phases.length === 0) {
      const archivedRoadmaps = Array.from(treeFiles)
        .filter(
          (f) =>
            f.startsWith('.planning/milestones/') &&
            (f.endsWith('-ROADMAP.md') || f.endsWith('/ROADMAP.md'))
        )
        .sort()
        .reverse();
      if (archivedRoadmaps.length > 0) {
        const rawArchived = await readGitFile(archivedRoadmaps[0]);
        if (rawArchived) {
          const parsedArchived = parseRoadmap(rawArchived);
          if (parsedArchived.phases.length > 0) {
            roadmapData = parsedArchived;
          }
        }
      }
    }

    // STATE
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

    // REQUIREMENTS
    let requirements = rawRequirements ? parseRequirements(rawRequirements) : [];
    if (requirements.length === 0) {
      const archivedReqs = Array.from(treeFiles)
        .filter(
          (f) =>
            f.startsWith('.planning/milestones/') &&
            (f.endsWith('-REQUIREMENTS.md') || f.endsWith('/REQUIREMENTS.md'))
        )
        .sort()
        .reverse();
      if (archivedReqs.length > 0) {
        const rawArchivedReq = await readGitFile(archivedReqs[0]);
        if (rawArchivedReq) {
          requirements = parseRequirements(rawArchivedReq);
        }
      }
    }

    stateData.metrics.totalRequirements = requirements.length;
    stateData.metrics.completedRequirements = requirements.filter(
      (r) => r.status === 'completed'
    ).length;

    // Discover phase directories and plan files from treeFiles
    const phaseDirMap = new Map<
      string,
      { dirPath: string; folderName: string; planFiles: string[] }
    >();

    for (const filePath of treeFiles) {
      const m = filePath.match(/^(\.planning\/(?:milestones\/[^/]+-phases|phases)\/([^/]+))\/(.*)$/);
      if (!m) continue;
      const dirPath = m[1];
      const folderName = m[2];
      const fileName = m[3];

      let dirInfo = phaseDirMap.get(dirPath);
      if (!dirInfo) {
        dirInfo = { dirPath, folderName, planFiles: [] };
        phaseDirMap.set(dirPath, dirInfo);
      }

      if (fileName.endsWith('-PLAN.md') || fileName === 'PLAN.md') {
        dirInfo.planFiles.push(fileName);
      }
    }

    const phasesMap = new Map<string | number, Phase>();
    for (const p of roadmapData.phases) {
      phasesMap.set(p.number, { ...p, plans: [] });
    }

    // Collect all plan file paths to read concurrently
    const allPlanFilePaths: string[] = [];
    for (const dirInfo of phaseDirMap.values()) {
      for (const planFile of dirInfo.planFiles) {
        allPlanFilePaths.push(`${dirInfo.dirPath}/${planFile}`);
      }
    }

    // Read all plan files in parallel
    const planContents = await Promise.all(
      allPlanFilePaths.map((filePath) => readGitFile(filePath))
    );
    const planContentMap = new Map<string, string>();
    for (let i = 0; i < allPlanFilePaths.length; i++) {
      const content = planContents[i];
      if (content) {
        planContentMap.set(allPlanFilePaths[i], content);
      }
    }

    // Process all phase directories
    for (const dirInfo of phaseDirMap.values()) {
      const folderMatch = dirInfo.folderName.match(/^0*([0-9A-Za-z_-]+?)(?:-(.*))?$/);
      const rawNum = folderMatch ? folderMatch[1] : dirInfo.folderName;
      const phaseNum = isNaN(Number(rawNum)) ? rawNum : Number(rawNum);

      let phase = phasesMap.get(phaseNum);
      if (!phase) {
        phase = phasesMap.get(Number(rawNum)) || phasesMap.get(String(rawNum));
      }

      if (phase) {
        phase.slug = dirInfo.folderName;
      } else {
        if (roadmapData.phases.length === 0) {
          phase = {
            number: phaseNum,
            name:
              folderMatch && folderMatch[2] ? folderMatch[2].replace(/-/g, ' ') : dirInfo.folderName,
            slug: dirInfo.folderName,
            status: 'planned',
            requirements: [],
            plans: [],
          };
          phasesMap.set(phaseNum, phase);
        } else {
          continue;
        }
      }

      // Check verification marker in treeFiles
      const hasVerification =
        treeFiles.has(`${dirInfo.dirPath}/VERIFICATION.md`) ||
        Array.from(treeFiles).some(
          (f) => f.startsWith(`${dirInfo.dirPath}/`) && f.endsWith('-VERIFICATION.md')
        );

      const plans: Plan[] = [];
      for (const planFile of dirInfo.planFiles) {
        const planFilePath = `${dirInfo.dirPath}/${planFile}`;
        const rawPlan = planContentMap.get(planFilePath);
        if (rawPlan) {
          const parsedPlan = parsePlan(rawPlan, planFile);

          const expectedSummary = planFile.replace(/-PLAN\.md$/i, '-SUMMARY.md');
          const hasSummary =
            treeFiles.has(`${dirInfo.dirPath}/${expectedSummary}`) ||
            (treeFiles.has(`${dirInfo.dirPath}/SUMMARY.md`) && dirInfo.planFiles.length === 1);

          if (hasSummary || hasVerification) {
            parsedPlan.status = 'completed';
            for (const t of parsedPlan.tasks) {
              t.status = 'completed';
            }
          }
          plans.push(parsedPlan);
        }
      }

      // Sort plans by wave then id
      plans.sort((a, b) => {
        if (a.wave !== b.wave) return a.wave - b.wave;
        return String(a.id).localeCompare(String(b.id));
      });

      phase.plans = plans;

      if (phase.status === 'planned' && plans.length > 0) {
        const allCompleted = plans.every((p) => p.status === 'completed');
        if (allCompleted || hasVerification) {
          phase.status = 'completed';
        } else if (plans.some((p) => p.status === 'in-progress' || p.status === 'completed')) {
          phase.status = 'in-progress';
        }
      }
    }

    const phases = Array.from(phasesMap.values()).sort((a, b) => {
      if (typeof a.number === 'number' && typeof b.number === 'number') {
        return a.number - b.number;
      }
      return String(a.number).localeCompare(String(b.number));
    });

    if (stateData.metrics.totalPhases === 0) {
      stateData.metrics.totalPhases = phases.length;
      stateData.metrics.completedPhases = phases.filter((p) => p.status === 'completed').length;
    }
    const allPlans = phases.flatMap((p) => p.plans);
    if (stateData.metrics.totalPlans === 0) {
      stateData.metrics.totalPlans = allPlans.length;
      stateData.metrics.completedPlans = allPlans.filter((p) => p.status === 'completed').length;
    }

    const milestones = [
      {
        id: roadmapData.activeMilestone?.id || stateData.milestone || 'v1.0',
        name: roadmapData.activeMilestone?.name || stateData.milestone_name || 'Active Milestone',
        version: roadmapData.activeMilestone?.version || stateData.milestone || '1.0.0',
        status:
          phases.length > 0 && phases.every((p) => p.status === 'completed')
            ? ('completed' as const)
            : ('in-progress' as const),
        phases,
      },
    ];

    const snapshot: ProjectSnapshot = {
      workspaceRoot: this.workspaceRoot,
      projectName,
      milestones,
      phases,
      requirements,
      state: stateData,
      lastUpdated: new Date().toISOString(),
    };

    this.cacheSet(resolvedHash, snapshot);
    return snapshot;
  }

  /**
   * Returns a complete TimelineSnapshotResponse including commit item and cached status.
   */
  public async getSnapshotResponse(
    commitHash: string,
    options?: { signal?: AbortSignal }
  ): Promise<TimelineSnapshotResponse> {
    if (!commitHash || typeof commitHash !== 'string') {
      throw new Error('Commit hash must be a non-empty string');
    }

    if (!/^[a-zA-Z0-9_.~^-]+$/.test(commitHash)) {
      throw new Error(`Invalid commit hash: "${commitHash}"`);
    }

    let resolvedHash = commitHash;
    if (commitHash !== 'working-tree' && commitHash !== 'dirty') {
      resolvedHash = (await this.git.revparse([commitHash])).trim();
    }

    const isCached = this.cache.has(resolvedHash);
    const snapshot = await this.getSnapshot(commitHash, options);

    const commits = await this.getCommits(options);
    const commitItem = commits.find((c) => c.hash === resolvedHash || c.hash === commitHash) || {
      hash: resolvedHash,
      shortHash: resolvedHash.slice(0, 7),
      author: 'Unknown',
      date: new Date().toISOString(),
      subject: `Commit ${resolvedHash.slice(0, 7)}`,
      stateType: 'COMMITTED_HISTORICAL' as const,
      filesChanged: [],
    };

    return {
      commit: commitItem,
      snapshot,
      cached: isCached,
    };
  }
}
