import { Status } from '@gsd-viz/shared';
export type { Status };

export type SpatialTier3D = 'root' | 'milestone' | 'phase' | 'plan' | 'task';

export interface SpatialNode3D {
  id: string;
  name: string;
  tier: SpatialTier3D;
  position: [number, number, number];
  velocity?: [number, number, number];
  radius: number;
  color?: string;
  status: Status;
  parentId?: string;
  metadata?: Record<string, unknown>;
}

export type SpatialLinkType3D = 'contains' | 'depends_on' | 'references';

export interface SpatialLink3D {
  source: string;
  target: string;
  type: SpatialLinkType3D;
  strength?: number;
  active?: boolean;
}

export interface SpatialGraphData3D {
  nodes: SpatialNode3D[];
  links: SpatialLink3D[];
}

export type FrameloopMode = 'always' | 'demand' | 'never';

export interface WebGLContextManagerOptions {
  maxContexts?: number;
}
