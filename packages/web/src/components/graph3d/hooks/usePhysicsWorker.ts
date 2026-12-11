import { useEffect, useRef, useState, useCallback } from 'react';
import { SpatialNode3D, SpatialLink3D } from '../types';
import {
  SimulationParams,
  WorkerInMessage,
  WorkerOutMessage,
} from '../physics/types';

export interface UsePhysicsWorkerOptions {
  params?: Partial<SimulationParams>;
  onSimulationComplete?: (totalSteps: number) => void;
  onCoordinatesUpdate?: (positions: Float32Array, alpha: number) => void;
}

export interface UsePhysicsWorkerReturn {
  /**
   * Ref holding the latest Float32Array coordinate buffer:
   * [x0, y0, z0, x1, y1, z1, ...]
   * Read directly inside R3F useFrame callbacks with zero React re-render thrashing.
   */
  positionsRef: React.MutableRefObject<Float32Array | null>;
  alphaRef: React.MutableRefObject<number>;
  isSimulating: boolean;
  restartSimulation: (alpha?: number) => void;
  dragNode: (nodeId: string, position: [number, number, number], pinned?: boolean) => void;
  unpinNode: (nodeId: string) => void;
  stepSimulation: (steps?: number) => void;
}

export function usePhysicsWorker(
  nodes: SpatialNode3D[],
  links: SpatialLink3D[],
  options: UsePhysicsWorkerOptions = {}
): UsePhysicsWorkerReturn {
  const { params, onSimulationComplete, onCoordinatesUpdate } = options;

  const workerRef = useRef<Worker | null>(null);
  const positionsRef = useRef<Float32Array | null>(null);
  const alphaRef = useRef<number>(1.0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Initialize and manage Web Worker instance
  useEffect(() => {
    // Vite native worker instantiation
    const worker = new Worker(
      new URL('../physics.worker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data;
      if (!msg) return;

      switch (msg.type) {
        case 'COORDINATES_STREAM': {
          positionsRef.current = msg.buffer;
          alphaRef.current = msg.alpha;
          if (onCoordinatesUpdate) {
            onCoordinatesUpdate(msg.buffer, msg.alpha);
          }
          break;
        }

        case 'SIMULATION_COMPLETE': {
          alphaRef.current = msg.alpha;
          setIsSimulating(false);
          if (onSimulationComplete) {
            onSimulationComplete(msg.totalSteps);
          }
          break;
        }

        case 'ERROR': {
          console.error('[usePhysicsWorker] Worker error:', msg.message);
          break;
        }

        default:
          break;
      }
    };

    return () => {
      // Explicit worker termination to prevent orphaned threads (T-08-05 mitigation)
      if (workerRef.current) {
        const terminateMsg: WorkerInMessage = { type: 'TERMINATE' };
        workerRef.current.postMessage(terminateMsg);
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []); // Run once on mount

  // Sync graph topology with the worker whenever nodes or links change
  useEffect(() => {
    if (!workerRef.current) return;

    if (nodes.length === 0) {
      positionsRef.current = null;
      setIsSimulating(false);
      return;
    }

    setIsSimulating(true);
    alphaRef.current = 1.0;

    const initMsg: WorkerInMessage = {
      type: 'INIT_GRAPH',
      nodes,
      links,
      params,
    };
    workerRef.current.postMessage(initMsg);
  }, [nodes, links, params]);

  const restartSimulation = useCallback((alpha: number = 1.0) => {
    if (!workerRef.current) return;
    setIsSimulating(true);
    alphaRef.current = alpha;
    const msg: WorkerInMessage = { type: 'RESTART', alpha };
    workerRef.current.postMessage(msg);
  }, []);

  const dragNode = useCallback(
    (nodeId: string, position: [number, number, number], pinned: boolean = true) => {
      if (!workerRef.current) return;
      const msg: WorkerInMessage = {
        type: 'DRAG_NODE',
        nodeId,
        position,
        pinned,
      };
      workerRef.current.postMessage(msg);
    },
    []
  );

  const unpinNode = useCallback((nodeId: string) => {
    if (!workerRef.current) return;
    const msg: WorkerInMessage = {
      type: 'UNPIN_NODE',
      nodeId,
    };
    workerRef.current.postMessage(msg);
  }, []);

  const stepSimulation = useCallback((steps: number = 1) => {
    if (!workerRef.current) return;
    const msg: WorkerInMessage = {
      type: 'STEP_TICK',
      steps,
    };
    workerRef.current.postMessage(msg);
  }, []);

  return {
    positionsRef,
    alphaRef,
    isSimulating,
    restartSimulation,
    dragNode,
    unpinNode,
    stepSimulation,
  };
}
