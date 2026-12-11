import fs from 'node:fs/promises';
import syncFs from 'node:fs';
import path from 'node:path';
import type { ProjectSnapshot, Phase, Plan } from '@gsd-viz/shared';
import { assertSafeWorkspacePath } from '../security/sandbox.js';
import { readFileWithRetry } from './retry.js';
import { parseRoadmap } from './roadmap.js';
import { parsePlan } from './plan.js';
import { parseState } from './state.js';
import { parseRequirements } from './requirements.js';

export class PlanningParserEngine {
  private workspaceRoot: string;
  private planningDir: string;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = assertSafeWorkspacePath(workspaceRoot, workspaceRoot);
    this.planningDir = path.join(this.workspaceRoot, '.planning');
  }

  /**
   * Concurrently ingests all GSD planning files and returns a unified ProjectSnapshot.
   */
  async parseWorkspace(): Promise<ProjectSnapshot> {
    const roadmapPath = path.join(this.planningDir, 'ROADMAP.md');
    const statePath = path.join(this.planningDir, 'STATE.md');
    const requirementsPath = path.join(this.planningDir, 'REQUIREMENTS.md');
    const phasesDirPath = path.join(this.planningDir, 'phases');

    const [rawRoadmap, rawState] = await Promise.all([
      this.safeReadFile(roadmapPath),
      this.safeReadFile(statePath),
    ]);

    let rawRequirements = await this.safeReadFile(requirementsPath);

    // If REQUIREMENTS.md was archived upon milestone completion, check .planning/milestones/
    if (!rawRequirements) {
      try {
        const milestonesDir = path.join(this.planningDir, 'milestones');
        if (syncFs.existsSync(milestonesDir)) {
          const files = await fs.readdir(milestonesDir);
          const reqFile = files.filter((f) => f.endsWith('-REQUIREMENTS.md') || f === 'REQUIREMENTS.md').sort().reverse()[0];
          if (reqFile) {
            rawRequirements = await this.safeReadFile(path.join(milestonesDir, reqFile));
          }
        }
      } catch {
        // Fallback to empty if milestones directory inaccessible
      }
    }

    let roadmapData = rawRoadmap
      ? parseRoadmap(rawRoadmap)
      : { name: path.basename(this.workspaceRoot), overview: '', phases: [] };

    // If ROADMAP.md has no active phases (e.g., archived upon milestone completion), check milestones/
    if (roadmapData.phases.length === 0) {
      try {
        const milestonesDir = path.join(this.planningDir, 'milestones');
        if (syncFs.existsSync(milestonesDir)) {
          const files = await fs.readdir(milestonesDir);
          const roadFile = files.filter((f) => f.endsWith('-ROADMAP.md') || f === 'ROADMAP.md').sort().reverse()[0];
          if (roadFile) {
            const rawArchivedRoadmap = await this.safeReadFile(path.join(milestonesDir, roadFile));
            if (rawArchivedRoadmap) {
              const parsedArchived = parseRoadmap(rawArchivedRoadmap);
              if (parsedArchived.phases.length > 0) {
                roadmapData = parsedArchived;
              }
            }
          }
        }
      } catch {
        // Fallback to empty if milestones directory inaccessible
      }
    }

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

    // Update requirements counts in state metrics
    stateData.metrics.totalRequirements = requirements.length;
    stateData.metrics.completedRequirements = requirements.filter(
      (r) => r.status === 'completed'
    ).length;

    // Discover and parse all phase directories and plans
    const phases = await this.discoverAndParsePhases(
      phasesDirPath,
      roadmapData.phases,
      stateData.activePhase
    );

    // Update phase/plan counts if not already present
    if (stateData.metrics.totalPhases === 0) {
      stateData.metrics.totalPhases = phases.length;
      stateData.metrics.completedPhases = phases.filter((p) => p.status === 'completed').length;
    }
    const allPlans = phases.flatMap((p) => p.plans);
    if (stateData.metrics.totalPlans === 0) {
      stateData.metrics.totalPlans = allPlans.length;
      stateData.metrics.completedPlans = allPlans.filter((p) => p.status === 'completed').length;
    }

    // Extract real project name from PROJECT.md if available
    let realProjectName = path.basename(this.workspaceRoot);
    const projectMdPath = path.join(this.planningDir, 'PROJECT.md');
    try {
      const rawProject = await this.safeReadFile(projectMdPath);
      if (rawProject) {
        const titleMatch = rawProject.match(/^#\s*([^\r\n]+)/m);
        if (titleMatch && titleMatch[1].trim()) {
          realProjectName = titleMatch[1].trim();
        }
      }
    } catch {
      // Fallback to directory name
    }

    // Discover milestones from .planning/MILESTONES.md, .planning/milestones/, active ROADMAP.md, and STATE.md
    const { milestones, phasesByNumber } = await this.discoverMilestones(roadmapData, phases, stateData);
    const populatedPhases = phases.map((p) => phasesByNumber.get(p.number) || p);

    return {
      workspaceRoot: this.workspaceRoot,
      projectName: realProjectName,
      milestones,
      phases: populatedPhases,
      requirements,
      state: stateData,
      lastUpdated: new Date().toISOString(),
    };
  }

  /**
   * Discovers and structures historical/archived milestones alongside the active milestone.
   */
  private async discoverMilestones(
    activeRoadmap: {
      name: string;
      activeMilestone?: { id: string; name: string; version?: string; status: any };
      milestoneEntries?: Array<{ id: string; name: string; version?: string; status: any }>;
      phases: Phase[];
    },
    allPhases: Phase[],
    stateData?: { milestone?: string; milestone_name?: string }
  ): Promise<{ milestones: any[]; phasesByNumber: Map<string | number, Phase> }> {
    const milestones: any[] = [];
    const phasesByNumber = new Map<string | number, Phase>();
    for (const p of allPhases) {
      phasesByNumber.set(p.number, p);
      phasesByNumber.set(String(p.number), p);
    }

    const milestonesDir = path.join(this.planningDir, 'milestones');
    const milestonesMdPath = path.join(this.planningDir, 'MILESTONES.md');

    // 1. Read MILESTONES.md summary if present
    const archivedSummaries = new Map<string, { id: string; name: string; status: 'completed' | 'planned' | 'in-progress' }>();
    try {
      const rawMilestonesMd = await this.safeReadFile(milestonesMdPath);
      if (rawMilestonesMd) {
        const lines = rawMilestonesMd.split('\n');
        let currentM: any = null;
        for (const line of lines) {
          const h2Match = line.match(/^##\s+([^\r\n]+)/);
          if (h2Match) {
            if (currentM) archivedSummaries.set(currentM.id, currentM);
            const title = h2Match[1].trim();
            const idMatch = title.match(/^(v[0-9A-Za-z_.-]+)/i);
            const mId = idMatch ? idMatch[1] : title;
            currentM = {
              id: mId,
              name: title,
              status: 'completed',
            };
            continue;
          }
          if (currentM) {
            const statusMatch = line.match(/^\s*-\s*\*\*Status:\*\*\s*([^\r\n]+)/i);
            if (statusMatch) {
              const s = statusMatch[1].toLowerCase();
              if (s.includes('complete')) currentM.status = 'completed';
              else if (s.includes('progress') || s.includes('active')) currentM.status = 'in-progress';
            }
          }
        }
        if (currentM) archivedSummaries.set(currentM.id, currentM);
      }
    } catch {
      // Ignore
    }

    // 2. Discover archived milestones from .planning/milestones/
    if (syncFs.existsSync(milestonesDir)) {
      try {
        const entries = await fs.readdir(milestonesDir);
        const archivedRoadmaps = entries.filter((f) => f.endsWith('-ROADMAP.md'));
        for (const rFile of archivedRoadmaps) {
          const match = rFile.match(/^(v[0-9A-Za-z_.-]+)-ROADMAP\.md$/i);
          const mId = match ? match[1] : rFile.replace('-ROADMAP.md', '');
          const summary = archivedSummaries.get(mId);

          let mPhases: Phase[] = [];
          const rawArchived = await this.safeReadFile(path.join(milestonesDir, rFile));
          if (rawArchived) {
            const parsedArchived = parseRoadmap(rawArchived);
            mPhases = parsedArchived.phases.map((p) => {
              // Try to find matching phase from allPhases if it belongs to this milestone
              const live = phasesByNumber.get(p.number);
              return live || p;
            });
          }

          // Discover and parse plans from archived milestone phases folder, e.g. ${mId}-phases
          const archivedPhasesDir = path.join(milestonesDir, `${mId}-phases`);
          if (syncFs.existsSync(archivedPhasesDir)) {
            const parsedArchivedPhases = await this.discoverAndParsePhases(archivedPhasesDir, mPhases);
            if (mPhases.length > 0) {
              mPhases = parsedArchivedPhases.filter((p) => mPhases.some((orig) => orig.number === p.number));
            } else {
              mPhases = parsedArchivedPhases;
            }
            for (const p of mPhases) {
              phasesByNumber.set(p.number, p);
              phasesByNumber.set(String(p.number), p);
            }
          }

          milestones.push({
            id: mId,
            name: summary?.name || `${mId} Release`,
            version: mId,
            status: summary?.status || 'completed',
            phases: mPhases,
          });
        }
      } catch {
        // Ignore
      }
    }

    // 3. Populate any additional milestones declared in ROADMAP.md list
    if (activeRoadmap.milestoneEntries) {
      for (const entry of activeRoadmap.milestoneEntries) {
        const existing = milestones.find((m) => m.id === entry.id);
        if (!existing) {
          milestones.push({
            id: entry.id,
            name: entry.name,
            version: entry.version || entry.id,
            status: entry.status,
            phases: [],
          });
        }
      }
    }

    // 4. Resolve Active Milestone: from ROADMAP activeMilestone or STATE.md
    let activeId: string | null = null;
    let activeName: string | null = null;

    if (activeRoadmap.activeMilestone) {
      activeId = activeRoadmap.activeMilestone.id;
      activeName = activeRoadmap.activeMilestone.name;
    } else if (stateData?.milestone) {
      activeId = stateData.milestone;
      activeName = stateData.milestone_name ? `${activeId} — ${stateData.milestone_name}` : `${activeId} Active`;
    }

    // Do not include phases that already belong to archived milestones in active milestone
    const archivedPhaseNumbers = new Set(
      milestones
        .filter((m) => m.id !== activeId)
        .flatMap((m) => m.phases.map((p: any) => p.number))
    );

    const activePhases = (archivedPhaseNumbers.size > 0
      ? activeRoadmap.phases.filter((p) => !archivedPhaseNumbers.has(p.number))
      : activeRoadmap.phases
    ).map((p) => {
      const live = phasesByNumber.get(p.number);
      return live || p;
    });

    if (activeId) {
      const activeMilestoneComplete =
        activePhases.length > 0 && activePhases.every((p) => p.status === 'completed');

      const existingIdx = milestones.findIndex((m) => m.id === activeId);
      if (existingIdx !== -1) {
        if (activePhases.length > 0) {
          milestones[existingIdx].phases = activePhases;
        }
        // Only mark complete if all phases are actually completed
        if (!activeMilestoneComplete && milestones[existingIdx].status === 'completed') {
          // If ROADMAP has active phases that are in-progress/planned, mark in-progress
          if (activePhases.some((p) => p.status !== 'completed')) {
            milestones[existingIdx].status = 'in-progress';
          }
        }
      } else {
        milestones.push({
          id: activeId,
          name: activeName || `${activeId} Active`,
          version: activeId,
          status: activeMilestoneComplete ? 'completed' : 'in-progress',
          phases: activePhases,
        });
      }
    }

    // If no milestones found at all, fallback to default single milestone
    if (milestones.length === 0) {
      milestones.push({
        id: 'v1.0',
        name: 'v1 Release',
        version: '1.0.0',
        status: allPhases.length > 0 && allPhases.every((p) => p.status === 'completed') ? 'completed' : 'planned',
        phases: allPhases,
      });
    }

    return { milestones, phasesByNumber };
  }

  private async discoverAndParsePhases(
    phasesDirPath: string,
    roadmapPhases: Phase[],
    activePhaseSlug?: string | null
  ): Promise<Phase[]> {
    const phasesMap = new Map<string | number, Phase>();
    for (const p of roadmapPhases) {
      phasesMap.set(p.number, { ...p, plans: [] });
    }

    let phaseDirEntries: string[] = [];
    try {
      phaseDirEntries = await fs.readdir(phasesDirPath);
    } catch (_err) {
      // phases directory may not exist yet in fresh projects
      return Array.from(phasesMap.values());
    }

    for (const entry of phaseDirEntries) {
      const fullSubPath = path.join(phasesDirPath, entry);
      const stat = await fs.stat(fullSubPath).catch(() => null);
      if (!stat || !stat.isDirectory()) continue;

      // Extract phase number prefix from folder name (e.g. 01-core-e2e)
      const folderMatch = entry.match(/^0*([0-9A-Za-z_-]+?)(?:-(.*))?$/);
      const rawNum = folderMatch ? folderMatch[1] : entry;
      const phaseNum = isNaN(Number(rawNum)) ? rawNum : Number(rawNum);

      let phase = phasesMap.get(phaseNum);
      if (!phase) {
        phase = phasesMap.get(Number(rawNum)) || phasesMap.get(String(rawNum));
      }

      if (phase) {
        // Canonicalize slug to the actual on-disk directory name
        phase.slug = entry;
      } else {
        if (roadmapPhases.length === 0) {
          phase = {
            number: phaseNum,
            name: folderMatch && folderMatch[2] ? folderMatch[2].replace(/-/g, ' ') : entry,
            slug: entry,
            status: 'planned',
            requirements: [],
            plans: [],
          };
          phasesMap.set(phaseNum, phase);
        } else {
          continue;
        }
      }

      // Discover PLAN files in phase folder
      const subEntries = await fs.readdir(fullSubPath).catch(() => []);
      const planFiles = subEntries.filter((f) => f.endsWith('-PLAN.md') || f === 'PLAN.md');
      const summaryFiles = new Set(subEntries.filter((f) => f.endsWith('-SUMMARY.md') || f === 'SUMMARY.md'));
      const hasVerificationPassed = subEntries.some((f) => f.endsWith('-VERIFICATION.md') || f === 'VERIFICATION.md');

      const plans: Plan[] = [];
      for (const planFile of planFiles) {
        const planFilePath = path.join(fullSubPath, planFile);
        const rawContent = await this.safeReadFile(planFilePath);
        if (rawContent) {
          const parsed = parsePlan(rawContent, planFile);
          
          // Detect plan completion from corresponding SUMMARY.md or phase verification
          const expectedSummary = planFile.replace(/-PLAN\.md$/i, '-SUMMARY.md');
          if (summaryFiles.has(expectedSummary) || (summaryFiles.has('SUMMARY.md') && planFiles.length === 1)) {
            parsed.status = 'completed';
            for (const t of parsed.tasks) {
              t.status = 'completed';
            }
          }

          plans.push(parsed);
        }
      }

      // If phase status was planned but all plans have summaries or verification passed, mark phase completed
      if (phase.status === 'planned' && plans.length > 0) {
        const allCompleted = plans.every((p) => p.status === 'completed');
        if (allCompleted || hasVerificationPassed) {
          phase.status = 'completed';
          if (hasVerificationPassed) {
            for (const p of plans) {
              p.status = 'completed';
              for (const t of p.tasks) {
                t.status = 'completed';
              }
            }
          }
        } else if (plans.some((p) => p.status === 'in-progress' || p.status === 'completed')) {
          phase.status = 'in-progress';
        }
      }

      // If phase matches activePhase from STATE.md and is not completed, ensure it is in-progress
      if (activePhaseSlug && phase.status === 'planned') {
        const normalizedActive = activePhaseSlug.toLowerCase();
        if (
          phase.slug.toLowerCase() === normalizedActive ||
          String(phase.number) === normalizedActive.replace(/^0+/, '').split('-')[0]
        ) {
          phase.status = 'in-progress';
        }
      }

      // Sort plans by wave then plan id
      plans.sort((a, b) => {
        if (a.wave !== b.wave) return a.wave - b.wave;
        return String(a.id).localeCompare(String(b.id));
      });

      phase.plans = plans;
    }

    return Array.from(phasesMap.values()).sort((a, b) => {
      if (typeof a.number === 'number' && typeof b.number === 'number') {
        return a.number - b.number;
      }
      return String(a.number).localeCompare(String(b.number));
    });
  }

  private async safeReadFile(filePath: string): Promise<string | null> {
    try {
      const safePath = assertSafeWorkspacePath(filePath, this.workspaceRoot);
      return await readFileWithRetry(safePath, 3);
    } catch (_err) {
      return null;
    }
  }
}
