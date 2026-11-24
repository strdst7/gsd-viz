# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine (Shipped 2026-11-24)
- **Active Milestone:** v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge (In Planning)

## Milestone v1.3: Poly-Harness Command Center, Health Station & Workflow Bridge

### Goal
Empower developers working across heterogeneous AI harnesses (Antigravity, Claude Code, OpenCode, Pi, Ilmucode, etc.) to monitor health, audit agent provenance, run deterministic GSD lifecycle operations, and seamlessly copy ready-to-execute workflow payloads without violating desktop agent sandboxes or risking account restrictions.

### Scope & Core Capabilities
1. **GSD Health Station & Diagnostics (Powered by `gsd-tools check`)**:
   - Dedicated integrity panel running deterministic checks (schema drift, codebase/context drift, gap analysis, orphan plan detection).
   - Real-time Health Index scoring and 1-click deterministic repairs.
2. **Contextual Action Palette & 1-Click Payload Bridge**:
   - Context-aware action recommendations based on `gsd-tools smart-entry` and live phase state.
   - Interactive command launcher that prepares exact slash commands and prompt payloads with 1-click clipboard copy and audio-visual confirmation.
3. **Multi-Harness Flight Recorder & Git Provenance**:
   - Inspects git history and phase metadata to identify and display which agent harness (Antigravity, OpenCode, Pi, etc.) executed which commits, plans, and phases.
   - Chronological agent flight log integrated into the UI.
4. **Visual Phase & Milestone Workbench**:
   - Deterministic phase management UI (add, insert, complete, renumber) calling `gsd-tools` backend APIs with instant live SSE reflection.

---

## Future Milestone Considerations (v1.4 Candidate Ideas)

1. **Morphological / Physical Geometric Theme Engine**:
   - Advanced theme engine extending beyond CSS color tokens to physically alter element geometry and structural representation (e.g. customized button shapes, asymmetric polygon tabs, dynamic HUD brackets, chamfered cards, and mechanical switch controls across all themes similar to the Wipeout design system).
2. **Real-time Team Collaboration Broadcast**:
   - Multi-user presence, remote cursor indicators, and live broadcast of phase comments/annotations via WebSocket/SSE.

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).
