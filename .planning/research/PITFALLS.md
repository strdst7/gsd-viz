# Pitfalls Research: Dynamic Canvas Viewport & Graph Minimap Engine

**Domain:** Canvas Viewport Navigation, Minimap Synchronizers, Bidirectional Drag Panning, & Dense Graph Downscaling  
**Researched:** 2026-11-25  
**Confidence:** HIGH (Verified against `@xyflow/react` v12 viewport state internals, `@antv/g6` v5.1 architecture, HTML5 Canvas 2D rasterization specs, PointerEvent capture protocols, and CSS clip-path composition benchmarks)

---

## Executive Summary

Milestone v1.6 for `gsd-viz` introduces an interactive canvas viewport and graph minimap engine across two distinct graph architectures:
1. **2D Plan DAG** powered by `@xyflow/react` (DOM / SVG-based node tree with React 19 fiber lifecycle).
2. **Macro DAG** powered by `@antv/g6` v5 (Canvas 2D / WebGL scene graph renderer).

The milestone targets:
- An interactive downscaled minimap component with a viewport viewfinder box and click-to-pan / drag-to-pan navigation.
- 60 FPS bidirectional coordinate synchronization between the main graph viewport and the minimap viewfinder box.
- Dynamic visual styling harmonized with active theme geometry profiles (`cad`, `crt`, `wipeout`, `dieter_rams`, `obsidian`).
- Dense graph rendering optimization via Canvas 2D / simplified downscaled node geometry for 100+ nodes.
- Macro situational awareness via mini radar node status glyphs/dots (`completed`, `in-progress`/`running`, `blocked`, `pending`).

Building a custom minimap engine with synchronized viewports introduces severe technical pitfalls. Common failure modes include **bidirectional event feedback loops** (ping-pong jitter), **coordinate projection skew** between screen pixels, minimap container dimensions, graph zoom bounds, and world space; **layout re-render thrashing** when pushing 60 FPS transform events through React component state; **PointerEvent capture loss** during rapid mouse drag sweeps outside the minimap container; **DPI blurriness** on high-resolution displays; and **CSS clip-path / backdrop-filter compositing crashes** when rendering theme-aware viewfinder overlays.

This document catalogs these critical pitfalls, integration traps, performance bottlenecks, UX hazards, and recovery strategies, mapping each to specific planned phases.

---

## Critical Pitfalls

### Pitfall 1: Bidirectional Ping-Pong Event Recursion Loop (Minimap ↔ Main Canvas)

**What goes wrong:**  
Dragging the minimap viewfinder updates the main canvas viewport. The main canvas viewport change fires an `onMove` / `viewportchange` event. The event handler updates the minimap viewfinder position. The minimap viewfinder detects a position change and triggers a viewport adjustment back on the main canvas. This results in an infinite ping-pong event loop, causing severe visual shudder/oscillation, browser frame drops (<5 FPS), and eventual call-stack exhaustion or lockup.

**Why it happens:**  
Both the main canvas and the minimap act as dual controllers for the single underlying camera transform `(x, y, zoom)`. Without a strict single-source-of-truth ownership flag or event initiator tag, listeners cannot distinguish between an internal user drag and an echo from an external programmatic sync.

**How to avoid:**  
Implement an active transaction lock (`interactionSourceRef: 'minimap' | 'canvas' | null`):
1. When pointer down occurs on the minimap viewfinder: set `interactionSourceRef.current = 'minimap'`.
2. When the main canvas emits `onMove` or `viewportchange`: ignore or bypass outgoing updates to the minimap if `interactionSourceRef.current === 'minimap'`.
3. Clear `interactionSourceRef.current = null` on global `pointerup` / `pointercancel`.
4. Decouple viewfinder visual tracking: During an active minimap drag, update the viewfinder DOM element directly using CSS `transform` (bypassing React state), updating the graph camera via RAF (`requestAnimationFrame`), and let canvas listener updates only sync when the minimap is *not* actively being dragged.

**Warning signs:**  
- Viewfinder box jitters or shakes violently when dragged.
- React DevTools or Chrome DevTools profiler shows continuous cycles of `setViewport` and `onMove` firing 120+ times per second while the mouse is stationary.
- Canvas camera drifts or snaps back to previous coordinates when released.

**Phase to address:**  
Phase 1: Viewport Math & Bidirectional Sync Coordinator.

---

### Pitfall 2: Coordinate Space Skew & Non-Linear Aspect Ratio Distortion

**What goes wrong:**  
Clicking on a specific node in the minimap centers the main canvas on the wrong coordinate or off-canvas void. The viewfinder box aspect ratio does not match the actual screen viewport aspect ratio, causing the edges of the visible canvas to be clipped or misleadingly represented. As the user zooms in or out, the viewfinder box either explodes off the minimap borders or shrinks into a zero-pixel dot.

**Why it happens:**  
Minimaps operate across four distinct coordinate coordinate frames:
1. **Screen Pointer Space:** `(clientX, clientY)` relative to the minimap container DOM element.
2. **Minimap Container Space:** Normalized `[0, 1]` or pixel `[0, minimapWidth]` bounded box.
3. **Graph World Bounding Box:** Total bounding rect of all graph nodes `(minX, minY, maxX, maxY)` plus padding.
4. **Main Viewport Window:** `(viewportWidth, viewportHeight)` transformed by the current camera matrix `(tx, ty, zoom)`.

Developers frequently forget that the graph bounding box changes dynamically as nodes are added, expanded, or dragged. Hardcoding fixed scale factors or assuming the graph world starts at `(0, 0)` causes massive offset drift whenever nodes exist in negative coordinate space. Furthermore, failing to clamp the viewfinder dimensions to the minimap boundaries causes rendering overflows.

**How to avoid:**  
Formulate a strict matrix projector:
$$\text{worldX} = \text{graphBounds.x} + \left( \frac{\text{minimapX}}{\text{minimapWidth}} \times \text{graphBounds.width} \right)$$
$$\text{viewfinderWidth} = \left( \frac{\text{canvasWidth}}{\text{zoom}} \div \text{graphBounds.width} \right) \times \text{minimapWidth}$$
Always compute dynamic graph bounds `getNodesBounds(nodes)` with a consistent world margin (e.g., 50px buffer). Ensure aspect ratio preservation (`object-fit: contain` logic) so the minimap does not stretch along X or Y when the canvas container is wide or narrow.

**Warning signs:**  
- Nodes in the bottom-right corner of the minimap cannot be centered on the main canvas.
- Negative node positions (common in Dagre left/top layouts) are cut off or drawn outside the minimap frame.
- Dragging the viewfinder to the edge causes the main viewport to overshoot into infinite whitespace.

**Phase to address:**  
Phase 1: Viewport Math & Bidirectional Sync Coordinator.

---

### Pitfall 3: React Re-Render Thrashing on 60 FPS Viewport Sync

**What goes wrong:**  
Storing `(viewportX, viewportY, zoom)` directly in standard React component state (`useState`) inside the minimap or canvas parent causes the entire minimap tree, node list, status glyphs, and toolbar to re-render on every mouse movement event. Frame rates plummet from 60 FPS to under 15 FPS, causing mouse lag, stuttering canvas animations, and dropped pointer frames.

**Why it happens:**  
Mouse dragging fires events at the display refresh rate (60Hz, 120Hz, or 144Hz). Triggering React component re-renders on every tick invokes React reconciliation, hooks re-evaluation, and virtual DOM diffing for 100+ nodes and edges on every sub-pixel coordinate update.

**How to avoid:**  
1. **Direct DOM Manipulation for the Viewfinder Box:**  
   Reference the viewfinder element via `useRef<HTMLDivElement>(null)` and mutate `element.style.transform = `translate3d(${vx}px, ${vy}px, 0) scale(${vw}, ${vh})`` directly inside the pointer event handler, wrapped in `requestAnimationFrame`.
2. **Isolated Viewport Subscriptions:**  
   In `@xyflow/react`, use unbundled Zustand selectors:
   ```ts
   const transform = useStore(useCallback((s) => s.transform, []));
   ```
   Or better yet, listen to transient events via `useReactFlow().setViewport` without syncing local state on every intermediate tick.
3. **Canvas 2D Mini-Radar Rendering:**  
   Render the radar dots and background topology to an HTML `<canvas>` element rather than rendering 100+ individual SVG/DOM `<rect>` or `<div>` elements inside the minimap. Redraw only the canvas when graph node positions change or status updates arrive—do NOT redraw the radar canvas during viewport panning!

**Warning signs:**  
- React DevTools "Highlight updates when components render" flashes the entire minimap component solid green/yellow during drag.
- Noticeable delay between pointer movement and the canvas moving.
- High "Scripting" time in Chrome DevTools Performance recording (>12ms per frame).

**Phase to address:**  
Phase 2: High-Performance Canvas 2D Radar Engine.

---

### Pitfall 4: PointerEvent Capture Loss & Mouse Drag Hijacking

**What goes wrong:**  
When dragging the minimap viewfinder rapidly, the mouse cursor moves faster than the viewfinder element can follow, exiting the minimap container boundaries. The moment the cursor leaves the element or hovers over an iframe / canvas, `pointermove` and `pointerup` events are lost. The viewfinder remains stuck in a "dragging" state, continuously panning the canvas even after the user has released the mouse button.

**Why it happens:**  
Standard `onMouseMove` / `onMouseUp` listeners attached to a component's container DOM node only fire while the pointer is physically within that element's bounding box. Fast sweeps cause the cursor to leave the container between frame updates.

**How to avoid:**  
1. Utilize the HTML5 Pointer Capture API:
   ```ts
   const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
     e.currentTarget.setPointerCapture(e.pointerId);
     // ...
   };
   const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
     e.currentTarget.releasePointerCapture(e.pointerId);
     // ...
   };
   ```
2. Alternatively, bind `pointermove` and `pointerup` to `window` rather than the minimap container, ensuring cleanup on unmount:
   ```ts
   window.addEventListener('pointermove', onMove, { passive: true });
   window.addEventListener('pointerup', onUp, { once: true });
   ```
3. Set CSS `user-select: none` on the minimap and root body during drag to prevent accidental text selection or drag-and-drop ghost images.

**Warning signs:**  
- Viewfinder stays attached to the cursor after releasing the mouse outside the minimap.
- Double-clicking or selecting text unexpectedly when clicking to pan.
- Cursor changes to text selection `I-beam` or drag-not-allowed circle.

**Phase to address:**  
Phase 1: Viewport Math & Bidirectional Sync Coordinator.

---

### Pitfall 5: Dual-Engine Architectural Divergence (`@xyflow/react` vs `@antv/g6` v5)

**What goes wrong:**  
Attempting to create a single "one-size-fits-all" minimap component results in broken behavior, broken coordinate sync, or type errors because React Flow and AntV G6 v5 have fundamentally incompatible internal coordinate conventions, camera representations, and plugin architectures:
- `@xyflow/react` uses standard 2D translation coordinates where `x` and `y` represent the canvas origin translation, and zoom is a scalar multiplier applied to CSS `transform: translate(x, y) scale(zoom)`.
- `@antv/g6` v5 uses a WebGL/Canvas2D viewport transformation matrix where `translateBy` / `zoomBy` operate on canvas camera centers or focal points, and G6 manages its own built-in `minimap` plugin with internal canvas downscaling.

**Why it happens:**  
Treating `@xyflow/react` (Plan DAG) and `@antv/g6` (Macro DAG) as identical graph abstractions. If you attempt to feed G6 raw React Flow transform vectors or bypass G6's internal canvas context, the G6 viewport will jump erratically, desync from its WebGL canvas buffer, or crash its auto-fit routines.

**How to avoid:**  
Implement a **Viewport Adapter Interface**:
```ts
export interface GraphViewportBridge {
  getViewport(): { x: number; y: number; zoom: number };
  setViewport(x: number, y: number, zoom?: number): void;
  getBounds(): { minX: number; minY: number; maxX: number; maxY: number };
  onViewportChange(callback: (vp: ViewportTransform) => void): () => void;
}
```
Create two explicit implementations:
- `ReactFlowViewportBridge`: Binds to `useReactFlow()` and `useStore()`.
- `G6ViewportBridge`: Binds to `graph.getViewport()`, `graph.translateTo()`, and G6's `viewportchange` lifecycle events.
Do not inject React DOM minimap overlays into G6's WebGL canvas context without going through the bridge.

**Warning signs:**  
- Panning in the Plan view works smoothly, but panning in the Macro view causes the graph to jump to `(0, 0)` or invert axes.
- G6 node click events stop registering because an overlay DOM minimap is intercepting G6 canvas pointer events.
- G6 throws `TypeError: Cannot read properties of undefined (reading 'getCanvasCenter')`.

**Phase to address:**  
Phase 3: Poly-Engine Viewport Bridge & Adapter Layer.

---

### Pitfall 6: Canvas 2D Blurriness & Distortion on High-DPI (Retina) Displays

**What goes wrong:**  
Mini radar node glyphs, dependency lines, and status dots appear fuzzy, pixelated, or antialiased into muddy blobs on MacBook Retina screens or 4K monitors (device pixel ratio 2x or 3x). Conversely, setting canvas dimensions incorrectly causes radar glyphs to render at 2x offset, misaligning them with the viewfinder box.

**Why it happens:**  
HTML `<canvas>` elements have two distinct dimension sets:
1. Drawing buffer size: `canvas.width` and `canvas.height` (internal bitmap pixels).
2. Layout display size: `canvas.style.width` and `canvas.style.height` (CSS logical pixels).
If `canvas.width` is not scaled by `window.devicePixelRatio`, the browser upscales the bitmap via bilinear filtering, degrading crisp 2px status glyphs into blurry smudges. If scaled without `ctx.scale(dpr, dpr)`, all drawing operations become 2x-3x smaller and displaced.

**How to avoid:**  
Implement high-DPI canvas initialization standard:
```ts
const dpr = window.devicePixelRatio || 1;
canvas.width = Math.floor(cssWidth * dpr);
canvas.height = Math.floor(cssHeight * dpr);
canvas.style.width = `${cssWidth}px`;
canvas.style.height = `${cssHeight}px`;

const ctx = canvas.getContext('2d');
if (ctx) {
  ctx.scale(dpr, dpr);
}
```
Always use logical CSS dimensions for coordinate projection math, leaving physical device pixels solely to the canvas rasterizer.

**Warning signs:**  
- Status dots look sharp on standard 1080p monitors but blurry on modern laptops or high-res external displays.
- Viewfinder box (DOM element) is sharp, but the underlying mini radar dots are muddy.

**Phase to address:**  
Phase 2: High-Performance Canvas 2D Radar Engine.

---

### Pitfall 7: Theme Morphology Breakage & CSS `clip-path` Viewfinder Clipping Bugs

**What goes wrong:**  
In v1.5, `gsd-viz` introduced authentic thematic morphologies (`wipeout` chamfers, `cad` crosshairs, `dieter_rams` tactile bezels, `crt` scanlines). When applying chamfered cut corners or CAD styling to the minimap viewfinder box or container:
1. `clip-path: polygon(...)` chops off the viewfinder border or viewfinder drag handles.
2. Viewfinder backdrop blur (`backdrop-filter`) creates visual artifacts, ghost squares, or hardware composite stalls on Chromium when overlapping an active WebGL/Canvas2D canvas.
3. High-contrast theme colors (e.g., CRT green or Wipeout orange) render illegible over dark or light canvas backgrounds.

**Why it happens:**  
CSS `clip-path` operates at the compositing level and clips all children, including borders, outer focus rings, and resize handles. Furthermore, `backdrop-filter` triggers expensive read-back operations from the GPU compositor on every frame, which catastrophically degrades 60 FPS viewport dragging performance when placed directly above an actively rendering canvas.

**How to avoid:**  
1. **Never use `backdrop-filter: blur(...)` on the dragging viewfinder.**  
   Use hardware-accelerated semi-transparent fills with `will-change: transform`:
   `background: color-mix(in srgb, var(--accent-primary) 15%, transparent)`.
2. **Morphological Container vs Viewfinder Separation:**  
   Apply theme morphologies (`data-geometry="chamfer"`, `data-geometry="cad"`) to the *outer minimap shell* (using `ChamferCard` or `HudFrame` primitives from `@gsd-viz/web/src/components/ui/morph`), but keep the interactive inner viewfinder box clean and crisp (using SVG crosshairs or pseudo-element borders) to prevent corner clip bugs.
3. **Use CSS Variables for Radar Glyphs:**  
   Extract radar colors directly from CSS custom properties (`getComputedStyle` or dedicated palette map) so radar dots immediately match theme tokens (`--status-completed`, `--status-blocked`, `--accent-primary`).

**Warning signs:**  
- Viewfinder corners appear sliced or missing border lines.
- Dragging the viewfinder drops frames specifically on themed screens with scanlines or CRT bloom.
- Minimap looks out of place or clashes visually when switching from `standard` to `wipeout` or `cad` theme.

**Phase to address:**  
Phase 4: Thematic & Morphological Styling Harmonization.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Relying on `@xyflow/react` default `<MiniMap />` without custom bridge | Zero implementation effort for 2D flow | Cannot synchronize with AntV G6 Macro DAG; cannot render custom CAD/Wipeout theme morphologies; cannot render high-density mini radar glyphs | Never — v1.6 requires unified spatial experience across both Plan and Macro graphs. |
| Re-rendering minimap nodes as React DOM elements (`<div>` per node) | Easy to reuse existing `PlanCardNode` styles | Catastrophic performance drop for 100+ nodes. DOM overhead, style recalculations, and layout thrashing destroy 60 FPS drag goal | Only if graph count is strictly bounded to <15 nodes (unacceptable for GSD macro projects with 50-200 plans). |
| Storing drag coordinates in React state (`useState`) | Idiomatic React state management | Unnecessary reconciliation cycles; laggy viewfinder response during fast cursor sweeps | Never for mouse move events; acceptable only for drag start/end states (`isDragging: boolean`). |
| Polling viewport coordinates via `setInterval` | Avoids setting up bidirectional event listeners | Constant CPU burn even when idle; perceptible frame jitter and phase delay | Never. |
| Hardcoding canvas width/height to fixed 200x150px without container resize observer | Quick layout styling | Minimap breaks when sidebar expands, drawers open, or window resizes; aspect ratios distort | Only in throwaway prototypes; unacceptable in production. |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| `@xyflow/react` v12 | Calling `setViewport` inside an `onMove` listener callback | Triggers infinite feedback recursion loop. Always check `event.source` or maintain an active interaction ref before propagating updates. |
| `@antv/g6` v5 | Re-instantiating the G6 `Graph` instance on container resize or layout switch | G6 canvas recreation causes WebGL context leaks, memory bloat, and flicker. Use `graph.setSize(w, h)` and `graph.setLayout(...)` with `graph.render()` dynamically. |
| HTML5 `ResizeObserver` | Modifying canvas width/height inside `ResizeObserver` without checking if dimensions actually changed | Can trigger "ResizeObserver loop limit exceeded" browser errors and layout thrashing. Guard updates with dimension comparison thresholds (`Math.abs(w - prevW) > 1`). |
| Lucide React Icons in Minimap | Rendering SVG icons inside each minimap radar dot | Canvas 2D rasterizer cannot easily render React SVG components without async `Image` conversion. Use vector math (`ctx.arc`, `ctx.strokeRect`, `ctx.fillText`) directly in Canvas 2D. |
| SSE Real-Time Updates | Triggering full minimap redraws whenever any minor plan attribute updates | Diff plan statuses before redrawing radar canvas. Only update radar glyph colors when plan `status` (`completed`, `in-progress`, `blocked`, `pending`) actually changes. |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Canvas 2D Full Clearing on Every Drag Tick | Viewfinder movement causes mini-radar dots to flicker or disappear | Separate the minimap into **two layers**: a static/semi-static background `<canvas>` for radar dots and graph topology, and an overlaid GPU-accelerated HTML/SVG `<div>` for the interactive viewfinder box. Never redraw the canvas on camera pan! | 50+ nodes during viewport panning. |
| Synchronous Path/Edge Rasterization in Radar | Minimap redraw freezes main thread when calculating Bezier curves for 200+ edges | Draw simplified straight line edges (`ctx.lineTo`) or omit edges entirely in the minimap at macro zoom levels. For radar awareness, node status dots matter 10x more than edge splines. | 100+ nodes with 250+ inter-plan dependencies. |
| Memory Leak from Missing Event Listener Cleanup | Browser tab slows down, memory increases monotonically after navigating between Phase and Macro views | Clean up all `pointermove`, `pointerup`, and `ResizeObserver` instances in `useEffect` cleanup return functions. | After 5–10 view switches in a session. |
| Heavy `drop-shadow` / `box-shadow` on Viewfinder | High GPU rasterization time during viewfinder drag | Use solid 1px/2px borders with subtle CSS opacity rather than multi-layered blurred drop shadows. | Noticeable on 4K displays and laptops on battery power. |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Viewfinder Jumping to Cursor Center on Drag Start | Clicking the viewfinder suddenly jerks the main canvas because the viewfinder snaps its center to the cursor | Compute the click offset relative to the viewfinder's top-left corner on `pointerdown`, and preserve that offset during the drag. |
| Click-to-Pan vs Drag-to-Pan Ambiguity | Users click outside the viewfinder expecting the camera to center on that spot, but nothing happens | Differentiate interactions: clicking on the minimap background smoothly animates/pans the camera to center on that point; clicking and dragging inside the viewfinder box performs instantaneous 1:1 camera dragging. |
| No Visual Indication of Off-Screen Blocked Nodes | A critical blocked plan exists far outside the current view, but the user does not notice it | Use bright radar status dots (`#f43f5e` for blocked) on the minimap so the user instantly spots problem areas in dense graphs even when zoomed into a single sub-task. |
| Viewfinder Invisibility on Matching Theme Colors | In dark themes or high-contrast modes, the viewfinder blend color makes it blend into the canvas background | Enforce high-contrast perimeter borders (e.g., bright accent color or contrasting dual-tone border) with semi-transparent tinted viewfinder fill. |
| Minimap Obscuring Main Canvas Content | Fixed-position minimap in the bottom-right covers active plan nodes or control buttons | Provide an instant toggle button (`M` hotkey or toolbar toggle) and support collapsible / minimize states. |

---

## "Looks Done But Isn't" Checklist

- [ ] **Coordinate Precision:** Center a node in the main canvas. Check if the node is centered in the minimap viewfinder. Now pan to extreme corners—verify the viewfinder does not drift or clip prematurely.
- [ ] **Zoom Invariance:** Zoom in to maximum zoom (180%). The viewfinder box should shrink proportionally. Zoom out to minimum zoom (20%). The viewfinder box should expand to cover the minimap without overflowing its bounding shell.
- [ ] **Rapid Drag Bounds:** Grab the viewfinder and sweep the mouse completely out of the browser window and release. Return the cursor—verify dragging has stopped cleanly and pointer capture was released.
- [ ] **Aspect Ratio Distortion:** Resize the browser window from ultra-wide to narrow portrait. Verify graph nodes on the minimap do not stretch into ovals or distort disproportionately.
- [ ] **Theme Switching:** Switch across all active theme profiles (`wipeout_dark`, `dieter_rams`, `cad_blueprint`, `crt_terminal`, `obsidian`). Verify the minimap frame, crosshairs/chamfers, viewfinder styling, and radar dot colors immediately update without canvas refresh artifacts.
- [ ] **High-DPI Clarity:** Inspect mini radar dots on a 2x/3x Retina display. Verify edges and text/dots are crisp and not blurry or double-offset.
- [ ] **Dual Engine Parity:** Open a Phase DAG (React Flow) and test minimap navigation. Switch to Macro DAG (AntV G6) and test minimap navigation. Verify controls and behavior feel identical.

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Infinite Event Loop between Canvas & Minimap | MEDIUM | Introduce an `interactionSourceRef` lock immediately. Decouple camera updates so the active controller pushes changes unidirectionally until `pointerup`. |
| Frame Drops / Lagging Viewfinder (<30 FPS) | HIGH | Audit the render path: move the viewfinder element out of React component state into direct DOM CSS transform updates (`translate3d`). Move radar node rendering from React DOM to Canvas 2D. |
| AntV G6 Coordinate Desync | MEDIUM | Revert custom G6 viewport manipulation to G6 v5's native `graph.translateBy` / `graph.zoomTo` APIs using normalized delta ratios rather than absolute screen pixel offsets. |
| Pointer Capture Hangs / Stuck Dragging | LOW | Add global window `pointerup` and `pointercancel` listeners with defensive state resets (`isDragging = false`). |
| Viewfinder Distortion on Resize | LOW | Wrap graph bounding box calculations in a debounced `ResizeObserver` callback that recalculates container ratios and updates canvas layout dimensions. |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Bidirectional Ping-Pong Event Loop | Phase 1: Viewport Math & Core Minimap Synchronizer | Automated test simulating rapid bidirectional position updates; verify zero recursive feedback calls. |
| Coordinate Space Skew & Aspect Distortion | Phase 1: Viewport Math & Core Minimap Synchronizer | Unit tests verifying `screenToWorld` and `worldToMinimap` projection math across negative bounds and extreme aspect ratios. |
| Pointer Capture Loss & Mouse Drag Hijack | Phase 1: Viewport Math & Core Minimap Synchronizer | Manual sweep test: drag viewfinder aggressively outside window boundaries and release. |
| 60 FPS Viewport Thrashing & Re-render Lag | Phase 2: Canvas 2D Radar & Downscaling Engine | Chrome DevTools Performance recording showing sustained 60 FPS during viewfinder dragging with 100+ nodes. |
| High-DPI Canvas Blurriness | Phase 2: Canvas 2D Radar & Downscaling Engine | Visual audit on Retina display verifying crisp pixel rendering of mini radar status glyphs. |
| Dual-Engine Architectural Divergence (`@xyflow/react` vs `@antv/g6`) | Phase 3: Poly-Engine Viewport Bridge | Verification suite testing minimap panning in both Plan Graph and Macro Graph views with identical UI contract. |
| Theme Morphology & Clip-Path Viewfinder Breakage | Phase 4: Thematic & Morphological Styling | Visual verification across CAD crosshairs, CRT tint, Wipeout chamfers, and Dieter Rams tactile borders. |

---

## Sources

- `@xyflow/react` (React Flow v12) Official Documentation: Viewport State, Transforms, and Custom MiniMap Guides.
- `@antv/g6` v5.1 Architecture & Plugin Specification: Minimap Plugin, Coordinate Systems, and Event System (`viewportchange`, `zoomBy`, `translateBy`).
- W3C CSS Masking Level 1 & Compositing Level 1 Specifications (`clip-path`, `backdrop-filter`, stacking contexts).
- Chromium Compositor & WebGL Interop Bug Trackers (readback stalls during backdrop filter on top of canvas).
- HTML5 Canvas 2D Device Pixel Ratio Scaling Standards (MDN Web Docs).
- `gsd-viz` v1.4 & v1.5 Codebase: `packages/web/src/components/graph/GraphCanvas.tsx`, `packages/web/src/components/graph/macro/MacroGraphCanvas.tsx`, and `packages/web/src/components/ui/morph`.

---
*Pitfalls research for: Dynamic Canvas Viewport & Graph Minimap Engine (`gsd-viz` v1.6)*  
*Researched: 2026-11-25*
