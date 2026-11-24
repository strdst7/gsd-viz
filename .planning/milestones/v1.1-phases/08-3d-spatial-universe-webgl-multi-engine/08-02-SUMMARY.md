---
phase: 08-3d-spatial-universe-webgl-multi-engine
plan: 02
status: complete
subsystem: web/graph3d
tags:
  - webgl
  - physics
  - web-worker
  - 3d
  - r3f
  - simulation
dependency_graph:
  requires:
    - 08-01
  provides:
    - 3D force physics simulation engine
    - Web Worker off-thread physics processing
    - usePhysicsWorker React hook
  affects:
    - packages/web/src/components/graph3d
tech_stack:
  added: []
  patterns:
    - Offscreen Web Worker force simulation
    - Zero-copy transferable Float32Array streaming
    - Coulomb electrostatic repulsion & Hooke spring relaxation
    - Orbit/radial centering gravity & Euler integration
    - Mutating ref synchronization for R3F frame loops without React re-rendering
key_files:
  created:
    - packages/web/src/components/graph3d/physics/types.ts
    - packages/web/src/components/graph3d/physics/force-simulation.ts
    - packages/web/src/components/graph3d/physics.worker.ts
    - packages/web/src/components/graph3d/hooks/usePhysicsWorker.ts
    - packages/web/test/physics-simulation.test.ts
  modified: []
decisions:
  - Stream 3D coordinates from Web Worker to the main thread via transferable Float32Array buffers with zero-copy semantics, avoiding JSON serialization overhead.
  - Expose mutable positionsRef in usePhysicsWorker so R3F useFrame render loops can read updated coordinates directly without triggering React component re-renders.
  - Implement alpha cooling decay with minimum energy threshold to automatically shut off simulation loop and preserve CPU/battery life.
metrics:
  duration: 4m
  completed_date: "2026-11-10"
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
  plan_head_before: a8ffdeb
  plan_head_after: 934237a
---

# Phase 08 Plan 02: 3D Force-Directed Physics Simulation Engine Summary

Implemented off-thread 3D vector force physics simulation running completely inside a dedicated Web Worker (`physics.worker.ts`) with zero-copy `Float32Array` buffer streaming, Coulomb electrostatic repulsion, Hooke spring attraction, centering gravity, and React hook integration (`usePhysicsWorker`).

## Accomplishments

1. **Pure 3D Force Simulation Engine (`force-simulation.ts`)**:
   - Coulomb electrostatic repulsion ($F = k_{coulomb} / (r^2 + \epsilon)$) between all node pairs in Euclidean 3D space.
   - Hooke spring attraction ($F = k_{spring} \times (r - L_0)$) along dependency links and containment relationships.
   - Centering gravity pulling nodes toward phase centers and world origin.
   - Euler numerical integration with velocity damping and velocity clamping.
   - Alpha cooling decay mechanism stopping computation once the system reaches equilibrium.

2. **Dedicated Web Worker Script (`physics.worker.ts`)**:
   - Runs offscreen at 60Hz without blocking the main browser UI thread.
   - Zero-copy ArrayBuffer transfer via `postMessage(message, [buffer.buffer])`.
   - Node pinning and dynamic dragging support (`DRAG_NODE`, `UNPIN_NODE`).
   - Automatically pauses computation when alpha drops below `minAlpha` (0.001).

3. **React Hook Consumer (`usePhysicsWorker.ts`)**:
   - Manages Web Worker lifecycle with explicit termination on unmount (T-08-05 mitigation).
   - Exposes `positionsRef` directly to R3F `useFrame` callbacks without causing React state thrashing or re-renders.
   - Provides user interaction callbacks for interactive node dragging and simulation restarts.

4. **Automated Unit Testing (`physics-simulation.test.ts`)**:
   - Verified Coulomb repulsion expands node distance.
   - Verified Hooke spring attraction contracts displaced nodes toward rest length.
   - Verified centering gravity pulls children toward parent positions.
   - Verified alpha cooling terminates simulation at equilibrium.
   - Verified Float32Array coordinate packing and precision.

## Deviations from Plan

None - plan executed exactly as written.

## Threat Model Mitigations Handled

- **T-08-04 (Denial of Service / Runaway Loops)**: Alpha cooling decay exponentially reduces simulation energy and stops the timer loop when equilibrium is reached.
- **T-08-05 (Memory Leak / Orphaned Workers)**: Added explicit `TERMINATE` message and `worker.terminate()` in `useEffect` cleanup.
- **T-08-06 (Data Corruption)**: Reallocated detached Float32Array buffers on each stream step to prevent detached buffer access errors.

## Self-Check: PASSED
- `packages/web/src/components/graph3d/physics/types.ts`: FOUND
- `packages/web/src/components/graph3d/physics/force-simulation.ts`: FOUND
- `packages/web/src/components/graph3d/physics.worker.ts`: FOUND
- `packages/web/src/components/graph3d/hooks/usePhysicsWorker.ts`: FOUND
- `packages/web/test/physics-simulation.test.ts`: FOUND
- Commits ac91d57, 1400adf, 934237a: VERIFIED
