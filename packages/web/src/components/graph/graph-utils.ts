import type { Phase, Plan } from '@gsd-viz/shared';
import type { PlanNodeType, DependencyEdgeType } from './graph-types.ts';

export interface GraphElements {
  nodes: PlanNodeType[];
  edges: DependencyEdgeType[];
}

export function buildGraphNodesAndEdges(
  phase: Phase,
  onNodeSelect?: (plan: Plan) => void
): GraphElements {
  const plans = phase.plans || [];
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
  const planById = new Map<string, Plan>();
  for (const plan of plans) {
    planById.set(plan.id, plan);
    planById.set(String(plan.plan), plan);
    // Also map full format like "02-01" or "01"
    const planPadded = String(plan.plan).padStart(2, '0');
    planById.set(planPadded, plan);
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
          const isParentInProgress = parentPlan?.status === 'in-progress';
          const isParentCompleted = parentPlan?.status === 'completed';

          edges.push({
            id: `edge-${dep}->${plan.id}`,
            source: parentPlan ? parentPlan.id : dep,
            target: plan.id,
            type: 'smoothstep',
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
