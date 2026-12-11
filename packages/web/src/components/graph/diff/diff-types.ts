import type {
  TimelineDiffResult,
  PlanDiffDelta,
  PhaseDiffDelta,
} from '@gsd-viz/shared';

export type NodeDiffStatus = 'added' | 'modified' | 'removed' | 'unchanged';

function normalizePlanId(id: string): string {
  return id.toLowerCase().replace(/-plan$/i, '').trim();
}

function normalizePhaseNumber(num: number | string): string {
  return String(num).replace(/^0+/, '').trim();
}

/**
 * Retrieves the detailed PlanDiffDelta for a given plan ID from the active TimelineDiffResult.
 */
export function getPlanDiffDelta(
  planId: string,
  diff?: TimelineDiffResult | null
): PlanDiffDelta | undefined {
  if (!diff || !diff.phases) return undefined;

  const targetNorm = normalizePlanId(planId);

  for (const phase of diff.phases) {
    if (!phase.plans) continue;
    for (const planDelta of phase.plans) {
      if (
        planDelta.planId === planId ||
        normalizePlanId(planDelta.planId) === targetNorm ||
        planDelta.planId.toLowerCase() === planId.toLowerCase()
      ) {
        return planDelta;
      }
    }
  }

  return undefined;
}

/**
 * Returns the diff status ('added' | 'modified' | 'removed' | 'unchanged') for a plan ID.
 */
export function getPlanDiffStatus(
  planId: string,
  diff?: TimelineDiffResult | null
): NodeDiffStatus {
  const delta = getPlanDiffDelta(planId, diff);
  return delta ? delta.status : 'unchanged';
}

/**
 * Retrieves the detailed PhaseDiffDelta for a given phase number or name from the active TimelineDiffResult.
 */
export function getPhaseDiffDelta(
  phaseNumber: number | string,
  diff?: TimelineDiffResult | null
): PhaseDiffDelta | undefined {
  if (!diff || !diff.phases) return undefined;

  const targetNorm = normalizePhaseNumber(phaseNumber);
  const targetStr = String(phaseNumber);

  for (const phase of diff.phases) {
    const pNorm = normalizePhaseNumber(phase.phaseNumber);
    if (
      pNorm === targetNorm ||
      String(phase.phaseNumber) === targetStr ||
      phase.phaseName === targetStr ||
      phase.phaseName.toLowerCase() === targetStr.toLowerCase()
    ) {
      return phase;
    }
  }

  return undefined;
}

/**
 * Returns the diff status ('added' | 'modified' | 'removed' | 'unchanged') for a phase number or identifier.
 */
export function getPhaseDiffStatus(
  phaseNumber: number | string,
  diff?: TimelineDiffResult | null
): NodeDiffStatus {
  const delta = getPhaseDiffDelta(phaseNumber, diff);
  return delta ? delta.status : 'unchanged';
}
