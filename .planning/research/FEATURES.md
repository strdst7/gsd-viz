# Feature Research: Dynamic Canvas Viewport & Graph Minimap Engine

**Domain:** Data Visualization / Graph Engineering / Spatial Canvas Viewport Navigation
**Researched:** 2026-11-25
**Confidence:** HIGH

---

## Executive Overview

In modern node-graph engineering applications (Figma, Miro, Unreal Engine Blueprints, React Flow, AntV G6, Cytoscape, Blender Shader Editor), a **minimap and interactive viewport navigation engine** serves as the macro-cognitive spatial anchor. When working with complex Directed Acyclic Graphs (DAGs) exceeding 50 to 100+ nodes—such as multi-phase plan DAGs and macro project graphs in `gsd-viz`—engineers experience visual disorientation ("canvas drift") without constant global positional feedback.

The purpose of this milestone is to deliver a hardware-accelerated, bidirectional dynamic minimap navigation system spanning both the **2D Plan DAG** (`@xyflow/react`) and the **Macro DAG** (`@antv/g6`), visually harmonized with `gsd-viz`'s 17 distinct themes and morphology profiles (CAD crosshairs, CRT phosphor tint, Wipeout chamfers, Dieter Rams tactile borders).

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist in any competent graph or spatial workspace. Missing these makes the minimap feel like a static decorative widget or broken thumbnail.

| Feature | Why Expected | Complexity | Implementation Notes |
|---------|--------------|------------|----------------------|
| **Interactive Viewport Viewfinder ("Frustum Box")** | Users must see where the current main screen sits relative to the total graph extents; dragging the box moves the main canvas view. | MEDIUM | Geometric rectangle matching current canvas viewport ratio and zoom bounds. Coordinates mapped bidirectionally between graph world space and minimap local pixel space. |
| **Click-to-Pan (Instant Recenter)** | Clicking anywhere on the minimap immediately centers the main canvas viewport at the clicked coordinate point. | LOW | Calculate click offset relative to minimap canvas dimensions, transform to world coordinates, and invoke canvas viewport `setCenter()` or smoothly animate canvas translation. |
| **Bidirectional 60 FPS Viewport Dragging Sync** | Moving the main canvas (wheel pan, trackpad, spacebar drag) updates the minimap box in real time; dragging the minimap viewfinder smoothly pans the main canvas with zero perceivable stutter or lag. | MEDIUM | Decouple rendering using `requestAnimationFrame` or Canvas 2D transforms. Prevent feedback loops (flagging initiator of pan: `MINIMAP_DRAG` vs `CANVAS_PAN`). |
| **Aspect Ratio Preservation & Auto-Fit Bounds** | The minimap must encapsulate the bounding box of all nodes plus padding, scaling uniformly without distorting node arrangements or edge directions. | LOW | Compute dynamic graph bounding box `[minX, minY, maxX, maxY]` with safe padding margins (~10-15%); calculate uniform aspect ratio scale factor $k = \min(w_{mini} / w_{graph}, h_{mini} / h_{graph})$. |
| **Minimap Collapsibility & Docking State** | Users often need maximum screen real estate on smaller displays; a toggle button to collapse/dock/expand the minimap is essential. | LOW | Minimal toggle pill or hotkey (`M`), remembering user preference in local component state. Standard placement: bottom-right or bottom-left corner with z-index above graph controls. |
| **Multi-Engine Compatibility (React Flow & AntV G6)** | `gsd-viz` has two primary graph canvases: 2D Plan DAG (`@xyflow/react`) and Macro DAG (`@antv/g6`). Navigation paradigm must feel seamless across both. | HIGH | Build a unified or adaptable Viewport Controller interface that hooks into React Flow's `useReactFlow()` viewport hooks and G6's `graph.getViewportCenter()` / `graph.translate()` / `graph.zoom()`. |

---

### Differentiators (Competitive Advantage)

Features that set `gsd-viz` apart from generic out-of-the-box library minimaps, directly supporting its aesthetic craft ("telemetry station") and vibe-coding workflow context.

| Feature | Value Proposition | Complexity | Implementation Notes |
|---------|-------------------|------------|----------------------|
| **Thematic & Morphological Framing Harmonization** | Minimap framing dynamically adapts to active theme geometry profiles (`data-geometry`: CAD crosshairs, CRT phosphor glow & scanlines, Wipeout chamfered edges, Dieter Rams 1px solid border & matte surfaces, SCADA defense grid). | MEDIUM | Wrap minimap in polymorphic structural primitives (`CadCrosshairs`, `ChamferCard`, `HudFrame`) and inject theme CSS variables (`--theme-accent`, `--theme-bg`, `--theme-surface`). Canvas 2D drawing context adapts styling tokens. |
| **Mini Radar Node Status Glyphs / Telemetry Dots** | In macro project management, seeing node positions alone is insufficient. Rendering status-coded glyphs (completed: green/cyan, running: pulsing amber/orange, blocked: alert red, pending: muted grey) provides instant situational awareness of bottlenecks without zooming in. | MEDIUM | In Canvas 2D pass, render lightweight geometry/dots with status colors. For active/running phases, render subtle radar pulse rings or high-contrast markers. |
| **Simplified Geometric Node Downscaling (Dense Graph Optimization)** | 100+ nodes in SVG-based minimaps (default React Flow DOM minimap) cause severe DOM thrashing and layout thrashing during pan/zoom. Using pure Canvas 2D / OffscreenCanvas rendering keeps rendering under 1-2ms per frame. | HIGH | Canvas 2D batch rendering: skip text labels, drop complex card shadows; render primitive rounded rectangles, status dots, or micro wireframe bounding boxes. Cluster proximate nodes if count > 500. |
| **Contextual Edge Flow Sparks / Topology Ribbons (Simplified)** | Showing simplified routing corridors/edges between phases gives instant insight into the dependency spine (critical path) on the minimap. | MEDIUM | Render single-pixel high-contrast bezier or straight lines connecting node centers using simplified topological paths, tinted with theme border/accent colors. |
| **Interactive Viewport Zoom-Wheel on Minimap** | Hovering over the minimap and scrolling the mouse wheel zooms the main canvas in/out centered at that minimap cursor point. | MEDIUM | Capture wheel events over minimap container, translate minimap point to world coordinates, and adjust main canvas zoom level centered on that world coordinate. |
| **Audio-Tactile Feedback on Boundary Hitting & Snapping** | When the viewport hits graph boundary limits or centers on a specific phase node, trigger subtle telemetry clicks (via `gsd-viz`'s existing Web Audio engine). | LOW | Connect with existing audio dispatch (`playBlip`, `playClick`, `playTone`) throttled during navigation transitions. |

---

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem appealing in product brainstorming but introduce severe performance degradation, UX confusion, or maintenance liabilities.

| Anti-Feature | Why Requested | Why Problematic | Alternative |
|--------------|---------------|-----------------|-------------|
| **Rendering Full DOM Nodes / Rich Text Inside Minimap** | "We want to read the phase title and progress bar directly in the minimap." | Catastrophic DOM overhead. Rendering 100+ nested React DOM cards inside a tiny 200px box destroys frame rates (sub-20 FPS during zoom/pan). Text becomes illegible sub-pixel noise. | Downscale to micro geometry: color-coded status pills or rectangular dots. Display node title on minimap hover via a lightweight tooltip/crosshair HUD label. |
| **Interactive Node Selection / Dragging Nodes Within Minimap** | "Users should be able to reorganize the graph directly from the minimap." | High accidental misclick rate; tiny pixel-to-world conversion means a 2px hand slip shifts a node 150px in world space. Clashes with viewport pan/drag gestures. | Minimap is strictly for **viewport observation and navigation**. Node manipulation and editing remain solely on the primary canvas. |
| **Synchronous Two-Way Canvas State Reflection via React State** | Putting viewport `(x, y, zoom)` directly into top-level global React state (e.g. Zustand or React Context) updated on every pixel move. | Causes full component re-render cascades across the entire app tree at 60 FPS, causing severe stutter and input lag. | Direct imperative sync using refs and lightweight event listeners (or RAF throttled loops). Main canvas and minimap talk via event emitters / direct canvas transform updates. |
| **Minimap Inception (Showing Minimap Inside Minimap or Infinite Recursive Views)** | Architectural accidents when synchronizing viewports. | Visual clutter and recursive coordinate bugs. | Strict component isolation: the minimap canvas only projects graph world objects, never viewport overlays or HUD layers. |
| **Heavy SVG Path Rendering for All Dependency Edges** | Rendering 200+ detailed arrowheads, spline routes, and labels in the minimap. | Visual clutter becomes a solid black/colored smudge, obscuring the nodes and viewfinder. SVG path calculation during pan degrades CPU. | Skip edge arrowheads and complex spline calculations; draw single-stroke direct lines or render nodes-only when graph density exceeds a threshold. |

---

## Feature Dependencies

```
[Dense Graph Performance Engine (Canvas 2D Batching)]
       └──required_by──> [Interactive Downscaled Minimap Canvas]
                                 ├──requires──> [Coordinate Projection Matrix (World <-> Minimap)]
                                 └──requires──> [Bidirectional 60 FPS Viewport Sync]
                                                         │
[Theme & Morphology Profiles] ──harmonizes──> [Thematic Minimap Frame & Visual Styling]
                                                         │
[Status & Dependency Graph State] ──enhances──> [Mini Radar Status Glyphs & Critical Path Spine]
                                                         │
[Minimap Click & Drag Events] ──triggers──> [Web Audio Telemetry Feedback]
```

### Dependency Notes

- **Bidirectional 60 FPS Viewport Sync requires Coordinate Projection Matrix:** To pan and drag without jitter, there must be a mathematically sound transformation pipeline:
  $$\text{WorldCoord} \rightleftharpoons \text{CanvasCoord} \rightleftharpoons \text{MinimapCoord}$$
  accounting for canvas offset, zoom scale, graph bounding box, and minimap aspect ratio padding.
- **Interactive Downscaled Minimap Canvas requires Dense Graph Performance Engine:** A standard DOM/SVG approach fails when scaling to 100+ nodes. The minimap must use a dedicated `<canvas>` 2D context or lightweight WebGL layer with batched render calls.
- **Thematic Minimap Frame harmonizes with Theme & Morphology Profiles:** The minimap container must hook into `gsd-viz`'s root `data-geometry` and CSS custom properties (e.g. CRT scanlines, Wipeout chamfers, CAD crosshairs, Dieter Rams tactile borders).
- **Mini Radar Status Glyphs depend on Status & Dependency Graph State:** Relies on the existing task/phase state extracted from `@opengsd/gsd-core` artifacts (`completed`, `in-progress`, `blocked`, `pending`).

---

## MVP Definition

### Launch With (v1.6 Core Milestone)

Minimum set of capabilities required to deliver on the milestone goal:

- [ ] **Dual-Graph Viewport Synchronizer:** Adaptable coordinator integrating with `@xyflow/react` (Plan DAG) and `@antv/g6` (Macro DAG).
- [ ] **Hardware-Accelerated Canvas 2D Minimap Renderer:** High-performance canvas loop rendering graph boundaries, simplified nodes, and status colors under 2ms.
- [ ] **Interactive Viewfinder (Frustum Box):** Real-time rectangular viewport indicator with smooth drag-to-pan and click-to-recenter.
- [ ] **Bidirectional 60 FPS Synchronization:** Non-blocking event sync keeping minimap and main canvas in lockstep without React render thrashing.
- [ ] **Morphological & Thematic Shell Integration:** Styled wrapper respecting active themes (`cad`, `wipeout`, `crt`, `dieter_rams`, etc.) and geometry profiles.
- [ ] **Mini Radar Node Status Glyphs:** Color-coded status dots/rectangles (done, running, blocked, planned) on minimap nodes.
- [ ] **Minimap Controls:** Minimize/expand toggle button and subtle scale factor indicators.

### Add After Validation (v1.6.x / Fast Follows)

Enhancements to add once the core viewport engine is stable:

- [ ] **Interactive Minimap Wheel Zooming:** Scroll wheel zoom centered on minimap cursor location.
- [ ] **Telemetry Audio Integration:** Micro-clicks and spatial boundary hit audio cues using the Web Audio sound engine.
- [ ] **Critical Path Spine Highlighting:** Dimming background nodes while highlighting the selected phase's immediate ancestors/descendants in the minimap.
- [ ] **Minimap Position Anchoring:** User preference to dock minimap in any of the 4 screen corners (Top-Left, Top-Right, Bottom-Left, Bottom-Right).

### Future Consideration (v2+)

- [ ] **3D Cosmos Spatial Minimap:** 3D viewport orientation gizmo / frustum sphere for the 3D Cosmos view.
- [ ] **Multi-User Viewport Ghosting:** Visualizing remote collaborators' viewport boxes in collaborative mode.

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| **Interactive Viewport Viewfinder Box** | HIGH | MEDIUM | **P1** |
| **Bidirectional 60 FPS Sync (Canvas <-> Minimap)** | HIGH | MEDIUM | **P1** |
| **Canvas 2D Simplified Node Downscaling** | HIGH | MEDIUM | **P1** |
| **Click-to-Pan (Instant Navigation)** | HIGH | LOW | **P1** |
| **Mini Radar Node Status Glyphs** | HIGH | LOW | **P1** |
| **Morphological Styling (CAD, Wipeout, Rams, CRT)** | HIGH | MEDIUM | **P1** |
| **Minimap Collapse/Expand Toggle** | MEDIUM | LOW | **P1** |
| **Simplified Dependency Spine / Corridors** | MEDIUM | MEDIUM | **P2** |
| **Minimap Wheel-to-Zoom** | MEDIUM | LOW | **P2** |
| **Audio-Tactile Boundary Cues** | LOW | LOW | **P2** |
| **Multi-Corner Docking Customization** | LOW | LOW | **P3** |
| **Node Label Tooltip HUD on Hover** | MEDIUM | MEDIUM | **P3** |

**Priority key:**
- **P1:** Must have for v1.6 milestone completion.
- **P2:** Should have, incorporated during milestone polish.
- **P3:** Nice to have, future iteration.

---

## Competitor & Reference Analysis

| Tool | Viewfinder & Navigation | Rendering Engine | Thematic / Visual Treatment | Lessons for `gsd-viz` |
|------|--------------------------|------------------|-----------------------------|-----------------------|
| **React Flow Built-in Minimap** | Click-to-pan, draggable viewport box. | SVG-based (DOM elements inside SVG). | Basic CSS classes; masks inactive areas with grey overlay. | Suffers performance drops at 150+ custom nodes. We must bypass SVG DOM cloning in favor of direct Canvas 2D rendering. |
| **AntV G6 Minimap Plugin** | Viewport box with drag & click pan. | Canvas 2D or SVG thumbnail. | Functional, unstyled enterprise UI. | Good reference for math matrix transforms, but lacks aesthetic cohesion with `gsd-viz` theme engine. |
| **Figma Canvas** | Persistent global canvas, auto-hiding zoom indicator and bird's eye panning. | WebGL / C++ WebAssembly. | Sleek, dark/light themed, highly responsive. | Viewport movements must feel instant (zero latency); don't let React state batching compromise gesture smoothness. |
| **Unreal Engine 5 Blueprint Editor** | Navigation grid with high-contrast active viewport marquee. | Slate C++ / GPU Canvas. | Industrial CAD aesthetic, grid lines, glowing execution wires. | Demonstrates value of high-contrast "radar" status styling and CAD crosshair frame accents. |
| **Blender Shader / Geometry Node Editor** | Micro overview map in corner with highlighted window. | OpenGL / GPU immediate mode. | Minimalist dark UI, color-coded node headers. | Node status should be indicated by bold color fills/dots, ignoring body details. |

---

## Sources

- React Flow Minimap API Documentation (`@xyflow/react` v12)
- AntV G6 Plugin Minimap Specification & Architecture (`@antv/g6`)
- `gsd-viz` Codebase Architecture (`PROJECT.md`, `packages/web/src/components/graph/`)
- Modern Game Engine Viewport & Blueprint Minimap Design Conventions (Unreal Engine 5, Blender)
- Spatial Interaction & 60 FPS Canvas Synchronization Design Patterns

---
*Feature research for: Dynamic Canvas Viewport & Graph Minimap Engine*  
*Researched: 2026-11-25*
