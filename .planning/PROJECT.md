# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine (Shipped 2026-11-25)
- **Active Milestone:** v1.6 Dynamic Canvas Viewport & Graph Minimap Engine (In Planning)

## Current Milestone: v1.6 Dynamic Canvas Viewport & Graph Minimap Engine

**Goal:** Provide responsive, hardware-accelerated canvas minimap navigation, viewport tracking, and interactive spatial controls across both 2D Plan DAG (React Flow) and Macro DAG (AntV G6) views.

**Target features:**
- Interactive downscaled minimap component with viewport viewfinder box and click-to-pan navigation
- Bidirectional viewport dragging synchronization between minimap viewfinder and main canvas coordinates (fluid 60 FPS)
- Thematic and morphological styling dynamically harmonized with active theme geometry profiles (CAD crosshairs, CRT tint, Wipeout chamfers, Dieter Rams tactile borders)
- Dense graph performance optimization via Canvas 2D / simplified node downscaling for 100+ nodes
- Mini radar node status glyphs/dots (completed, running, blocked, pending) for instant macro situational awareness

## Milestone History

- **v1.5 — Authentic Thematic Morphologies & Expanded UI Style Engine (Shipped 2026-11-25)**: Transformed visual styling and component geometries across all views with custom morphological profiles, six new authentic themes (`imperial_bridge`, `sgi_irix`, `dieter_rams`, `scada_defense`, `analog_audio`, `plc_factory`), bespoke physical UI controls (VU meters, rotary knobs, scanline toggles, rocker switches), and enhanced theme preview station.
- **v1.4 — Morphological Theme Engine & Structural Component Geometry (Shipped 2026-11-24)**: Root `data-geometry` cascade, polymorphic structural primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`), hardened Web Audio synthesis with polyphony limiting, pervasive shell integration with decoupled modal shells, and interactive Geometry Preview Station.
- **v1.3 — Poly-Harness Command Center, Health Station & Workflow Bridge (Shipped 2026-11-24)**: Multi-harness provenance, GSD health diagnostics & auto-remediation, contextual action recommendations, and bidirectional phase creation.
- **v1.2 — Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine (Shipped 2026-11-24)**
- **v1.1 — Multi-Repo Hub & Wipeout Geometry Theme Engine (Shipped 2026-11-24)**
- **v1.0 — Initial Release (Shipped 2026-11-10)**

---

## Future Milestone Considerations (v1.5 Candidate Ideas)

1. **Real-time Team Collaboration Broadcast**:
   - Multi-user presence, remote cursor indicators, and live broadcast of phase comments/annotations via WebSocket/SSE.
2. **Dynamic Canvas Zoom & Minimap Engine**:
   - Hardware-accelerated minimap viewport navigation for dense 2D plan and macro graphs.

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
