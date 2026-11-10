import { SpatialNode3D, SpatialLink3D } from '../types';

export interface SimulationParams {
  coulombConstant: number;      // Repulsion force multiplier (e.g. 500)
  springConstant: number;       // Spring attraction multiplier (e.g. 0.05)
  defaultSpringLength: number;  // Default rest length L0 (e.g. 30)
  centerGravity: number;        // Pull toward tier/orbital center (e.g. 0.01)
  damping: number;              // Velocity damping factor (e.g. 0.90)
  alphaDecay: number;           // Alpha cooling factor per step (e.g. 0.02)
  minAlpha: number;             // Minimum alpha before simulation stops (e.g. 0.001)
  timeStep: number;             // Delta time step per tick (e.g. 1.0)
  epsilon: number;              // Distance epsilon to avoid singularity (e.g. 0.1)
  maxVelocity: number;          // Maximum velocity clamping (e.g. 10.0)
}

export const DEFAULT_SIMULATION_PARAMS: SimulationParams = {
  coulombConstant: 800,
  springConstant: 0.04,
  defaultSpringLength: 40,
  centerGravity: 0.015,
  damping: 0.88,
  alphaDecay: 0.015,
  minAlpha: 0.001,
  timeStep: 1.0,
  epsilon: 1.0,
  maxVelocity: 15.0,
};

export interface WorkerNodeState {
  id: string;
  tier: string;
  parentId?: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fx: number;
  fy: number;
  fz: number;
  pinned: boolean;
}

export interface WorkerLinkState {
  sourceIndex: number;
  targetIndex: number;
  type: string;
  length: number;
  strength: number;
}

// Worker message protocol
export type WorkerInMessage =
  | {
      type: 'INIT_GRAPH';
      nodes: SpatialNode3D[];
      links: SpatialLink3D[];
      params?: Partial<SimulationParams>;
    }
  | {
      type: 'STEP_TICK';
      steps?: number;
    }
  | {
      type: 'TICK_BATCH';
      count: number;
    }
  | {
      type: 'SET_PARAMS';
      params: Partial<SimulationParams>;
    }
  | {
      type: 'DRAG_NODE';
      nodeId: string;
      position: [number, number, number];
      pinned?: boolean;
    }
  | {
      type: 'UNPIN_NODE';
      nodeId: string;
    }
  | {
      type: 'RESTART';
      alpha?: number;
    }
  | {
      type: 'TERMINATE';
    };

export type WorkerOutMessage =
  | {
      type: 'COORDINATES_STREAM';
      buffer: Float32Array;
      alpha: number;
      step: number;
      nodeCount: number;
    }
  | {
      type: 'SIMULATION_COMPLETE';
      alpha: number;
      totalSteps: number;
    }
  | {
      type: 'ERROR';
      message: string;
    };
