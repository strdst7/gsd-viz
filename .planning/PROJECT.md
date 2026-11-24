# gsd-viz

## What This Is

`gsd-viz` is a high-performance visual management dashboard and telemetry station for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, multi-repository management, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current State

- **Latest Shipped Version:** v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine (Shipped 2026-11-24)
- **Active Milestones:** v1.0 and v1.1 complete. Next cycle pending (`/gsd-new-milestone`).

<details>
<summary>Shipped Milestone Details</summary>

### Milestone v1.0: Baseline Visual Management Station
- Fastify + TypeScript backend watching local `.planning/` directories via `chokidar` with real-time SSE updates.
- Robust markdown & frontmatter AST parser engine extracting roadmap phases, plans, requirements, and state metrics into strongly typed JSON structures.
- Multi-view presentation suite (Kanban, CPM Gantt, Workload matrix, Tree & List views, 2D React Flow DAG, 3D Three.js Spatial Universe).
- Swappable visual themes (Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, Terminal HUD) adhering to Operate & Read standards.
- Contextual graph analytics & anomaly detection (cycles, bottlenecks, drift) with consolidated alerts.
- Sidecar SQLite database for non-destructive team collaboration (comments, annotations).
- Containerized deployment with multi-stage `Dockerfile` and `docker-compose.yml`.

### Milestone v1.1: Multi-Repo Hub & Wipeout Geometry Theme Engine
- Multi-Project Root Scanner API: Backend recursive discovery of valid `.planning/` directories across host directories.
- Dynamic Workspace Manager: Hot-swapping active monitored repository and re-anchoring chokidar watchers/SQLite sidecars without server restarts.
- Fleet Overview Dashboard: High-level command center showing all discovered projects, milestone progress, active phase, and health chips.
- Geometric Theme Engine: Structural styling tokens (`clip-path` chamfers, HUD brackets, corner ticks, dot-matrix and dashed acceleration meters).
- Wipeout AG-Racing Design System: Bespoke components (`WipeoutCutBox`, `HudBrackets`, `TechBorderCorners`, `DottedMeter`, `DashedProgressBar`, and web audio sound feedback).
- Wipeout Telemetry Shell: Complete AG-racing layout (Top Bar, Nav Bars, Left Sidebar, Middle Telemetry Cluster, Right Vessel HUD drawer, Bottom Status Bar).
- Dual-Mode Wipeout: High-contrast `wipeout_light` and pitch-black `wipeout_dark` (`#0b0c10` / `#ffffff`) adhering strictly to `THEME_GUIDELINE.md`.

</details>

## Next Milestone Goals (v1.2 Candidate Ideas)

1. **Bi-directional Phase & Task Actions**:
   - Trigger GSD workflows, simulate tasks, or add quick notes directly from the visual dashboard.
2. **Additional Theme Implementations**:
   - Architectural Blueprint CAD & Neon Tokyo themes with bespoke geometric layouts.
3. **Enhanced Telemetry & Audio Synthesizer**:
   - Expanded sound pack with contextual audio telemetry for phase completion and alerts.

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).

## Constraints

- **Tech Stack**: Frontend: React 19 + Vite + Tailwind CSS + React Flow / AntV G6 / Three.js. Backend: Fastify + TypeScript + SQLite.
- **Portability**: Must build and run effortlessly via native Node/npm or Docker Compose.
- **Data Integrity**: Under no circumstances should visualization or alerting corrupt `.planning` markdown or frontmatter files.
