import { ForceSimulation3D } from './physics/force-simulation';
import { WorkerInMessage, WorkerOutMessage } from './physics/types';

// Web Worker context
const workerSelf = self as unknown as {
  postMessage: (message: WorkerOutMessage, transfer?: Transferable[]) => void;
  onmessage: ((event: MessageEvent<WorkerInMessage>) => void) | null;
};

let simulation: ForceSimulation3D | null = null;
let isRunning = false;
let intervalId: number | null = null;

// Reusable coordinate buffer to avoid allocations on each step
let coordinateBuffer: Float32Array | null = null;

function sendCoordinates(): void {
  if (!simulation || simulation.nodes.length === 0) return;

  const nodeCount = simulation.nodes.length;
  // If buffer was detached (transferred), allocate a new one of same size
  if (!coordinateBuffer || coordinateBuffer.byteLength === 0 || coordinateBuffer.length !== nodeCount * 3) {
    coordinateBuffer = new Float32Array(nodeCount * 3);
  }

  // Populate positions
  simulation.writePositions(coordinateBuffer);

  const message: WorkerOutMessage = {
    type: 'COORDINATES_STREAM',
    buffer: coordinateBuffer,
    alpha: simulation.alpha,
    step: simulation.stepCount,
    nodeCount,
  };

  // Transfer coordinateBuffer.buffer with zero-copy semantics
  const bufferToTransfer = coordinateBuffer.buffer;
  coordinateBuffer = null; // Mark as detached locally
  workerSelf.postMessage(message, [bufferToTransfer]);
}

function stopLoop(): void {
  isRunning = false;
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function stepLoop(): void {
  if (!simulation || !isRunning) return;

  if (simulation.isCool()) {
    stopLoop();
    sendCoordinates();
    const completeMsg: WorkerOutMessage = {
      type: 'SIMULATION_COMPLETE',
      alpha: simulation.alpha,
      totalSteps: simulation.stepCount,
    };
    workerSelf.postMessage(completeMsg);
    return;
  }

  simulation.step();
  sendCoordinates();
}

function startLoop(): void {
  if (isRunning) return;
  isRunning = true;
  // Run simulation at approx 60Hz inside worker
  intervalId = (setInterval as unknown as (fn: () => void, ms: number) => number)(stepLoop, 16);
}

workerSelf.onmessage = (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;
  if (!msg || !msg.type) return;

  try {
    switch (msg.type) {
      case 'INIT_GRAPH': {
        stopLoop();
        simulation = new ForceSimulation3D(msg.nodes, msg.links, msg.params);
        coordinateBuffer = new Float32Array(msg.nodes.length * 3);
        startLoop();
        break;
      }

      case 'STEP_TICK': {
        if (!simulation) break;
        const steps = msg.steps ?? 1;
        for (let i = 0; i < steps; i++) {
          if (!simulation.isCool()) {
            simulation.step();
          }
        }
        sendCoordinates();
        break;
      }

      case 'TICK_BATCH': {
        if (!simulation) break;
        for (let i = 0; i < msg.count; i++) {
          if (!simulation.isCool()) {
            simulation.step();
          }
        }
        sendCoordinates();
        break;
      }

      case 'SET_PARAMS': {
        if (simulation) {
          simulation.setParams(msg.params);
        }
        break;
      }

      case 'DRAG_NODE': {
        if (simulation) {
          simulation.pinNode(msg.nodeId, msg.position);
          simulation.restart(0.3); // Re-energize slightly during drag
          if (!isRunning && !simulation.isCool()) {
            startLoop();
          }
        }
        break;
      }

      case 'UNPIN_NODE': {
        if (simulation) {
          simulation.unpinNode(msg.nodeId);
          simulation.restart(0.2);
          if (!isRunning && !simulation.isCool()) {
            startLoop();
          }
        }
        break;
      }

      case 'RESTART': {
        if (simulation) {
          simulation.restart(msg.alpha ?? 1.0);
          if (!isRunning) {
            startLoop();
          }
        }
        break;
      }

      case 'TERMINATE': {
        stopLoop();
        simulation = null;
        coordinateBuffer = null;
        break;
      }

      default:
        break;
    }
  } catch (err: unknown) {
    const errorMsg: WorkerOutMessage = {
      type: 'ERROR',
      message: err instanceof Error ? err.message : String(err),
    };
    workerSelf.postMessage(errorMsg);
  }
};
