# Phase 8: 3D Spatial Universe & WebGL Multi-Engine — Context & Decisions

**Phase:** 8
**Mode:** mvp
**Goal:** Render a 3D interactive force-directed spatial universe of project milestones, phases, and tasks using Three.js and React Three Fiber v9 with Web Worker physics and clean GPU memory management.
**Requirements:** GRAPH3D-01, GRAPH3D-02, GRAPH3D-03
**Created:** 2026-11-10

## Decisions Locked

### 1. 3D Spatial Universe Architecture (`packages/web`)
- **Package Selection:** Three.js (`three` + `@types/three`) and React Three Fiber v9 (`@react-three/fiber` + `@react-three/drei`) compatible with React 19.
- **Topological Layout:** Cosmic multi-tier clustering:
  - Central Sun / Core = Project Root.
  - Planetary Orbit Centers = Milestones / Phases.
  - Satellites / Constellation Nodes = Plans & Tasks with wave orbital rings.
  - Directed 3D Bezier / Tube Splines = Dependency links between plans, glowing when active.

### 2. Offscreen Web Worker Physics Simulation (GRAPH3D-02)
- To maintain 60fps UI responsiveness and zero jank during simulation calculations, run the 3D force simulation (Coulomb electrostatic repulsion, Hooke spring attraction, centering gravity) inside a dedicated `Web Worker` (`packages/web/src/components/graph3d/physics.worker.ts`).
- Transfer coordinates to the main thread via shared `Float32Array` buffers on animation frames.

### 3. GPU Memory Management & WebGL Context Isolation (GRAPH3D-03)
- **Singleton Canvas & Context Pooling:** Mount a singleton 3D canvas that is paused (`setFrameloop('never')`) when navigating away to 2D views, preventing WebGL context loss errors (`webglcontextlost`) and the browser 8-context limit.
- **InstancedMesh & Level-of-Detail (LOD):** Use `InstancedMesh` for rendering hundreds of plan/task nodes in a single draw call, transitioning to simplified point sprites at distant zoom levels.
- **Recursive Resource Disposal:** Explicit cleanup of geometries, materials, and textures when unmounting.

### 4. Navigation & Interaction Linkage
- Add `'3d'` to `ViewModeTabs.tsx` ("3D Universe").
- OrbitControls with mouse drag rotation, pinch zoom, and fly-to focus camera animations on node click.
- Clicking any 3D node triggers camera focus and opens the slide-over Markdown Preview Drawer.
