import type { IGraphPlugin } from '../types.ts';
import { GraphCanvas } from '../../GraphCanvas.tsx';
import { GitBranch } from 'lucide-react';

export const PlanGraphPlugin: IGraphPlugin = {
  id: 'graph',
  label: '2D Graph',
  icon: GitBranch,
  component: GraphCanvas as any,
  order: 10,
  description: 'Interactive 2D Plan DAG focused on active phase dependencies',
  minimapSupported: true,
};
