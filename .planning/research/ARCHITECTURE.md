# Architecture Research: Dynamic Canvas Viewport & Graph Minimap Engine

**Domain:** High-Performance Visual Telemetry Station & Graph Navigation (`gsd-viz`)  
**Milestone:** v1.6 Dynamic Canvas Viewport & Graph Minimap Engine  
**Researched:** 2026-11-25  
**Confidence:** HIGH  

---

## Executive Architectural Summary

In milestones v1.0 through v1.5, `gsd-viz` established rich interactive graph experiences: the 2D Plan DAG using `@xyflow/react` (`GraphCanvas.tsx`), the Macro Dependency DAG using `@antv/g6` (`MacroGraphCanvas.tsx`), and a 3D spatial phase galaxy (`Graph3DCanvas.tsx`). Visual styles were unified under a morphological token cascade (`data-theme` and `data-geometry`) supporting 18 themes and 10 geometry types (e.g. `cad`, `crt`, `chamfered`, `tactile`).

However, navigation across extensive project graphs suffers from critical architectural limitations:
1. **Engine Divergence & Inconsistent Viewport Controls:** `@xyflow/react` uses an embedded SVG `<MiniMap>` while `@antv/g6` uses an internal G6 v5 canvas plugin (`type: 'minimap'`). These built-in minimaps cannot share styling, cannot project theme-accurate morphological chrome (e.g. CAD crosshair reticles, CRT amber scanline tints, Wipeout chamfers, or Dieter Rams tactile borders), and lack unified interaction mechanics.
2. **Viewport Dragging Overhead & React Re-render Bottlenecks:** Naive two-way coordinate synchronization via Zustand or React component state at 60 FPS causes catastrophic React component tree re-renders and layout recalculations across large node trees.
3. **Dense Graph Scale Inefficiencies (100+ Nodes):** In dense multi-phase graphs, rendering full DOM/SVG nodes inside minimaps introduces severe DOM thrashing. Downscaled nodes require a high-efficiency Canvas 2D rasterization pipeline that renders simplified status radar glyphs/dots (`completed`, `running`, `blocked`, `pending`) rather than heavy composite components.

Milestone v1.6 introduces a unified, decoupled **Canvas Viewport & Graph Minimap Engine** (`GraphMinimapEngine`). By abstracting canvas viewport math into a standardized coordinate transformation pipeline and decoupling high-frequency dragging gestures into an unbuffered RAF/direct-canvas event loop, the engine achieves rock-solid 60 FPS bidirectional pan/zoom synchronization across both `@xyflow/react` and `@antv/g6` viewports while rendering authentic morphological shells.

---

## System Overview & Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                               Presentation & Shell Layer                                 │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│  GraphCanvas (@xyflow/react)                     MacroGraphCanvas (@antv/g6 v5)         │
│  ├── ReactFlow Viewport                          ├── G6 Graph Canvas                    │
│  └── GraphViewportOverlay                        └── MacroViewportOverlay               │
│      └── UnifiedMinimap (Themed Chrome Shell: CadCrosshairs / HudFrame / Rams Border)    │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                           Minimap Viewport & Chrome Layer                               │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│  Interactive Minimap Component (`<GraphMinimap />`)                                     │
│  ├── Viewfinder Rect (Draggable SVG/HTML bounding box with interactive handles)        │
│  ├── Canvas 2D Radar Layer (High-speed offscreen-buffered node & edge rasterizer)        │
│  ├── Interactive Event Dispatcher (Pointer capture, click-to-pan, wheel zoom)           │
│  └── Morphological Reticle Overlay (CAD crosshairs, CRT phosphor tint, scanlines)       │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                     Coordinate Transformation & Sync Pipeline                           │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│  `ViewportTransformBridge` (Bidirectional coordinate mapping & 60 FPS sync)              │
│  ├── Graph World Bounding Box Engine (Calculates graph extents [minX, minY, maxX, maxY])│
│  ├── World-to-Minimap Projection Matrix: [X_mini, Y_mini] = scale * (X_world - minX)   │
│  ├── Viewfinder Box Derivation: [V_x, V_y, V_w, V_h] = Project(ViewportExtents)         │
│  ├── Minimap-to-World Inverse Matrix: [X_world, Y_world] = (Pos_mini / scale) + minX   │
│  └── RAF Direct-Mutation Controller (Bypasses React reconciliation during pan/drag)     │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                           Adapter & Driver Abstraction                                  │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│  `IViewportDriver` Contract (Uniform interface for canvas engines)                       │
│  ├── `ReactFlowViewportDriver`: hooks into `useReactFlow()` (`setViewport`, `getViewport`)│
│  └── `G6ViewportDriver`: wraps `graph.zoomTo()`, `graph.translateTo()`, `graph.getView()`│
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Coordinate Transformation Pipeline

Synchronizing the main graph canvas (where coordinates exist in graph world space $[-\infty, \infty]$ under zoom scale $Z$) with a fixed minimap box (e.g. $220 \times 140\text{ px}$) requires an unambiguous mathematical transformation pipeline.

### 1. World Bounds Computation
The engine computes the enclosing bounding box of all active nodes in the graph:
$$\text{WorldBounds} = [X_{\min}, Y_{\min}, X_{\max}, Y_{\max}]$$
$$\text{WorldWidth} = \max(X_{\max} - X_{\min}, 100), \quad \text{WorldHeight} = \max(Y_{\max} - Y_{\min}, 100)$$

With safety padding $\Delta_{\text{pad}}$ (e.g. 10% on each edge) to ensure boundary nodes never clip:
$$\text{BoundsPadded} = [X_{\min} - \Delta_x, Y_{\min} - \Delta_y, X_{\max} + \Delta_x, Y_{\max} + \Delta_y]$$

### 2. Aspect Ratio & Scale Factor ($S$)
Given minimap canvas inner dimensions $[W_{\text{mini}}, H_{\text{mini}}]$:
$$S = \min\left(\frac{W_{\text{mini}}}{\text{WorldWidth}_{\text{padded}}}, \frac{H_{\text{mini}}}{\text{WorldHeight}_{\text{padded}}}\right)$$

Minimap offsets to center the content within the minimap:
$$O_x = \frac{W_{\text{mini}} - (\text{WorldWidth}_{\text{padded}} \cdot S)}{2}$$
$$O_y = \frac{H_{\text{mini}} - (\text{WorldHeight}_{\text{padded}} \cdot S)}{2}$$

### 3. Forward Projection: World Space $\rightarrow$ Minimap Space
For any point or node position $(X_w, Y_w)$:
$$X_m = O_x + (X_w - X_{\min,\text{padded}}) \cdot S$$
$$Y_m = O_y + (Y_w - Y_{\min,\text{padded}}) \cdot S$$

### 4. Main Canvas Viewport Extraction
The main canvas viewport defines what the user currently sees through their screen dimensions $[W_{\text{screen}}, H_{\text{screen}}]$ under zoom level $Z$ and pan offset $(T_x, T_y)$:
- In React Flow: Screen point $(0, 0)$ maps to World $( -T_x / Z, -T_y / Z )$.
- Visible World Width: $W_{\text{vis}} = W_{\text{screen}} / Z$.
- Visible World Height: $H_{\text{vis}} = H_{\text{screen}} / Z$.
- Visible World Bounding Box:
  $$V_{\text{world}} = \left[-\frac{T_x}{Z}, -\frac{T_y}{Z}, W_{\text{vis}}, H_{\text{vis}}\right]$$

### 5. Viewfinder Box Projection
Transforming the visible world bounding box into the minimap viewfinder rect $[V_x, V_y, V_w, V_h]$:
$$V_x = O_x + \left(-\frac{T_x}{Z} - X_{\min,\text{padded}}\right) \cdot S$$
$$V_y = O_y + \left(-\frac{T_y}{Z} - Y_{\min,\text{padded}}\right) \cdot S$$
$$V_w = W_{\text{vis}} \cdot S = \frac{W_{\text{screen}}}{Z} \cdot S$$
$$V_h = H_{\text{vis}} \cdot S = \frac{H_{\text{screen}}}{Z} \cdot S$$

### 6. Inverse Projection: Minimap Interaction $\rightarrow$ Main Canvas Viewport
When the user drags the viewfinder or clicks on minimap coordinate $(M_x, M_y)$:
1. Calculate target center in world space:
   $$X_{w,\text{center}} = X_{\min,\text{padded}} + \frac{M_x - O_x}{S}$$
   $$Y_{w,\text{center}} = Y_{\min,\text{padded}} + \frac{M_y - O_y}{S}$$
2. Convert desired world center back to main canvas translation $(T_x, T_y)$ keeping current zoom $Z$:
   $$T_x = \frac{W_{\text{screen}}}{2} - X_{w,\text{center}} \cdot Z$$
   $$T_y = \frac{H_{\text{screen}}}{2} - Y_{w,\text{center}} \cdot Z$$
3. Dispatch directly to the active driver (`ReactFlowViewportDriver` or `G6ViewportDriver`).

---

## 60 FPS Bidirectional Synchronization Pattern (Direct RAF Decoupling)

A major pitfall in canvas synchronizers is triggering React state updates on pointer move events. Setting `useState` or Zustand updates on every mousemove causes 60 renders per second of parent containers, destroying UI performance.

### Architecture for Fluid Sync:
1. **Unbuffered RAF Loop for Viewfinder Dragging:**
   - The interactive viewfinder element utilizes Pointer Events (`onPointerDown`, `setPointerCapture`, `onPointerMove`, `onPointerUp`).
   - During dragging, pointer coordinates are stored in a mutable ref (`dragDeltaRef`).
   - A single `requestAnimationFrame` calculates the new world translation and calls driver methods (`driver.setViewportImmediate(x, y, zoom)`).
   - In React Flow, this invokes `reactFlowInstance.setViewport({ x, y, zoom })` directly without going through React component state.
   - In AntV G6, this calls `graph.translateTo({ x, y })` / `graph.zoomTo(zoom)` directly.
   - The viewfinder DOM element is updated immediately via CSS hardware-accelerated transforms:
     ```typescript
     viewfinderEl.style.transform = `translate3d(${vx}px, ${vy}px, 0)`;
     ```
2. **Reverse Sync (Canvas Pan/Zoom $\rightarrow$ Minimap Viewfinder):**
   - Main canvas movement events (`onMove` in React Flow, `afterrender` / `viewportchange` in G6) trigger an event listener that updates `viewfinderEl.style.transform` directly, completely avoiding React re-render cycles during user canvas navigation.
   - State synchronization to Zustand (for telemetry or persistence) occurs strictly debounced on gesture end (`onMoveEnd`, `onPointerUp`).

---

## Thematic & Morphological Styling Engine Harmonization

`gsd-viz` features 18 themes and 10 geometry profiles (`data-geometry`). The minimap engine must not be a plain rounded grey box; it must dynamically morph according to the active theme's physical profile.

| Geometry Profile | Minimap Container Chrome | Viewfinder Reticle Style | Radar Node Aesthetics |
| :--- | :--- | :--- | :--- |
| **`cad` / `blueprint_cad`** | Sharp 0px borders, precision corner tick marks (`CadCrosshairs`), blueprint blue background | 1px dotted amber/cyan reticle with center crosshairs ($+$) | Sharp micro-squares ($4\times4\text{px}$) with technical coordinate overlays |
| **`crt` / `terminal`** | Curved tube bezel mask, phosphor scanlines overlay, vignette glow | High-contrast neon green/amber dashed box with flickering border | Glowing phosphor dots with radial falloff (`ctx.shadowBlur = 4`) |
| **`chamfered` / `wipeout`** | 45-degree angled chamfered corners (`ChamferCard` with `polygon` clip-path), angled branding tab | Angular chamfered viewfinder with orange/cyan neon border | 45-degree diamond glyphs with directional edge lines |
| **`tactile` / `dieter_rams`** | 2px solid matte black/beige border, recessed debossed matte canvas, clean functional typography | 1.5px solid Signal Orange (`#EB8008`) viewfinder with zero blur | Minimalist matte circles, Dieter Rams color palette (Orange, Olive, Red, Charcoal) |
| **`cyberpunk`** | Glitch border accents, high-contrast yellow/cyan dual strokes, angled clip header | Electric yellow glowing box with corner bracket notches | High-intensity neon squares with pulsating alert nodes |

### Morphological Minimap Frame Component Hierarchy
```
<MinimapContainer className="morph-minimap-shell" data-geometry={activeGeometry}>
  {/* Thematic Surface Layer */}
  {geometry === 'cad' && <CadCrosshairs size={12} />}
  {geometry === 'chamfered' && <ChamferCardBackground />}
  {geometry === 'crt' && <div className="crt-scanlines pointer-events-none" />}
  
  {/* 2D Canvas Radar Layer */}
  <canvas ref={canvasRef} className="minimap-radar-canvas" />

  {/* Interactive SVG/HTML Viewfinder */}
  <div ref={viewfinderRef} className="minimap-viewfinder">
    {geometry === 'cad' && <div className="viewfinder-crosshair-center" />}
    <div className="viewfinder-handle top-left" />
    <div className="viewfinder-handle bottom-right" />
  </div>

  {/* Telemetry Status Strip */}
  <div className="minimap-telemetry-status font-mono text-[9px]">
    <span>NODES: {nodeCount}</span>
    <span>ZOOM: {(zoom * 100).toFixed(0)}%</span>
  </div>
</MinimapContainer>
```

---

## Dense Graph Performance Optimization: Canvas 2D Radar Pipeline

For graphs with 100+ nodes (e.g. large macro multi-phase graphs with complex plan DAGs), rendering mini DOM or SVG elements inside the minimap causes unacceptable CPU/GPU overhead. 

The engine uses an offscreen or single lightweight `<canvas>` 2D context to rasterize the entire graph overview in $< 2\text{ ms}$:

### Radar Node Status Glyphs
Each node is rendered as a lightweight status dot/glyph based on its execution state:
- **`completed`**: Solid Emerald Green (`#10b981`), radius 3px.
- **`in-progress` / `running`**: Pulsing Accent Primary / Cyan (`var(--accent-primary)`), radius 4px with outer glow.
- **`blocked`**: High-alert Crimson Red (`#f43f5e`), triangle or square alert glyph.
- **`pending`**: Muted border subtle (`var(--border-subtle)`), radius 2.5px.

### Edge Downscaling
- Only primary dependency edges are rendered; transitive or secondary edges are omitted at macro scale to avoid visual soup.
- Rendered using single-path batching:
  ```typescript
  ctx.beginPath();
  for (const edge of primaryEdges) {
    ctx.moveTo(edge.sourceX, edge.sourceY);
    ctx.lineTo(edge.targetX, edge.targetY);
  }
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 0.75;
  ctx.stroke();
  ```
- Canvas redraws are triggered **only** when graph topology changes (new nodes/edges, node drag release, status updates), not during viewport panning! Viewport panning merely shifts the lightweight HTML/SVG viewfinder on top of the static raster canvas.

---

## Engine Abstraction: Supporting Both React Flow and AntV G6

To prevent code duplication, the minimap component operates via a generic `IViewportDriver` interface:

```typescript
export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
  width: number;
  height: number;
}

export interface GraphBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface IViewportDriver {
  getViewport(): ViewportState;
  getGraphBounds(): GraphBounds;
  getNodesSummary(): Array<{ id: string; x: number; y: number; status: string; label?: string }>;
  getEdgesSummary(): Array<{ source: { x: number; y: number }; target: { x: number; y: number } }>;
  setViewportImmediate(x: number, y: number, zoom: number): void;
  onViewportChange(callback: (viewport: ViewportState) => void): () => void;
  onGraphUpdate(callback: () => void): () => void;
}
```

### 1. `ReactFlowViewportDriver` (`packages/web/src/components/graph/viewport/ReactFlowViewportDriver.ts`)
- Wraps `useReactFlow()` (`setViewport`, `getViewport`, `getNodes`, `getEdges`).
- Extracts world bounding box from `getNodes()`.
- Replaces default `@xyflow/react` `<MiniMap>` in `GraphCanvas.tsx`.

### 2. `G6ViewportDriver` (`packages/web/src/components/graph/macro/G6ViewportDriver.ts`)
- Wraps AntV G6 v5 instance (`graph.getView()`, `graph.zoomTo()`, `graph.translateTo()`).
- Extracts node positions from G6 graph data model.
- Disables default G6 plugin minimap in `MacroGraphCanvas.tsx` in favor of the unified morphological `<GraphMinimap>`.

---

## Recommended Project Structure & Changes

```
packages/web/src/
├── components/
│   ├── graph/
│   │   ├── viewport/                                # [NEW] Unified Viewport & Minimap Subsystem
│   │   │   ├── types.ts                             # IViewportDriver, ViewportState, MinimapProps
│   │   │   ├── coordinate-transforms.ts             # World-to-minimap and inverse projection matrix math
│   │   │   ├── GraphMinimap.tsx                     # Main interactive minimap component
│   │   │   ├── MinimapViewfinder.tsx                # Draggable viewfinder box with pointer capture & RAF
│   │   │   ├── MinimapRadarCanvas.tsx               # 2D Canvas node/edge fast rasterizer
│   │   │   ├── MinimapMorphShell.tsx                # Morphological frame wrapper (CAD, CRT, Chamfer, Rams)
│   │   │   ├── ReactFlowViewportDriver.ts           # Driver implementation for @xyflow/react
│   │   │   └── useMinimapGestures.ts                # Click-to-pan, drag-viewfinder, wheel-to-zoom hooks
│   │   ├── macro/
│   │   │   ├── MacroGraphCanvas.tsx                 # [MODIFIED] Integrate UnifiedMinimap & G6 driver
│   │   │   └── G6ViewportDriver.ts                  # [NEW] Driver implementation for AntV G6
│   │   ├── GraphCanvas.tsx                          # [MODIFIED] Replace default MiniMap with UnifiedMinimap
│   │   └── GraphToolbar.tsx                         # [MODIFIED] Add minimap toggle button & zoom telemetry
```

---

## Suggested Build Order & Dependencies

1. **Phase 1: Core Mathematical Foundation & Transformation Pipeline**
   - Implement `coordinate-transforms.ts` with pure unit-tested projection algorithms:
     - `computeGraphBounds(nodes, padding)`
     - `worldToMinimap(x, y, bounds, minimapSize)`
     - `minimapToWorld(mx, my, bounds, minimapSize)`
     - `calculateViewfinderRect(viewport, bounds, minimapSize)`
   - Verify non-zero division safety, edge cases (empty graphs, single node, infinite zoom).

2. **Phase 2: Unified Viewport Driver Interface & React Flow Driver**
   - Define `IViewportDriver` contract.
   - Implement `ReactFlowViewportDriver`.
   - Wire driver into `GraphCanvas.tsx` alongside an unbuffered RAF sync loop.

3. **Phase 3: High-Performance Canvas 2D Radar Node Engine**
   - Implement `MinimapRadarCanvas.tsx`.
   - Support radar node status glyphs (`completed`, `in-progress`, `blocked`, `pending`) with batch rendering.
   - Add offscreen canvas caching so canvas only rerenders on node change, not during panning.

4. **Phase 4: Interactive Viewfinder & Gesture Engine**
   - Implement `MinimapViewfinder.tsx` with smooth pointer-capture dragging and click-to-pan navigation.
   - Implement wheel-to-zoom over minimap.
   - Guarantee 60 FPS synchronization without React component re-rendering.

5. **Phase 5: Morphological Theme Harmonization**
   - Implement `MinimapMorphShell.tsx` harmonizing with root `data-geometry` tokens:
     - CAD crosshairs & corner ticks.
     - CRT scanline grid & phosphor luminescence.
     - Wipeout 45-degree chamfers & high-tech telemetry readouts.
     - Dieter Rams clean minimal borders and tactile orange accents.

6. **Phase 6: AntV G6 Integration & Macro Graph Verification**
   - Implement `G6ViewportDriver.ts`.
   - Remove legacy G6 minimap plugin from `MacroGraphCanvas.tsx` and attach `GraphMinimap`.
   - Verify performance on 100+ node macro dependency graphs.
