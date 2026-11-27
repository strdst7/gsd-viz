# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v1.6 Dynamic Canvas Viewport & Graph Minimap Engine (Shipped 2026-11-27)
- **Active Milestone:** v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine (In Planning)

## Current Milestone: v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine

**Goal:** Establish an unshakeable, regression-proof foundation by decoupling all graph renderers into pluggable independent modules, completely overhauling the Macro DAG topology and card visuals, hardening the theme engine with strict structural invariants that purge all hardcoded styling gaps, and adding responsive multi-touch navigation.

**Key Focus Areas:**
1. **Decoupled Graph Plugin Micro-Architecture:**
   - Formal `IGraphPlugin` interface for independent graph lifecycle registration (React Flow, G6 Macro DAG, Three.js 3D Cosmos).
   - Independent mounting, teardown, and error boundaries per graph renderer so adding or removing graphs cannot destabilize the shell.
2. **Macro DAG Topology & Visual Realization:**
   - Implicit phase-to-phase and milestone wave topology generation to eliminate 0-edge vertically squished nodes.
   - High-contrast, theme-adaptive Phase/Milestone card nodes with progress metrics and clear dependency corridors in AntV G6.
3. **Universal Theme & Morphology Invariant Engine (Zero Gaps Guarantee):**
   - Eliminate all hardcoded Tailwind radius (`rounded-*`) and color (`bg-blue-*`, etc.) tokens across the entire application shell (Left Sidebar, Right Telemetry Drawers, Markdown Drawer, Header, Modals).
   - Enforce authentic theme typography cascade (`--theme-font-headline`, `--theme-font-body`) across all layouts and panels.
   - AST / scanner test suite verifying that no untokenized corner radius or accent colors can slip through.
4. **Touch, Gesture & Mobile Viewport Navigation:**
   - Fluid pinch-to-zoom and multi-touch dragging across the universal minimap and graph viewports.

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
2. **Heatmap Density Contours**:
   - Cluster bottlenecks and phase concurrency heatmaps in the minimap background.

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).
