# Project Retrospective: gsd-viz

## Milestone: v1.6 — Dynamic Canvas Viewport & Graph Minimap Engine

**Shipped:** 2026-11-27  
**Phases:** 5 | **Plans:** 10

### What Was Built
- Universal `IViewportDriver` contract bridging both `@xyflow/react` and `@antv/g6` graph engines.
- Pure mathematical projection matrix (`viewport-matrix.ts`) ensuring seamless bidirectional coordinate conversion without aspect ratio distortion or coordinate overflow on negative Dagre offsets.
- 60 FPS bidirectional camera panning and viewfinder dragging decoupled from React state via `requestAnimationFrame` and an interaction source concurrency lock.
- Canvas 2D status radar rasterizer capable of batch rendering 150+ nodes in sub-2ms with mini status indicators and dependency corridors.
- Authentic morphological housing (`ThemedMinimapHousing.tsx`) adapting to active `data-geometry` tokens (CAD, Wipeout, Chamfered, CRT) with audio telemetry cues and 'M' hotkey support.

### What Worked
- **Decoupled Driver Pattern**: Abstracting the graph viewport behind `IViewportDriver` allowed the minimap UI and viewfinder dragging logic to remain completely agnostic of React Flow vs AntV G6 internals.
- **Pure Math Layer**: Testing the projection math in isolation before hooking up Canvas and DOM events caught edge-case coordinate clamping issues early.
- **Direct DOM & RAF Sync**: Decoupling camera drag translation from React component state prevented component re-render cascading during high-frequency panning.

### What Was Inefficient
- Discrepancy between G6 zoomTo options signature across AntV versions required type assertion adjustments.

### Patterns Established
- `IViewportDriver`: Single interface for camera inspection, viewport coordinate transformation, pan centering, and focal zooming.
- Multi-engine minimap integration pattern with single shared store state (`showMinimap`, `toggleMinimap`).

### Key Lessons
- Separate the rendering of high-frequency interactive overlays (HTML/SVG viewfinder) from static background elements (Canvas 2D status radar) to maintain 60 FPS fluid interactions without repainting the entire canvas.

---
