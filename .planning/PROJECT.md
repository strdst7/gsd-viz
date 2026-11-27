# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v1.6 Dynamic Canvas Viewport & Graph Minimap Engine (Shipped 2026-11-27)
- **Active Milestone:** Ready for Next Milestone Planning

## Current Milestone: v1.6 Dynamic Canvas Viewport & Graph Minimap Engine (SHIPPED)

**Goal:** Deliver responsive, hardware-accelerated canvas minimap navigation, viewport tracking, and interactive spatial controls across both 2D Plan DAG (React Flow) and Macro DAG (AntV G6) views.

**Shipped Features:**
- Universal `IViewportDriver` contract bridging both `@xyflow/react` (`ReactFlowViewportDriver`) and `@antv/g6` (`G6ViewportDriver`).
- Pure mathematical projection matrix (`viewport-matrix.ts`) ensuring accurate bidirectional coordinate transformation with zero clipping on negative/displaced Dagre/force coordinates.
- Fluid 60 FPS bidirectional camera panning and viewfinder dragging decoupled from React state via `requestAnimationFrame` and an interaction source lock.
- Canvas 2D batch rasterizer (`RadarCanvas.tsx`) capable of rendering 150+ nodes in sub-2ms with high-contrast radar status glyphs and dependency corridors.
- Authentic morphological housing (`ThemedMinimapHousing.tsx`) adapting to active `data-geometry` tokens (CAD, Wipeout, Chamfered, CRT) with audio-tactile telemetry click cues and global 'M' hotkey support.

## Milestone History

- **v1.6 — Dynamic Canvas Viewport & Graph Minimap Engine (Shipped 2026-11-27)**: Universal minimap viewport engine, 60 FPS bidirectional sync, Canvas 2D status radar, and poly-engine integration across React Flow and AntV G6.
- **v1.5 — Authentic Thematic Morphologies & Expanded UI Style Engine (Shipped 2026-11-25)**: Transformed visual styling and component geometries across all views with custom morphological profiles, six new authentic themes (`imperial_bridge`, `sgi_irix`, `dieter_rams`, `scada_defense`, `analog_audio`, `plc_factory`), bespoke physical UI controls (VU meters, rotary knobs, scanline toggles, rocker switches), and enhanced theme preview station.
- **v1.4 — Morphological Theme Engine & Structural Component Geometry (Shipped 2026-11-24)**: Root `data-geometry` cascade, polymorphic structural primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`), hardened Web Audio synthesis with polyphony limiting, pervasive shell integration with decoupled modal shells, and interactive Geometry Preview Station.
- **v1.3 — Poly-Harness Command Center, Health Station & Workflow Bridge (Shipped 2026-11-24)**: Multi-harness provenance, GSD health diagnostics & auto-remediation, contextual action recommendations, and bidirectional phase creation.
- **v1.2 — Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine (Shipped 2026-11-24)**
- **v1.1 — Multi-Repo Hub & Wipeout Geometry Theme Engine (Shipped 2026-11-24)**
- **v1.0 — Initial Release (Shipped 2026-11-10)**

---

## Future Milestone Considerations

1. **Real-time Team Collaboration Broadcast**:
   - Multi-user presence, remote cursor indicators, and live broadcast of phase comments/annotations via WebSocket/SSE.
2. **Multi-Touch & Mobile Viewport Navigation**:
   - Multi-touch pinch-to-zoom gestures directly within the minimap viewport for mobile and tablet screens.
3. **Heatmap Density Contours**:
   - Cluster bottlenecks and phase concurrency heatmaps in the minimap background.

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state
