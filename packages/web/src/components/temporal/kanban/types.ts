import type { Plan, Status } from '@gsd-viz/shared';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export type KanbanGroupingMode = 'phase-status' | 'wave' | 'task-lifecycle';

export interface KanbanColumnDefinition {
  id: string;
  title: string;
  color: string;
  badge?: string;
}

export interface KanbanItem {
  id: string;
  planId: string;
  phaseSlug: string;
  title: string;
  wave: number;
  status: Status;
  taskCount: number;
  completedTaskCount: number;
  requirements: string[];
  planPath: string;
}

/**
 * Returns column definitions for a given grouping mode and plan set.
 */
export function getColumnsForGrouping(
  mode: KanbanGroupingMode,
  plans: Plan[] = []
): KanbanColumnDefinition[] {
  switch (mode) {
    case 'phase-status':
      return [
        { id: 'planned', title: 'Planned', color: 'border-slate-700 text-slate-300' },
        { id: 'in-progress', title: 'In Progress', color: 'border-cyan-700 text-cyan-400' },
        { id: 'blocked', title: 'Blocked', color: 'border-rose-700 text-rose-400' },
        { id: 'completed', title: 'Completed', color: 'border-emerald-700 text-emerald-400' },
      ];

    case 'wave': {
      // Find all unique waves present in plans, default to [1] if none
      const waves = Array.from(new Set(plans.map((p) => p.wave ?? 1))).sort((a, b) => a - b);
      if (waves.length === 0) {
        waves.push(1);
      }
      return waves.map((w) => ({
        id: `wave-${w}`,
        title: `Wave ${w}`,
        color: 'border-indigo-700 text-indigo-400',
        badge: `W${w}`,
      }));
    }

    case 'task-lifecycle':
      return [
        { id: 'not-started', title: 'Not Started', color: 'border-slate-700 text-slate-400' },
        { id: 'in-flight', title: 'In Flight', color: 'border-amber-700 text-amber-400' },
        { id: 'done', title: 'Done', color: 'border-emerald-700 text-emerald-400' },
      ];

    default:
      return [];
  }
}

/**
 * Maps a plan to a KanbanItem with computed progress, requirements, and document path.
 */
export function planToKanbanItem(
  plan: Plan,
  phaseSlug: string,
  simulatedStatus?: Status
): KanbanItem {
  const completedTaskCount = plan.tasks.filter((t) => t.status === 'completed').length;
  const taskCount = plan.tasks.length;
  const effectiveStatus = simulatedStatus || plan.status;
  
  // Format canonical plan markdown path
  const planPath = getPlanDocumentPath(plan.phase || phaseSlug, plan.id);

  return {
    id: plan.id,
    planId: plan.id,
    phaseSlug,
    title: plan.objective ? `${plan.id}: ${plan.objective}` : `Plan ${plan.plan} (${plan.id})`,
    wave: plan.wave ?? 1,
    status: effectiveStatus,
    taskCount,
    completedTaskCount,
    requirements: plan.requirements || [],
    planPath,
  };
}

/**
 * Partitions plans into column buckets based on the selected grouping mode.
 */
export function groupPlansIntoColumns(
  mode: KanbanGroupingMode,
  plans: Plan[],
  phaseSlug: string,
  simulatedStatuses: Record<string, Status> = {}
): Record<string, KanbanItem[]> {
  const columns = getColumnsForGrouping(mode, plans);
  const result: Record<string, KanbanItem[]> = {};

  for (const col of columns) {
    result[col.id] = [];
  }

  for (const plan of plans) {
    const item = planToKanbanItem(plan, phaseSlug, simulatedStatuses[plan.id]);

    switch (mode) {
      case 'phase-status': {
        const colId = ['planned', 'in-progress', 'blocked', 'completed'].includes(item.status)
          ? item.status
          : 'planned';
        if (!result[colId]) result[colId] = [];
        result[colId].push(item);
        break;
      }

      case 'wave': {
        const colId = `wave-${item.wave}`;
        if (!result[colId]) result[colId] = [];
        result[colId].push(item);
        break;
      }

      case 'task-lifecycle': {
        let colId = 'not-started';
        if (item.taskCount > 0 && item.completedTaskCount === item.taskCount) {
          colId = 'done';
        } else if (item.completedTaskCount > 0 || item.status === 'in-progress') {
          colId = 'in-flight';
        }
        if (!result[colId]) result[colId] = [];
        result[colId].push(item);
        break;
      }
    }
  }

  return result;
}
