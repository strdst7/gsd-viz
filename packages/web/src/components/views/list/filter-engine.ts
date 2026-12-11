import type { ProjectSnapshot, Status, Task } from '@gsd-viz/shared';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export interface FlatPlanItem {
  id: string;
  planNumber: number | string;
  phaseNumber: number | string;
  phaseSlug: string;
  phaseName: string;
  title: string; // objective or id
  objective?: string;
  wave: number;
  status: Status;
  tasksCount: number;
  completedTasksCount: number;
  tasks: Task[];
  dependsOn: string[];
  documentPath: string;
}

export interface ListFilterCriteria {
  status: Status | 'all';
  wave: number | 'all';
  phaseId: string | 'all';
  searchQuery: string;
}

export interface ListSortCriteria {
  field: 'id' | 'title' | 'status' | 'tasks' | 'wave' | 'phase';
  order: 'asc' | 'desc';
}

/**
 * Flattens all plans across all phases in a project snapshot into a unified array.
 */
export function flattenProjectPlans(snapshot: ProjectSnapshot | null): FlatPlanItem[] {
  if (!snapshot || !snapshot.phases) {
    return [];
  }

  const items: FlatPlanItem[] = [];

  for (const phase of snapshot.phases) {
    const phaseSlug = phase.slug || `phase-${phase.number}`;
    const plans = phase.plans || [];

    for (const plan of plans) {
      const tasks = plan.tasks || [];
      const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
      const documentPath = getPlanDocumentPath(phaseSlug, plan.id);

      items.push({
        id: plan.id,
        planNumber: plan.plan,
        phaseNumber: phase.number,
        phaseSlug,
        phaseName: phase.name,
        title: plan.objective || `Plan ${plan.id}`,
        objective: plan.objective,
        wave: plan.wave ?? 1,
        status: plan.status || 'planned',
        tasksCount: tasks.length,
        completedTasksCount,
        tasks,
        dependsOn: plan.depends_on || [],
        documentPath,
      });
    }
  }

  return items;
}

/**
 * Filters and sorts flat plans using multi-facet criteria and column ordering.
 * Mitigates T-04-04 by tokenizing query cleanly without evaluating raw RegExp inputs.
 */
export function filterAndSortPlans(
  items: FlatPlanItem[],
  filter: ListFilterCriteria,
  sort: ListSortCriteria
): FlatPlanItem[] {
  const normalizedQuery = filter.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    // Status facet
    if (filter.status !== 'all' && item.status !== filter.status) {
      return false;
    }

    // Wave facet
    if (filter.wave !== 'all' && item.wave !== filter.wave) {
      return false;
    }

    // Phase facet (matches slug, string number, or raw number)
    if (filter.phaseId !== 'all') {
      const targetPhase = String(filter.phaseId);
      const matchesPhase =
        item.phaseSlug === targetPhase ||
        String(item.phaseNumber) === targetPhase;
      if (!matchesPhase) {
        return false;
      }
    }

    // Search query: safe substring search against id, title/objective, phase name, and tasks
    if (normalizedQuery.length > 0) {
      const matchId = item.id.toLowerCase().includes(normalizedQuery);
      const matchTitle = item.title.toLowerCase().includes(normalizedQuery);
      const matchPhase = item.phaseName.toLowerCase().includes(normalizedQuery);
      const matchTask = item.tasks.some((t) =>
        t.name.toLowerCase().includes(normalizedQuery)
      );

      if (!matchId && !matchTitle && !matchPhase && !matchTask) {
        return false;
      }
    }

    return true;
  });

  // Sort
  return filtered.sort((a, b) => {
    let comparison = 0;

    switch (sort.field) {
      case 'id':
        comparison = a.id.localeCompare(b.id, undefined, { numeric: true });
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'status': {
        const orderWeight: Record<Status, number> = {
          'in-progress': 0,
          'blocked': 1,
          'planned': 2,
          'pending': 3,
          'completed': 4,
        };
        const weightA = orderWeight[a.status] ?? 99;
        const weightB = orderWeight[b.status] ?? 99;
        comparison = weightA - weightB;
        if (comparison === 0) {
          comparison = a.id.localeCompare(b.id, undefined, { numeric: true });
        }
        break;
      }
      case 'tasks': {
        const ratioA = a.tasksCount === 0 ? 0 : a.completedTasksCount / a.tasksCount;
        const ratioB = b.tasksCount === 0 ? 0 : b.completedTasksCount / b.tasksCount;
        comparison = ratioA - ratioB || a.tasksCount - b.tasksCount;
        break;
      }
      case 'wave':
        comparison = a.wave - b.wave;
        if (comparison === 0) {
          comparison = a.id.localeCompare(b.id, undefined, { numeric: true });
        }
        break;
      case 'phase': {
        const numA = Number(a.phaseNumber) || 0;
        const numB = Number(b.phaseNumber) || 0;
        comparison = numA - numB;
        if (comparison === 0) {
          comparison = a.id.localeCompare(b.id, undefined, { numeric: true });
        }
        break;
      }
      default:
        comparison = 0;
    }

    return sort.order === 'asc' ? comparison : -comparison;
  });
}
