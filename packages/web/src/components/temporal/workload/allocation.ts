import type { Plan, Task } from '@gsd-viz/shared';

export type AgentType =
  | 'gsd-planner'
  | 'gsd-executor'
  | 'gsd-verifier'
  | 'gsd-project-researcher';

export const ALL_AGENT_TYPES: AgentType[] = [
  'gsd-planner',
  'gsd-executor',
  'gsd-verifier',
  'gsd-project-researcher',
];

export interface AgentAllocationCell {
  wave: number;
  agentType: AgentType;
  taskCount: number;
  plans: string[];
  tasks: Array<{ planId: string; task: Task }>;
  estimatedMinutes: number;
  isOverallocated: boolean;
}

export interface WorkloadMatrixData {
  waves: number[];
  agentTypes: AgentType[];
  cells: Map<string, AgentAllocationCell>;
  maxWaveLoad: number;
  totalTasks: number;
  overallocatedCellsCount: number;
}

export const OVERALLOCATION_TASK_THRESHOLD = 4;
export const OVERALLOCATION_WAVE_TOTAL_THRESHOLD = 12;

/**
 * Maps an individual task in a plan to an agent role.
 * - Tasks of type 'checkpoint' map to gsd-verifier.
 * - Wave 1 research/discovery/scaffold tasks map to gsd-project-researcher.
 * - Plan definition / spec analysis tasks or planner tasks map to gsd-planner.
 * - Tasks of type 'tracer' or 'auto' (code implementation / refactor) map to gsd-executor.
 */
export function determineTaskAgentType(task: Task, wave: number, _plan?: Plan): AgentType {
  const taskName = (task.name || '').toLowerCase();
  const taskAction = (task.action || '').toLowerCase();
  const taskType = task.type;

  // Checkpoints are verification/gate checks
  if (taskType === 'checkpoint' || taskName.includes('checkpoint') || taskName.includes('verify')) {
    // If it's pure verification/checkpoint
    return 'gsd-verifier';
  }

  // Wave 1 discovery/research/audit/scaffold tasks
  if (
    wave === 1 &&
    (taskName.includes('research') ||
      taskName.includes('discovery') ||
      taskName.includes('audit') ||
      taskName.includes('explore') ||
      taskAction.includes('audit') ||
      taskAction.includes('research'))
  ) {
    return 'gsd-project-researcher';
  }

  // Planning / spec generation
  if (
    taskName.includes('plan') ||
    taskName.includes('roadmap') ||
    taskName.includes('breakdown') ||
    taskName.includes('spec')
  ) {
    return 'gsd-planner';
  }

  // Default execution role: gsd-executor (auto, tracer, implementation)
  return 'gsd-executor';
}

/**
 * Computes estimated minutes based on task type and files modified.
 */
export function estimateTaskDurationMinutes(task: Task): number {
  if (task.type === 'checkpoint') return 15;
  if (task.type === 'tracer') return 45;
  // auto task: baseline 20 mins + 5 mins per file
  const fileCount = task.files?.length || 0;
  return Math.max(15, 20 + fileCount * 5);
}

/**
 * Generates cell key: `w{wave}:${agentType}`
 */
export function getCellKey(wave: number, agentType: AgentType): string {
  return `w${wave}:${agentType}`;
}

/**
 * Parses plans, groups tasks into waves and agent roles, calculates load and identifies over-allocation.
 */
export function calculateWorkloadMatrix(plans: Plan[]): WorkloadMatrixData {
  const waveSet = new Set<number>();
  for (const p of plans) {
    waveSet.add(p.wave !== undefined && p.wave !== null ? p.wave : 1);
  }

  const waves = Array.from(waveSet).sort((a, b) => a - b);
  if (waves.length === 0) {
    waves.push(1);
  }

  const cells = new Map<string, AgentAllocationCell>();

  // Initialize all matrix cells
  for (const wave of waves) {
    for (const agentType of ALL_AGENT_TYPES) {
      const key = getCellKey(wave, agentType);
      cells.set(key, {
        wave,
        agentType,
        taskCount: 0,
        plans: [],
        tasks: [],
        estimatedMinutes: 0,
        isOverallocated: false,
      });
    }
  }

  // Tally wave totals to inspect aggregate wave concurrency
  const waveTotalTasks = new Map<number, number>();
  for (const w of waves) {
    waveTotalTasks.set(w, 0);
  }

  let totalTasks = 0;

  // Process all tasks in all plans
  for (const plan of plans) {
    const wave = plan.wave !== undefined && plan.wave !== null ? plan.wave : 1;
    const tasks = plan.tasks || [];

    for (const task of tasks) {
      totalTasks++;
      waveTotalTasks.set(wave, (waveTotalTasks.get(wave) || 0) + 1);

      const agentType = determineTaskAgentType(task, wave, plan);
      const key = getCellKey(wave, agentType);
      const cell = cells.get(key);

      if (cell) {
        cell.taskCount += 1;
        if (!cell.plans.includes(plan.id)) {
          cell.plans.push(plan.id);
        }
        cell.tasks.push({ planId: plan.id, task });
        cell.estimatedMinutes += estimateTaskDurationMinutes(task);
      }
    }
  }

  // Calculate maximum task load in any single cell for relative heatmap rendering
  let maxWaveLoad = 1;
  let overallocatedCellsCount = 0;

  for (const cell of cells.values()) {
    if (cell.taskCount > maxWaveLoad) {
      maxWaveLoad = cell.taskCount;
    }
  }

  // Check over-allocation criteria:
  // 1. Task count in individual cell > OVERALLOCATION_TASK_THRESHOLD (4)
  // 2. OR wave total task count > OVERALLOCATION_WAVE_TOTAL_THRESHOLD (12) and cell has tasks
  for (const cell of cells.values()) {
    const waveTotal = waveTotalTasks.get(cell.wave) || 0;
    if (
      cell.taskCount > OVERALLOCATION_TASK_THRESHOLD ||
      (waveTotal > OVERALLOCATION_WAVE_TOTAL_THRESHOLD && cell.taskCount >= 3)
    ) {
      cell.isOverallocated = true;
      overallocatedCellsCount++;
    }
  }

  return {
    waves,
    agentTypes: ALL_AGENT_TYPES,
    cells,
    maxWaveLoad,
    totalTasks,
    overallocatedCellsCount,
  };
}
