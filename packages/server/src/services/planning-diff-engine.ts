import type {
  ProjectSnapshot,
  Phase,
  Plan,
  Requirement,
  TimelineStateType,
  TimelineDiffResult,
  PhaseDiffDelta,
  PlanDiffDelta,
  RequirementDiffDelta,
  TimelineSummaryMetrics,
  EntityDiffStatus,
} from '@gsd-viz/shared';
import { TimelineDiffResultSchema } from '@gsd-viz/shared';

export interface ComputeDiffOptions {
  fromCommit?: string;
  toCommit?: string;
  fromStateType?: TimelineStateType;
  toStateType?: TimelineStateType;
}

function getPhaseKey(phase: Phase): string {
  const numStr = String(phase.number).trim();
  const numeric = Number(numStr);
  if (!isNaN(numeric)) {
    return String(numeric);
  }
  return phase.slug || numStr;
}

function getPlanKey(plan: Plan): string {
  return String(plan.id || plan.plan).trim();
}

export class PlanningDiffEngine {
  /**
   * Computes a structural AST diff between two planning snapshots (fromSnapshot and toSnapshot).
   * Classifies phases and plans into 'added', 'modified', 'removed', or 'unchanged',
   * tracks task count additions and completions, and identifies requirement status transitions.
   */
  public computeDiff(
    fromSnapshot: ProjectSnapshot,
    toSnapshot: ProjectSnapshot,
    options?: ComputeDiffOptions
  ): TimelineDiffResult {
    const fromCommit = options?.fromCommit ?? 'before';
    const toCommit = options?.toCommit ?? 'after';

    const fromStateType: TimelineStateType =
      options?.fromStateType ??
      (fromCommit === 'working-tree' || fromCommit === 'dirty'
        ? 'DIRTY_WORKING_TREE'
        : 'COMMITTED_HISTORICAL');

    const toStateType: TimelineStateType =
      options?.toStateType ??
      (toCommit === 'working-tree' || toCommit === 'dirty'
        ? 'DIRTY_WORKING_TREE'
        : toCommit.toLowerCase() === 'head'
        ? 'COMMITTED_HEAD'
        : 'COMMITTED_HISTORICAL');

    // 1. Map phases by phase number/slug
    const fromPhasesMap = new Map<string, Phase>();
    for (const p of fromSnapshot.phases) {
      fromPhasesMap.set(getPhaseKey(p), p);
    }

    const toPhasesMap = new Map<string, Phase>();
    for (const p of toSnapshot.phases) {
      toPhasesMap.set(getPhaseKey(p), p);
    }

    const allPhaseKeys = new Set([...fromPhasesMap.keys(), ...toPhasesMap.keys()]);
    const sortedPhaseKeys = Array.from(allPhaseKeys).sort((a, b) => {
      const numA = Number(a);
      const numB = Number(b);
      if (!isNaN(numA) && !isNaN(numB)) {
        return numA - numB;
      }
      return a.localeCompare(b);
    });

    const phaseDeltas: PhaseDiffDelta[] = [];

    for (const key of sortedPhaseKeys) {
      const fromPhase = fromPhasesMap.get(key);
      const toPhase = toPhasesMap.get(key);

      // Case A: Phase added in toSnapshot
      if (!fromPhase && toPhase) {
        const planDeltas: PlanDiffDelta[] = toPhase.plans.map((plan) => {
          const completedCount = plan.tasks.filter((t) => t.status === 'completed').length;
          return {
            planId: plan.id,
            phaseNumber: toPhase.number,
            status: 'added' as const,
            statusBefore: undefined,
            statusAfter: plan.status,
            tasksAdded: plan.tasks.length,
            tasksCompleted: completedCount,
            details: `Plan ${plan.id} added with ${plan.tasks.length} tasks`,
          };
        });

        phaseDeltas.push({
          phaseNumber: toPhase.number,
          phaseName: toPhase.name,
          status: 'added',
          statusBefore: undefined,
          statusAfter: toPhase.status,
          plans: planDeltas,
        });
        continue;
      }

      // Case B: Phase removed in toSnapshot
      if (fromPhase && !toPhase) {
        const planDeltas: PlanDiffDelta[] = fromPhase.plans.map((plan) => {
          return {
            planId: plan.id,
            phaseNumber: fromPhase.number,
            status: 'removed' as const,
            statusBefore: plan.status,
            statusAfter: undefined,
            tasksAdded: 0,
            tasksCompleted: 0,
            details: `Plan ${plan.id} removed`,
          };
        });

        phaseDeltas.push({
          phaseNumber: fromPhase.number,
          phaseName: fromPhase.name,
          status: 'removed',
          statusBefore: fromPhase.status,
          statusAfter: undefined,
          plans: planDeltas,
        });
        continue;
      }

      // Case C: Common phase present in both
      if (fromPhase && toPhase) {
        const fromPlansMap = new Map<string, Plan>();
        for (const pl of fromPhase.plans) {
          fromPlansMap.set(getPlanKey(pl), pl);
        }

        const toPlansMap = new Map<string, Plan>();
        for (const pl of toPhase.plans) {
          toPlansMap.set(getPlanKey(pl), pl);
        }

        const allPlanKeys = Array.from(
          new Set([...fromPlansMap.keys(), ...toPlansMap.keys()])
        ).sort((a, b) => a.localeCompare(b));

        const planDeltas: PlanDiffDelta[] = [];

        for (const pKey of allPlanKeys) {
          const fromPlan = fromPlansMap.get(pKey);
          const toPlan = toPlansMap.get(pKey);

          // Plan added
          if (!fromPlan && toPlan) {
            const completedCount = toPlan.tasks.filter((t) => t.status === 'completed').length;
            planDeltas.push({
              planId: toPlan.id,
              phaseNumber: toPhase.number,
              status: 'added',
              statusBefore: undefined,
              statusAfter: toPlan.status,
              tasksAdded: toPlan.tasks.length,
              tasksCompleted: completedCount,
              details: `Plan ${toPlan.id} added`,
            });
            continue;
          }

          // Plan removed
          if (fromPlan && !toPlan) {
            planDeltas.push({
              planId: fromPlan.id,
              phaseNumber: fromPhase.number,
              status: 'removed',
              statusBefore: fromPlan.status,
              statusAfter: undefined,
              tasksAdded: 0,
              tasksCompleted: 0,
              details: `Plan ${fromPlan.id} removed`,
            });
            continue;
          }

          // Plan in both - compare for modifications
          if (fromPlan && toPlan) {
            let tasksAdded = 0;
            let tasksCompleted = 0;
            let tasksModified = false;

            // Map fromTasks by id or name
            const fromTaskMap = new Map<string, (typeof fromPlan.tasks)[0]>();
            for (const t of fromPlan.tasks) {
              const taskKey = t.id || t.name;
              fromTaskMap.set(taskKey, t);
            }

            for (const toTask of toPlan.tasks) {
              const taskKey = toTask.id || toTask.name;
              const matchingFromTask = fromTaskMap.get(taskKey);

              if (!matchingFromTask) {
                tasksAdded++;
                if (toTask.status === 'completed') {
                  tasksCompleted++;
                }
              } else {
                if (matchingFromTask.status !== 'completed' && toTask.status === 'completed') {
                  tasksCompleted++;
                }
                if (
                  matchingFromTask.status !== toTask.status ||
                  matchingFromTask.name !== toTask.name ||
                  matchingFromTask.type !== toTask.type
                ) {
                  tasksModified = true;
                }
              }
            }

            if (toPlan.tasks.length > fromPlan.tasks.length && tasksAdded === 0) {
              tasksAdded = toPlan.tasks.length - fromPlan.tasks.length;
            }

            const statusChanged = fromPlan.status !== toPlan.status;
            const filesChanged =
              JSON.stringify([...fromPlan.files_modified].sort()) !==
              JSON.stringify([...toPlan.files_modified].sort());
            const objectiveChanged = fromPlan.objective !== toPlan.objective;

            const isModified =
              statusChanged ||
              tasksModified ||
              tasksAdded > 0 ||
              tasksCompleted > 0 ||
              filesChanged ||
              objectiveChanged ||
              fromPlan.tasks.length !== toPlan.tasks.length;

            const planStatus: EntityDiffStatus = isModified ? 'modified' : 'unchanged';

            let details: string | undefined;
            if (statusChanged) {
              details = `Status changed from ${fromPlan.status} to ${toPlan.status}`;
            } else if (tasksAdded > 0 || tasksCompleted > 0) {
              details = `Tasks: +${tasksAdded} added, ${tasksCompleted} completed`;
            } else if (isModified) {
              details = 'Plan details updated';
            }

            planDeltas.push({
              planId: toPlan.id,
              phaseNumber: toPhase.number,
              status: planStatus,
              statusBefore: fromPlan.status,
              statusAfter: toPlan.status,
              tasksAdded,
              tasksCompleted,
              details,
            });
          }
        }

        // Compare phase-level properties
        const phaseStatusChanged = fromPhase.status !== toPhase.status;
        const phaseGoalChanged = fromPhase.goal !== toPhase.goal;
        const phaseNameChanged = fromPhase.name !== toPhase.name;
        const anyPlanChanged = planDeltas.some((p) => p.status !== 'unchanged');

        const isPhaseModified =
          phaseStatusChanged || phaseGoalChanged || phaseNameChanged || anyPlanChanged;

        phaseDeltas.push({
          phaseNumber: toPhase.number,
          phaseName: toPhase.name,
          status: isPhaseModified ? 'modified' : 'unchanged',
          statusBefore: fromPhase.status,
          statusAfter: toPhase.status,
          plans: planDeltas,
        });
      }
    }

    // 2. Requirement-level diffing
    const fromReqMap = new Map<string, Requirement>();
    for (const r of fromSnapshot.requirements) {
      fromReqMap.set(r.id, r);
    }

    const toReqMap = new Map<string, Requirement>();
    for (const r of toSnapshot.requirements) {
      toReqMap.set(r.id, r);
    }

    const allReqIds = Array.from(new Set([...fromReqMap.keys(), ...toReqMap.keys()])).sort();
    const requirementDeltas: RequirementDiffDelta[] = [];

    for (const reqId of allReqIds) {
      const fromReq = fromReqMap.get(reqId);
      const toReq = toReqMap.get(reqId);

      if (!fromReq && toReq) {
        requirementDeltas.push({
          id: toReq.id,
          title: toReq.title,
          statusBefore: undefined,
          statusAfter: toReq.status,
          transition: 'added',
        });
        continue;
      }

      if (fromReq && !toReq) {
        requirementDeltas.push({
          id: fromReq.id,
          title: fromReq.title,
          statusBefore: fromReq.status,
          statusAfter: undefined,
          transition: 'removed',
        });
        continue;
      }

      if (fromReq && toReq) {
        let transition: RequirementDiffDelta['transition'] = 'unchanged';
        if (fromReq.status !== 'completed' && toReq.status === 'completed') {
          transition = 'completed';
        } else if (fromReq.status === 'completed' && toReq.status !== 'completed') {
          transition = 'regressed';
        }

        requirementDeltas.push({
          id: toReq.id,
          title: toReq.title,
          statusBefore: fromReq.status,
          statusAfter: toReq.status,
          transition,
        });
      }
    }

    // 3. Compute Summary Metrics
    let changedPlanCount = 0;
    let addedTaskCount = 0;
    let completedTaskCount = 0;
    let phasesAdded = 0;
    let phasesModified = 0;
    let phasesRemoved = 0;

    for (const phase of phaseDeltas) {
      if (phase.status === 'added') phasesAdded++;
      else if (phase.status === 'modified') phasesModified++;
      else if (phase.status === 'removed') phasesRemoved++;

      for (const plan of phase.plans) {
        if (plan.status !== 'unchanged') {
          changedPlanCount++;
        }
        addedTaskCount += plan.tasksAdded;
        completedTaskCount += plan.tasksCompleted;
      }
    }

    const requirementTransitionsCount = requirementDeltas.filter(
      (r) => r.transition !== 'unchanged'
    ).length;

    const summary: TimelineSummaryMetrics = {
      changedPlanCount,
      addedTaskCount,
      completedTaskCount,
      requirementTransitionsCount,
      phasesAdded,
      phasesModified,
      phasesRemoved,
    };

    const result: TimelineDiffResult = {
      fromCommit,
      toCommit,
      fromStateType,
      toStateType,
      phases: phaseDeltas,
      requirements: requirementDeltas,
      summary,
      timestamp: new Date().toISOString(),
    };

    return TimelineDiffResultSchema.parse(result);
  }
}
