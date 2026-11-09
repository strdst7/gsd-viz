import type { Plan } from '@gsd-viz/shared';
import type { Node, Edge } from '@xyflow/react';

export interface PlanNodeData extends Record<string, unknown> {
  plan: Plan;
  isSelected?: boolean;
  onSelect?: (plan: Plan) => void;
}

export type PlanNodeType = Node<PlanNodeData, 'planNode'>;
export type DependencyEdgeType = Edge<{ animated?: boolean }>;
