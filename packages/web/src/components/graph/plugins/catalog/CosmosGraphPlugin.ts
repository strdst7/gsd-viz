import type { IGraphPlugin } from '../types.ts';
import { SpatialUniverseView } from '../../../graph3d/SpatialUniverseView.tsx';
import { Sparkles } from 'lucide-react';

export const CosmosGraphPlugin: IGraphPlugin = {
  id: 'cosmos',
  label: '3D Cosmos',
  icon: Sparkles,
  component: SpatialUniverseView as any,
  order: 30,
  description: 'Spatial 3D universe explorer of project milestones and phases',
  minimapSupported: false,
};
