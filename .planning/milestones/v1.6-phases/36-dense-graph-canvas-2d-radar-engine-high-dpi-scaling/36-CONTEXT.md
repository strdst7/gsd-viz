# Phase 36: Dense Graph Canvas 2D Radar Engine & High-DPI Scaling - Context

## Decisions

- **Decoupled Layer Architecture**:
  - Background `<RadarCanvas />` renders downscaled nodes, dependency lines, and status glyphs into a high-speed `<canvas>` element. Redraw is debounced and triggered strictly on graph topology changes or node status transitions, NOT on viewport pan frames.
  - Foreground `<InteractiveViewfinder />` floats over the canvas as a hardware-accelerated DOM overlay element, ensuring zero Canvas 2D rasterization load during active panning and dragging.
- **High-DPI Retina Scaling**:
  - `setupHiDPICanvas(canvas, width, height, dpr)`: sets `canvas.width = width * dpr`, `canvas.height = height * dpr`, CSS `width/height`, and calls `ctx.scale(dpr, dpr)`.
- **Status Radar Glyphs**:
  - `completed`: `#10b981` (emerald green dot)
  - `in-progress`: `#06b6d4` / active theme accent with pulse ring
  - `blocked`: `#ef4444` (crimson red alert glyph/diamond)
  - `pending`: `rgba(150, 150, 150, 0.4)` (muted slate dot)
- **Batch Rasterization Utilities**:
  - `packages/web/src/components/graph/viewport/radar-rasterizer.ts` with batch routines for nodes and simplified dependency corridors.
  - Target rasterization time: $< 2\text{ ms}$ for 100+ nodes.
