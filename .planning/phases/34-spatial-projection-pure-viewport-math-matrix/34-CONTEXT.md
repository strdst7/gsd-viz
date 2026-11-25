# Phase 34: Spatial Projection & Pure Viewport Math Matrix - Context

## Decisions

- **Module Location**: `packages/web/src/components/graph/viewport/` — Dedicated viewport engine module (`viewport-matrix.ts`, `viewport-types.ts`, `viewport-matrix.test.ts`).
- **Aspect Ratio & Bounds Logic**: `object-fit: contain` logic with 10% safety margin buffer (`marginRatio = 0.10`). Prevents edge clipping on extreme graph aspect ratios, negative Dagre coordinate offsets, and single-node edge cases.
- **Viewfinder Clamping**: Clamp viewfinder rectangle within minimap bounds and scale/clamp viewfinder dimensions smoothly when zoomed out or panned beyond graph bounds.

## Canonical Formulas & Contracts

- **World Bounds Calculation**:
  - `computeGraphBounds(nodes: Array<{ position: { x: number, y: number }, width?: number, height?: number }>, marginRatio = 0.10): GraphBounds`
  - Encapsulates `[minX, minY, maxX, maxY]` with safe padding `paddingX = Math.max(width * marginRatio, 40)`, `paddingY = Math.max(height * marginRatio, 40)`.
- **Coordinate Matrix Transformations**:
  - `worldToMinimap(worldPt: Point, bounds: GraphBounds, minimapSize: Size): Point`
  - `minimapToWorld(minimapPt: Point, bounds: GraphBounds, minimapSize: Size): Point`
  - Uniform scale factor $S = \min(w_{mini} / w_{world}, h_{mini} / h_{world})$, centered letterboxing/pillarboxing offsets $(offsetX, offsetY)$.
- **Viewfinder Calculation**:
  - `calculateViewfinderRect(viewport: CanvasViewport, bounds: GraphBounds, minimapSize: Size, canvasSize: Size): ViewfinderRect`
  - Maps visible canvas viewport $(x, y, zoom)$ to minimap coordinate rectangle $(vx, vy, vw, vh)$ with boundary clamping and zero negative dimensions.
