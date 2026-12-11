import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface ActionFlag {
  name: string;
  description: string;
  type: 'boolean' | 'string';
  default?: any;
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  command: string;
  category: 'workflow' | 'quality' | 'lifecycle' | 'utility';
  isRecommended?: boolean;
  priority: number;
  availableFlags?: ActionFlag[];
}

export interface ActionRecommendationsResponse {
  recommended: ActionItem[];
  available: ActionItem[];
  timestamp: string;
  currentPhase?: string | null;
}

export class ActionService {
  private workspaceRoot: string;
  private gsdToolsPath: string | null = null;
  private cachedResponse: ActionRecommendationsResponse | null = null;
  private cacheExpiresAt: number = 0;
  private readonly CACHE_TTL_MS = 5000;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    this.resolveGsdTools();
  }

  public setWorkspaceRoot(newRoot: string) {
    this.workspaceRoot = newRoot;
    this.cachedResponse = null;
    this.cacheExpiresAt = 0;
    this.resolveGsdTools();
  }

  private resolveGsdTools(): string | null {
    const candidatePaths = [
      path.join(this.workspaceRoot, 'gsd-core/bin/gsd-tools.cjs'),
      path.join(this.workspaceRoot, '.agents/gsd-core/bin/gsd-tools.cjs'),
      path.join(process.env.USERPROFILE || process.env.HOME || '', '.gemini/antigravity/gsd-core/bin/gsd-tools.cjs'),
      path.join(process.env.USERPROFILE || process.env.HOME || '', '.config/opencode/gsd-core/bin/gsd-tools.cjs'),
    ];

    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        this.gsdToolsPath = p;
        return p;
      }
    }
    return null;
  }

  public async getRecommendations(force: boolean = false): Promise<ActionRecommendationsResponse> {
    const now = Date.now();
    if (!force && this.cachedResponse && now < this.cacheExpiresAt) {
      return this.cachedResponse;
    }

    const planningDir = path.join(this.workspaceRoot, '.planning');
    let currentPhase: string | null = null;
    let phaseHasPlans = false;
    let phaseAllPlansSummarized = false;

    // Check STATE.md for active position
    const statePath = path.join(planningDir, 'STATE.md');
    if (fs.existsSync(statePath)) {
      const stateContent = fs.readFileSync(statePath, 'utf8');
      const phaseMatch = stateContent.match(/Phase:\s*(\d+)/i) || stateContent.match(/current_phase:\s*(\d+)/i);
      if (phaseMatch) {
        currentPhase = phaseMatch[1];
      }
    }

    // If currentPhase resolved, check phase directory status
    if (currentPhase) {
      const phasesDir = path.join(planningDir, 'phases');
      if (fs.existsSync(phasesDir)) {
        const entries = fs.readdirSync(phasesDir);
        const matchDir = entries.find((e) => e.startsWith(`${currentPhase}-`) || e === currentPhase);
        if (matchDir) {
          const files = fs.readdirSync(path.join(phasesDir, matchDir));
          const plans = files.filter((f) => f.endsWith('-PLAN.md'));
          const summaries = files.filter((f) => f.endsWith('-SUMMARY.md'));
          phaseHasPlans = plans.length > 0;
          phaseAllPlansSummarized = phaseHasPlans && summaries.length >= plans.length;
        }
      }
    }

    // Run smart-entry if gsd-tools is available
    let smartEntryAdvice = '';
    if (this.gsdToolsPath) {
      try {
        const { stdout } = await execFileAsync(
          process.execPath,
          [this.gsdToolsPath, 'smart-entry', '--raw', '--cwd', this.workspaceRoot],
          { timeout: 5000 }
        ).catch((err) => ({ stdout: err.stdout || '' }));
        smartEntryAdvice = stdout;
      } catch {
        // Fallback gracefully
      }
    }

    const recommended: ActionItem[] = [];
    const available: ActionItem[] = [];

    // Contextual recommendation logic
    if (currentPhase) {
      if (!phaseHasPlans) {
        recommended.push({
          id: `plan-phase-${currentPhase}`,
          title: `Plan Phase ${currentPhase}`,
          description: `Generate execution plans (PLAN.md) and task breakdown for Phase ${currentPhase}`,
          command: `/gsd-plan-phase ${currentPhase}`,
          category: 'workflow',
          isRecommended: true,
          priority: 100,
          availableFlags: [
            { name: '--converge', description: 'Run cross-AI plan review convergence', type: 'boolean' },
          ],
        });
      } else if (!phaseAllPlansSummarized) {
        recommended.push({
          id: `execute-phase-${currentPhase}`,
          title: `Execute Phase ${currentPhase}`,
          description: `Execute remaining plans and waves for Phase ${currentPhase}`,
          command: `/gsd-execute-phase ${currentPhase}`,
          category: 'workflow',
          isRecommended: true,
          priority: 100,
          availableFlags: [
            { name: '--interactive', description: 'Interactive confirmation during plan execution', type: 'boolean' },
          ],
        });
      } else {
        recommended.push({
          id: `verify-phase-${currentPhase}`,
          title: `Verify & Complete Phase ${currentPhase}`,
          description: `Validate delivered requirements and mark Phase ${currentPhase} complete`,
          command: `/gsd-verify-work ${currentPhase}`,
          category: 'quality',
          isRecommended: true,
          priority: 100,
        });
      }
    }

    // Always provide core GSD workflows
    recommended.push({
      id: 'gsd-progress',
      title: 'Check GSD Progress',
      description: 'Check situational status, active blockers, and determine next steps',
      command: '/gsd-progress',
      category: 'workflow',
      priority: 80,
    });

    available.push(
      {
        id: 'gsd-code-review',
        title: 'Run GSD Code Review',
        description: 'Review source files changed during phase for security and quality',
        command: `/gsd-code-review${currentPhase ? ` ${currentPhase}` : ''}`,
        category: 'quality',
        priority: 70,
        availableFlags: [
          { name: '--fix', description: 'Automatically apply intelligent fixes to findings', type: 'boolean' },
        ],
      },
      {
        id: 'gsd-quick',
        title: 'Run Quick Task',
        description: 'Execute a fast ad-hoc task with atomic commits and state tracking',
        command: '/gsd-quick "<task description>"',
        category: 'workflow',
        priority: 60,
      },
      {
        id: 'gsd-health',
        title: 'Diagnose Project Health',
        description: 'Run health diagnostics and check planning consistency across files',
        command: '/gsd-health',
        category: 'quality',
        priority: 50,
      },
      {
        id: 'gsd-autonomous',
        title: 'Autonomous Milestone Run',
        description: 'Execute remaining phases autonomously from discuss to verification',
        command: '/gsd-autonomous',
        category: 'lifecycle',
        priority: 40,
        availableFlags: [
          { name: '--interactive', description: 'Keep design discussion inline and interactive', type: 'boolean' },
          { name: '--from', description: 'Start from specific phase number', type: 'string' },
          { name: '--to', description: 'Halt after specific phase number', type: 'string' },
        ],
      }
    );

    const response: ActionRecommendationsResponse = {
      recommended,
      available,
      timestamp: new Date().toISOString(),
      currentPhase,
    };

    this.cachedResponse = response;
    this.cacheExpiresAt = now + this.CACHE_TTL_MS;
    return response;
  }
}
