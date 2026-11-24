# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge (Shipped 2026-11-24)
- **Active Milestone:** v1.4 Morphological Theme Engine & Structural Component Geometry (In Planning)

## Current Milestone: v1.4 Morphological Theme Engine & Structural Component Geometry

**Goal:** Advance beyond CSS color tokens into a physical/morphological theme architecture—delivering distinct structural component geometry (asymmetric cut tabs, chamfered cards, dynamic HUD corner brackets, and mechanical switch controls) across all themes.

**Target features:**
- Morphological Geometry Token & CSS Architecture (`standard`, `chamfered`, `technical`, `cad`)
- Structural Primitives & Cutout UI Components (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`)
- Pervasive View & Navigation Adoption (Header tabs, Drawer, Status bar, Modals)
- Theme Customizer / Geometry Preview Station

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
