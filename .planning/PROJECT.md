# gsd-viz

## What This Is

`gsd-viz` is a visual-based management and inspection dashboard for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Fastify + TypeScript backend watching local `.planning/` directories via `chokidar` with real-time SSE / WebSocket updates.
- [ ] Robust markdown & frontmatter AST parser engine extracting roadmap phases, plans, requirements, and state metrics into strongly typed JSON structures.
- [ ] Multi-view presentation suite:
  - Kanban board (by phase status, plan status, or task lifecycle)
  - Interactive Gantt chart & project timeline
  - Workload / agent allocation management view
  - Hierarchical Tree view & searchable List view
  - 2D Interactive graph visualization using AntV G6 and React Flow (@xyflow/react) with custom node rendering and formatted markdown preview drawer
  - 3D interactive force-directed graph & spatial phase universe using Three.js / React Three Fiber (`@react-three/fiber` & `3d-force-graph`)
- [ ] Distinct swappable visual themes built on Tailwind CSS variables (Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, Terminal HUD) adhering to Operate & Read design standards.
- [ ] Contextual graph analytics & multi-model alerting system (detecting orphaned tasks, circular blockers, milestone drift, high coupling) with alert consolidation and deduplication.
- [ ] Team collaboration layer (comments, annotations, and teammate tagging) persisted cleanly in a local SQLite database or sidecar data store.
- [ ] Containerized deployment with multi-stage `Dockerfile` and `docker-compose.yml` for zero-friction local or team serving.

### Out of Scope

- Bi-directional destructive editing of `.planning` files in Phase 1 — Phase 1 remains strictly non-destructive and read-only to preserve source-of-truth integrity.
- In-browser WebAssembly engine — standard optimized JavaScript/TypeScript libraries (AntV G6, React Flow, Three.js) satisfy performance goals without WASM toolchain overhead.
- Cloud-hosted SaaS or remote multi-tenant authentication — initial focus is developer-local workstation and self-hosted team container.

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).

## Constraints

- **Tech Stack**: Frontend: React 19 + Vite + Tailwind CSS + shadcn/ui + React Flow / AntV G6 / Three.js. Backend: Fastify + TypeScript + SQLite.
- **Portability**: Must build and run effortlessly via `docker compose up` mounting a target `.planning` folder.
- **Data Integrity**: Under no circumstances should visualization or alerting corrupt `.planning` markdown or frontmatter files.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Web App with Fastify backend + Docker | Clean containerization, shared TypeScript types across parser and frontend, real-time file system events | Pending |
| React Flow + AntV G6 + Three.js | React Flow provides custom interactive cards/nodes; G6 handles large 2D DAG networks; Three.js delivers 3D spatial state visualization | Pending |
| Non-destructive Read-Only Phase 1 | Prevents accidental state corruption during initial deployment while perfecting AST parsing and analytics | Pending |
| Local SQLite for Collaboration | Stores comments, tags, and alert histories without polluting git tracked `.planning` documents | Pending |
| Pure TypeScript (No WASM) | Avoids build complexity and dual-language maintenance while delivering 60fps graph rendering | Pending |

---
*Last updated: 2026-11-10 after /gsd-new-project initialization*
