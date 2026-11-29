# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine (Shipped 2026-11-27)
- **Active Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter (In Planning)

## Current Milestone: v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter

**Goal:** Provide full project timeline rewind/scrubbing with visual graph diffs, deep AI agent run telemetry with token/cost waterfall analytics, and a standalone single-file interactive report exporter for team and stakeholder reviews.

**Target features:**
- **Project Timeline Scrubber & Visual Graph Diffing:** Interactive git & planning state timeline slider to scrub through project evolution, replay phase execution order, and highlight phase additions, modifications, or removals.
- **Agent Run Telemetry & Token/Cost Spectrogram:** Live execution telemetry tracking agent turns, tool usage waterfalls, model token counts (input/output/cached), and estimated compute costs per plan/phase.
- **Standalone Interactive Report Exporter:** Export an offline, self-contained single-file HTML/SVG dashboard report preserving active theme styling, interactive topology graph, phase metrics, and executive release summary without requiring a live server.

## Milestone History

- **v2.0 — Modular Graph Micro-Architecture & Universal Design Invariant Engine (Shipped 2026-11-27)**: Pluggable IGraphPlugin interface with error boundaries, Macro DAG implicit topology & high-contrast phase card visuals, universal theme & morphology invariant purge with AST automated scanner, and multi-touch mobile navigation.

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

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).
