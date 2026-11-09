import type { ProjectSnapshot, Anomaly, Phase, Plan } from '@gsd-viz/shared';

/**
 * Calculates milestone and phase execution drift across the project snapshot.
 *
 * Checks:
 * 1. Wave ordering and wave stalls:
 *    If an earlier wave has plans that are incomplete or blocked while later waves are
 *    in-progress or completed, this indicates an out-of-order execution or wave stall.
 * 2. Blocked plans on execution paths:
 *    If any plan in an active or planned phase has status === 'blocked', this flags a critical
 *    path halt with slip ratio.
 * 3. Milestone task progress ratio:
 *    Calculates planned vs completed tasks/plans. If an active phase/milestone is stalled with
 *    < 30% progress while subsequent dependencies are waiting, flag drift risk.
 */
export function calculateMilestoneDrift(snapshot: ProjectSnapshot): Anomaly[] {
  const anomalies: Anomaly[] = [];

  // Group all phases by milestone or evaluate all phases in snapshot
  const phases = snapshot.phases || [];

  for (const phase of phases) {
    // If phase is completed, skip drift checks for it
    if (phase.status === 'completed') {
      continue;
    }

    const plans = phase.plans || [];
    if (plans.length === 0) continue;

    // Check 1: Blocked plans in active or planned phase
    const blockedPlans = plans.filter((p) => p.status === 'blocked');
    if (blockedPlans.length > 0) {
      const blockedIds = blockedPlans.map((p) => p.id);
      const totalPlans = plans.length;
      const slipPct = Math.round((blockedPlans.length / totalPlans) * 100);

      anomalies.push({
        id: `drift-blocked-${phase.number}`,
        type: 'milestone_drift',
        severity: 'critical',
        title: `Milestone Execution Halted by Blockers: Phase ${phase.number}`,
        description: `Phase ${phase.number} ('${phase.name}') has ${blockedPlans.length} blocked plan(s) (${blockedIds.join(', ')}). Estimated execution slip: ${slipPct}%.`,
        affectedNodes: blockedIds,
        timestamp: new Date().toISOString(),
      });
    }

    // Check 2: Wave sequence drift (earlier wave incomplete/blocked while later wave in-progress)
    const waveDrift = checkWaveDrift(phase);
    if (waveDrift) {
      anomalies.push(waveDrift);
    }

    // Check 3: Active phase low progress stall with downstream references
    if (phase.status === 'in-progress') {
      const completedPlans = plans.filter((p) => p.status === 'completed').length;
      const progressRatio = plans.length > 0 ? completedPlans / plans.length : 0;
      const progressPct = Math.round(progressRatio * 100);

      // Check if subsequent phases are waiting or depending on this phase
      const subsequentPhases = phases.filter(
        (other) =>
          other.number !== phase.number &&
          (other.status === 'in-progress' || other.status === 'planned')
      );

      let hasDownstreamDeps = false;
      for (const nextPhase of subsequentPhases) {
        for (const nextPlan of nextPhase.plans || []) {
          for (const dep of nextPlan.depends_on || []) {
            if (plans.some((p) => p.id === dep)) {
              hasDownstreamDeps = true;
              break;
            }
          }
          if (hasDownstreamDeps) break;
        }
        if (hasDownstreamDeps) break;
      }

      if (progressRatio < 0.3 && hasDownstreamDeps && plans.length > 1) {
        anomalies.push({
          id: `drift-progress-${phase.number}`,
          type: 'milestone_drift',
          severity: 'warning',
          title: `Milestone Pace Risk: Phase ${phase.number} Progress Lagging`,
          description: `Phase ${phase.number} ('${phase.name}') is active with only ${progressPct}% plan completion, while downstream phases are blocked or actively waiting for its outputs.`,
          affectedNodes: plans.map((p) => p.id),
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  // Also check milestone-level status vs phase status
  for (const milestone of snapshot.milestones || []) {
    if (milestone.status === 'completed') continue;
    // If all phases in milestone are complete but milestone status is not completed, or vice versa
    const milestonePhases = milestone.phases || [];
    if (milestonePhases.length > 0) {
      const allPhasesComplete = milestonePhases.every((p) => (p.status as string) === 'completed');
      if (allPhasesComplete && (milestone.status as string) !== 'completed') {
        // Milestone is ready to archive or complete
      }
    }
  }

  return anomalies;
}

/**
 * Checks for wave out-of-order execution or stalls within a phase.
 */
function checkWaveDrift(phase: Phase): Anomaly | null {
  const plans = phase.plans || [];
  if (plans.length === 0) return null;

  // Group plans by wave number
  const waveMap = new Map<number, Plan[]>();
  for (const plan of plans) {
    const w = plan.wave || 1;
    if (!waveMap.has(w)) waveMap.set(w, []);
    waveMap.get(w)!.push(plan);
  }

  const sortedWaves = Array.from(waveMap.keys()).sort((a, b) => a - b);
  if (sortedWaves.length <= 1) return null;

  // Check if any wave W has plans in-progress or completed while an earlier wave W_prev has incomplete/blocked plans
  for (let i = 0; i < sortedWaves.length; i++) {
    const waveNum = sortedWaves[i];
    const wavePlans = waveMap.get(waveNum)!;
    const isWaveActiveOrDone = wavePlans.some(
      (p) => p.status === 'in-progress' || p.status === 'completed'
    );

    if (isWaveActiveOrDone) {
      // Check all preceding waves
      for (let j = 0; j < i; j++) {
        const prevWaveNum = sortedWaves[j];
        const prevWavePlans = waveMap.get(prevWaveNum)!;
        const incompletePrevPlans = prevWavePlans.filter(
          (p) => p.status !== 'completed'
        );

        if (incompletePrevPlans.length > 0) {
          const incompleteIds = incompletePrevPlans.map((p) => p.id);
          const activeLaterIds = wavePlans
            .filter((p) => p.status === 'in-progress' || p.status === 'completed')
            .map((p) => p.id);

          return {
            id: `drift-wave-${phase.number}-w${prevWaveNum}-w${waveNum}`,
            type: 'milestone_drift',
            severity: 'warning',
            title: `Wave Sequencing Drift in Phase ${phase.number}`,
            description: `Wave ${waveNum} plans (${activeLaterIds.join(', ')}) are executing or completed while earlier Wave ${prevWaveNum} has incomplete plans (${incompleteIds.join(', ')}).`,
            affectedNodes: [...incompleteIds, ...activeLaterIds],
            timestamp: new Date().toISOString(),
          };
        }
      }
    }
  }

  return null;
}
