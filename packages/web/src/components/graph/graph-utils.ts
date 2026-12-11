import type { Phase, Plan, TimelineDiffResult } from '@gsd-viz/shared';
import type { PlanNodeType, DependencyEdgeType } from './graph-types.ts';

export interface GraphElements {
  nodes: PlanNodeType[];
  edges: DependencyEdgeType[];
}

export function buildGraphNodesAndEdges(
  phase?: Phase | null,
  onNodeSelect?: (plan: Plan) => void,
  activeDiff?: TimelineDiffResult | null
): GraphElements {
  const plans = [...(phase?.plans || [])];

  // Synthesize ghost Plan objects for removed plans to guarantee Dagre layout stability (per D-02)
  if (activeDiff && phase) {
    const phaseDelta = activeDiff.phases?.find((p) => {
      const pNum = String(p.phaseNumber).replace(/^0+/, '');
      const curNum = String(phase.number).replace(/^0+/, '');
      return (
        pNum === curNum ||
        String(p.phaseNumber) === String(phase.number) ||
        p.phaseName === phase.name
      );
    });

    if (phaseDelta && phaseDelta.plans) {
      for (const planDelta of phaseDelta.plans) {
        if (planDelta.status === 'removed') {
          const alreadyExists = plans.some(
            (p) =>
              p.id === planDelta.planId ||
              p.id.toLowerCase() === planDelta.planId.toLowerCase() ||
              p.id.replace(/-PLAN$/i, '') === planDelta.planId.replace(/-PLAN$/i, '')
          );
          if (!alreadyExists) {
            const ghostPlan: Plan = {
              id: planDelta.planId,
              phase: String(phase.number ?? planDelta.phaseNumber),
              plan: planDelta.planId.replace(/^[0-9]+-/, '').replace(/-PLAN$/i, ''),
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'planned',
              objective:
                planDelta.details ||
                'Removed plan (ghost placeholder for layout stability)',
            };
            plans.push(ghostPlan);
          }
        }
      }
    }
  }
  const nodes: PlanNodeType[] = [];
  const edges: DependencyEdgeType[] = [];

  // Group plans by wave to compute horizontal layers and vertical offsets
  const waveMap = new Map<number, Plan[]>();
  for (const plan of plans) {
    const wave = plan.wave || 1;
    if (!waveMap.has(wave)) {
      waveMap.set(wave, []);
    }
    waveMap.get(wave)!.push(plan);
  }

  // Find plan status by plan identifier or id for parent edge styling
  // We index: plan.id ("01-01-PLAN"), "01-01", "1", "01", etc.
  const planById = new Map<string, Plan>();
  for (const plan of plans) {
    planById.set(plan.id, plan);
    planById.set(plan.id.toLowerCase(), plan);
    const idWithoutPlan = plan.id.replace(/-PLAN$/i, '');
    planById.set(idWithoutPlan, plan);
    planById.set(String(plan.plan), plan);
    const planPadded = String(plan.plan).padStart(2, '0');
    planById.set(planPadded, plan);
    // Also index "phaseNumber-planNumber" like "01-01" or "1-1"
    if (plan.phase) {
      const match = plan.phase.match(/^0*(\d+)/);
      if (match) {
        const pNum = match[1].padStart(2, '0');
        planById.set(`${pNum}-${planPadded}`, plan);
      }
    }
  }

  // Calculate coordinates:
  // Wave columns along X axis, index within wave along Y axis
  const HORIZONTAL_SPACING = 340;
  const VERTICAL_SPACING = 210;
  const X_OFFSET = 50;
  const Y_OFFSET = 50;

  for (const [wave, wavePlans] of waveMap.entries()) {
    wavePlans.forEach((plan, index) => {
      const x = X_OFFSET + (wave - 1) * HORIZONTAL_SPACING;
      const y = Y_OFFSET + index * VERTICAL_SPACING;

      nodes.push({
        id: plan.id,
        type: 'planNode',
        position: { x, y },
        data: {
          plan,
          onSelect: onNodeSelect,
        },
      });

      // Construct dependency edges
      if (plan.depends_on && plan.depends_on.length > 0) {
        for (const dep of plan.depends_on) {
          const parentPlan = planById.get(dep);
          const sourceId = parentPlan ? parentPlan.id : dep;
          // React Flow requires both source and target to exist in nodes
          const sourceExists = plans.some((p) => p.id === sourceId);
          if (!sourceExists) continue;

          const isParentInProgress = parentPlan?.status === 'in-progress';
          const isParentCompleted = parentPlan?.status === 'completed';

          edges.push({
            id: `edge-${sourceId}->${plan.id}`,
            source: sourceId,
            target: plan.id,
            type: 'default', // React Flow's default is cubic Bezier curve
            animated: isParentInProgress,
            style: {
              stroke: isParentCompleted
                ? '#10b981'
                : isParentInProgress
                  ? '#06b6d4'
                  : '#475569',
              strokeWidth: 2,
            },
          });
        }
      }
    });
  }

  return { nodes, edges };
}
