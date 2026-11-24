<div align="center">

<img src="brand/gsd-viz_lockup.svg" alt="gsd-viz logo" width="340" />

# gsd-viz

**Interactive Topological Graph Visualizer & Real-Time Mission Control for Get Shit Done (GSD) Workflows**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-5.0-black.svg?style=flat-square)](https://fastify.dev/)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg?style=flat-square)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r170-black.svg?style=flat-square)](https://threejs.org/)
[![Docker Ready](https://img.shields.io/badge/Docker-Production_Ready-2496ed.svg?style=flat-square)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

*Visualize complex dependencies, detect project anomalies, navigate 3D universes, and collaborate without ever mutating your `.planning/` source of truth.*

[Overview](#-overview) • [Key Features](#-key-features) • [Architecture](#-architecture--guarantees) • [Quickstart](#-quickstart) • [Views & UI](#-views--navigation) • [REST & SSE API](#-rest--streaming-api) • [Wiki & Guides](#-documentation--wiki)

</div>

---

## 🧭 Overview

`gsd-viz` is a high-performance web dashboard and live dependency graph visualizer designed specifically for **Get Shit Done (GSD)** structured planning workflows (`.planning/`).

It converts flat markdown artifacts (`ROADMAP.md`, `STATE.md`, `*-PLAN.md`, `*-SUMMARY.md`) into a live, interactive topological DAG, a 3D celestial sphere, Gantt timelines, Kanban boards, and multi-project fleet dashboards.

### Visual Preview

<div align="center">
  <img src="sample_screens/gantt-view-desktop-1200x702.webp" alt="Gantt Timeline View" width="85%" />
  <p><em>Temporal Gantt View: Critical path visualization with milestone phase dependencies</em></p>
</div>

---

## ✨ Key Features

- 🛡️ **Zero-Mutation Source of Truth**: Mount your `.planning/` directory read-only (`:ro`). `gsd-viz` will **never** alter, write, or corrupt your markdown files.
- ⚡ **Real-Time Reactive Streaming**: Built-in `Chokidar` watcher detects planning file changes and streams live SSE (Server-Sent Events) to all connected clients in `< 250ms`.
- 🌌 **3D Cosmic Universe Navigation**: Orbit through phases rendered as glowing suns with orbital plan planets in a 3D WebGL Three.js universe.
- 📊 **10 Specialized Views**:
  - **Fleet Hub**: Multi-repository workspace scanner and switcher.
  - **2D Topological DAG**: Interactive node-graph with custom drag-and-drop coordinates.
  - **3D Cosmos**: Spatial celestial exploration.
  - **Macro DAG**: Milestone-level architectural dependencies.
  - **Kanban Board**: Phase status swimlanes (`pending`, `in_progress`, `completed`).
  - **Gantt Timeline**: Phase duration, predecessor dependencies, and critical path.
  - **Workload Matrix**: Wave allocation and concurrent execution capacity.
  - **Tree & List Views**: Deep collapsible hierarchy of milestones, phases, plans, and tasks.
  - **Phase Dashboard**: Goal-backward status, requirements checklist, and metrics.
- 🔍 **Graph Intelligence & Anomaly Alerts**:
  - **Tarjan's SCC Algorithm**: Detects circular plan and phase dependencies.
  - **Brandes Centrality**: Pinpoints bottleneck plans blocking downstream waves.
  - **Orphan & Integrity Audits**: Identifies unmapped requirements and ghost dependencies.
  - **Milestone Drift**: Compares planned phase scopes against live states.
- 💬 **Non-Destructive Collaboration**: Add inline markdown comments, @mentions, and annotations stored safely in an isolated sidecar SQLite database.
- 🎨 **Physical Geometric Theme Engine**: 11 visual skins spanning 4 distinct morphological profiles (`standard`, `chamfered`, `technical`, `cad`) with non-rectangular polygon cutouts, continuous twin-layer borders, 3D mechanical rocker toggles, precision CAD calipers, debounced Web Audio synthesis, and an interactive Geometry Preview Station.

---

## 🏛️ Architecture & Guarantees

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart TD
    subgraph Host ["HOST ENVIRONMENT"]
        PlanDir["'.planning/' Directory (Read-Only :ro)"]
        SQLiteVol["'gsd_viz_data' (Sidecar SQLite Volume)"]
    end

    subgraph Container ["GSD-VIZ RUNTIME (Node.js & Fastify)"]
        Watcher["PlanningWatcher (Chokidar / Polling Fallback)"]
        ParserEngine["PlanningParserEngine (Markdown AST & Regex)"]
        AnalyticsEngine["Analytics Engine (Tarjan & Brandes Centrality)"]
        CollabDb["CollabDatabase (better-sqlite3)"]
        SSEHub["SSE Streaming Hub (/api/events)"]
        FastifyServer["Fastify Server (REST API + Static Web Assets)"]
    end

    subgraph Client ["BROWSER CLIENT (React + Vite + Three.js)"]
        ZustandStore["Project State Store (Zustand)"]
        Renderer2D["2D DAG Canvas (Canvas / SVG)"]
        Renderer3D["3D Universe (Three.js WebGL)"]
        TelemetryHUD["HUD & Wipeout Audio Engine"]
    end

    PlanDir -->|"Read & Watch"| Watcher
    Watcher -->|"Trigger"| ParserEngine
    ParserEngine -->|"Snapshot"| AnalyticsEngine
    AnalyticsEngine -->|"Alerts & Metrics"| FastifyServer
    CollabDb <-->|"Read / Write"| SQLiteVol
    FastifyServer -->|"Broadcast SSE"| SSEHub
    SSEHub -->|"Stream Updates"| ZustandStore
    FastifyServer -->|"HTTP REST"| ZustandStore
    ZustandStore -->|"State"| Renderer2D
    ZustandStore -->|"State"| Renderer3D
    ZustandStore -->|"Telemetry"| TelemetryHUD

    style Host fill:#0f172a,stroke:#334155,stroke-width:2px,color:#f8fafc
    style Container fill:#1e1e2e,stroke:#6366f1,stroke-width:2px,color:#f8fafc
    style Client fill:#181825,stroke:#10b981,stroke-width:2px,color:#f8fafc
    style PlanDir fill:#334155,stroke:#38bdf8,stroke-width:1px,color:#ffffff
    style SQLiteVol fill:#334155,stroke:#f59e0b,stroke-width:1px,color:#ffffff
    style FastifyServer fill:#4338ca,stroke:#818cf8,stroke-width:1px,color:#ffffff
    style ZustandStore fill:#065f46,stroke:#34d399,stroke-width:1px,color:#ffffff
```

### Safety Sandbox
1. **Read-Only Mounting**: Under container deployments, `${WORKSPACE_PATH}` is mapped with `:ro`. Write attempts to markdown planning files trigger system-level permission rejections.
2. **Path Traversal Sandboxing**: Every file query (via `/api/content`) is validated with `assertSafeWorkspacePath()`. Any `../` directory breakouts or symlink escapes outside the target workspace throw HTTP 403 `PathTraversalError`.
3. **Secret Scrubber**: Planning markdown previews automatically redact API keys, JWTs, and private tokens before transmission to browser clients.

---

## 🚀 Quickstart

### Option 1: Docker Compose (Recommended)

1. **Clone repository**:
   ```bash
   git clone https://github.com/your-org/gsd-viz.git
   cd gsd-viz
   ```

2. **Launch with Docker Compose**:
   ```bash
   # Visualizes the current directory
   docker compose up -d
   ```

   *To visualize a different project repository:*
   ```bash
   WORKSPACE_PATH="/path/to/my-project" docker compose up -d
   ```

3. **Open browser**:
   Navigate to [http://localhost:3000](http://localhost:3000).

---

### Option 2: Local Development Setup

#### Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0

```bash
# 1. Clone repository
git clone https://github.com/your-org/gsd-viz.git
cd gsd-viz

# 2. Install dependencies across all monorepo workspaces
npm install

# 3. Build shared packages and web client
npm run build -w @gsd-viz/shared
npm run build -w @gsd-viz/web

# 4. Start the server targeting your .planning directory
npm run dev -w @gsd-viz/server -- --dir /path/to/your/project --port 3001
```

In a separate terminal (for live frontend hot-reload):
```bash
npm run dev -w @gsd-viz/web
```

---

## 🖥️ Views & Navigation

| View Mode | Keyboard Shortcut | Key Capabilities |
|-----------|-------------------|------------------|
| **Fleet Hub** | Tab to `Fleet Hub` | Multi-project workspace scanner; switch active repositories dynamically |
| **2D Graph** | Default | Topological DAG with node drag-and-drop, custom coordinates, edge status |
| **3D Cosmos** | Tab to `3D Cosmos` | WebGL spatial universe with planetary orbits and solar phase clusters |
| **Macro DAG** | Tab to `Macro DAG` | High-level milestone-to-milestone dependency topology |
| **Kanban** | Tab to `Kanban` | Interactive swimlanes categorized by execution state |
| **Gantt** | Tab to `Gantt` | Sequential execution timeline, wave dependencies, and critical path |
| **Workload** | Tab to `Workload` | Parallelism density across execution waves |
| **Tree View** | Tab to `Tree` | Deep recursive collapsible tree explorer |
| **List View** | Tab to `List` | Filterable and searchable table of all planning nodes |
| **HUD Inspector** | `Tab` key | Slide-over telemetry drawer with plan details, tasks, and audit logs |
| **Command Palette** | `Cmd+K` / `Ctrl+K` / `/` | Instant fuzzy search across phases, plans, requirements, and views |
| **Audio Toggle** | `M` key | Enable/disable Wipeout telemetry sound effects |

---

## 📡 REST & Streaming API

The server exposes comprehensive REST endpoints alongside real-time SSE updates:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | `GET` | Health check, uptime, and system status |
| `/api/workspace` | `GET` | Current active workspace root path and readiness |
| `/api/refresh` | `POST` | Forces an immediate disk re-scan of `.planning/` files |
| `/api/events` | `GET` | Server-Sent Events (SSE) live event stream |
| `/api/project` | `GET` | Complete parsed project snapshot (phases, plans, requirements) |
| `/api/project/summary` | `GET` | High-level summary metrics (phase count, status counts) |
| `/api/phases/:number` | `GET` | Granular details of a specific phase |
| `/api/content?path=...` | `GET` | Read safe markdown content with secret scrubbing |
| `/api/analytics/alerts` | `GET` | Tarjan cycles, Brandes bottlenecks, orphans, and drift |
| `/api/comments` | `GET` / `POST` | Retrieve and post non-destructive collaboration comments |
| `/api/comments/:id` | `DELETE` | Remove a collaboration comment |
| `/api/coordinates` | `GET` / `PUT` | Read and persist custom 2D canvas node positions |
| `/api/projects/scan` | `GET` | Scan parent directory for other GSD-enabled workspaces |
| `/api/projects/current` | `GET` | Details of the active project in the fleet |
| `/api/projects/active` | `POST` | Hot-switch server monitoring to another project workspace |

---

## 📚 Documentation & Wiki

Explore our complete documentation library under [`docs/`](docs/):

1. **[Architecture Guide](docs/wiki/01-ARCHITECTURE.md)**: Deep dive into the monorepo structure, parser AST regex engine, security sandbox, and state flow.
2. **[Getting Started & Installation](docs/wiki/02-GETTING-STARTED.md)**: Comprehensive installation guide for Docker, Podman, and native Node.js environments.
3. **[Tutorial: Navigating Workflows](docs/wiki/03-TUTORIAL-NAVIGATING-WORKFLOWS.md)**: Step-by-step walkthrough of DAG exploration, 3D Cosmos, and plan telemetry HUD.
4. **[Tutorial: Graph Analytics & Anomaly Detection](docs/wiki/04-TUTORIAL-ANALYTICS-AND-ANOMALIES.md)**: How to diagnose circular dependencies, critical bottlenecks, and unmapped requirements.
5. **[Tutorial: Multi-Project Fleet Hub](docs/wiki/05-TUTORIAL-MULTI-PROJECT-FLEET.md)**: Managing and monitoring multiple engineering workspaces from a single mission control.
6. **[API & SSE Reference](docs/wiki/06-API-REFERENCE.md)**: Complete schema specifications, request/response payloads, and SSE event catalog.
7. **[Configuration & Docker Hardening](docs/wiki/07-CONFIGURATION-AND-DEPLOYMENT.md)**: Environment variables, CSP directives, read-only volumes, and production deployments.
8. **[Theme & UI Customization Guide](docs/wiki/08-THEME-GUIDELINE.md)**: Creating custom skins, mechanical Wipeout geometry, and sound design.

---

## 🤝 Contributing

Contributions are welcome! Please check our [Architecture Guide](docs/wiki/01-ARCHITECTURE.md) and development workflows before submitting a PR:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/cosmic-enhancement`)
3. Ensure all tests and type checks pass:
   ```bash
   npm test
   npm run typecheck -w @gsd-viz/shared
   ```
4. Commit your changes with descriptive messages
5. Push to the branch and open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
