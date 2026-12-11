# Architecture & System Design

This document details the architectural principles, component topologies, data flows, and security sandboxing implemented across `gsd-viz`.

---

## 1. System Overview

`gsd-viz` is organized as an npm workspace monorepo separating data contracts, server ingestion/analytics, and browser user interfaces.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart TB
    subgraph Monorepo ["Monorepo Packages"]
        direction TB
        Shared["'@gsd-viz/shared' (Zod Contracts & TypeScript Models)"]
        Server["'@gsd-viz/server' (Fastify, Watcher, SQLite, Analytics)"]
        Web["'@gsd-viz/web' (React, Vite, Three.js, Canvas DAG, Zustand)"]
    end

    subgraph DataSources ["External Storage"]
        PlanningDir["'.planning/' Markdown Artifacts (Read-Only)"]
        SidecarDb["'gsd-viz.db' Sidecar SQLite (Isolated Storage)"]
    end

    Shared -->|"Types & Schemas"| Server
    Shared -->|"Types & Schemas"| Web
    PlanningDir -->|"Ingestion & Inotify/Polling"| Server
    Server <-->|"Annotations & Mentions"| SidecarDb
    Server -->|"REST Endpoints & SSE Streaming"| Web

    style Monorepo fill:#0f172a,stroke:#3b82f6,stroke-width:2px,color:#f8fafc
    style DataSources fill:#1e1e2e,stroke:#f59e0b,stroke-width:2px,color:#f8fafc
    style Shared fill:#1e293b,stroke:#0ea5e9,stroke-width:1px,color:#ffffff
    style Server fill:#312e81,stroke:#6366f1,stroke-width:1px,color:#ffffff
    style Web fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
    style PlanningDir fill:#334155,stroke:#38bdf8,stroke-width:1px,color:#ffffff
    style SidecarDb fill:#334155,stroke:#fbbf24,stroke-width:1px,color:#ffffff
```

---

## 2. Monorepo Package Boundaries

### 2.1 `@gsd-viz/shared`
- **Location**: `packages/shared/`
- **Responsibility**: Pure TypeScript schemas and type definitions. Zero native runtime dependencies.
- **Key Modules**:
  - `ProjectSnapshotSchema`: Full structural representation of milestones, phases, plans, and tasks.
  - `DiscoveredProjectSchema`: Fleet metadata for multi-project switching.
  - `CollabSchemas`: Zod contracts for threaded comments, inline markdown annotations, and user mentions.
  - `CustomCoordinateSchema`: Persistent canvas node coordinates.

### 2.2 `@gsd-viz/server`
- **Location**: `packages/server/`
- **Responsibility**: Fastify HTTP server, filesystem watching, Markdown AST parsing, graph algorithms, and SQLite persistence.
- **Key Subsystems**:
  - **`PlanningWatcher`**: Chokidar-powered watcher monitoring `.planning/` file events with debounce and polling fallback (`CHOKIDAR_USEPOLLING=true`).
  - **`PlanningParserEngine`**: Tolerant parser reading `ROADMAP.md`, `STATE.md`, and phase plans. Recovers gracefully from malformed headers or missing metadata.
  - **`AnalyticsEngine`**: Computes Tarjan's strongly connected components (SCC), Brandes betweenness centrality, unmapped requirements, and milestone drift.
  - **`WorkspaceManager`**: Enables live hot-switching between multiple workspace directories in a project fleet without server restarts.
  - **`CollabDatabase`**: Manages `gsd-viz.db` via `better-sqlite3` for non-destructive annotations.
  - **`SSEHub`**: Manages concurrent Server-Sent Events clients, multiplexing heartbeat pings, file change invalidations, and comment broadcasts.

### 2.3 `@gsd-viz/web`
- **Location**: `packages/web/`
- **Responsibility**: Single-page application built with React 18, Vite, and Three.js.
- **Key Views**:
  - **Topological 2D DAG**: Canvas/SVG node rendering with interactive bezier connectors and drag repositioning.
  - **Spatial 3D Universe**: Three.js WebGL visualization showing phases as celestial suns with orbiting plan satellites.
  - **Temporal Kanban & Gantt**: Critical path timelines and phase execution swimlanes.
  - **Multi-Theme Engine**: 12 responsive themes including chamfered Wipeout telemetry, Tokyo neon, and CAD blueprints.

---

## 3. Data Flow & Reactive Invalidation

The reactive pipeline guarantees that changes made to planning files on disk are rendered in the browser within fractions of a second without user intervention.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
sequenceDiagram
    autonumber
    actor Dev as "Developer / GSD Agent"
    participant FS as "'.planning/' Directory"
    participant Watcher as "PlanningWatcher (Chokidar)"
    participant Parser as "PlanningParserEngine"
    participant Hub as "SSEHub (/api/events)"
    participant Client as "Browser Client (Zustand)"

    Dev->>FS: "Writes '02-PLAN.md' or updates 'STATE.md'"
    FS-->>Watcher: "Inotify / Polling file change event"
    Watcher->>Watcher: "Debounce timer (250ms)"
    Watcher->>Parser: "parseWorkspace()"
    Parser->>Parser: "Extract Milestones, Phases & Tasks"
    Parser-->>Watcher: "Generated ProjectSnapshot"
    Watcher->>Hub: "broadcast('project:updated', snapshot)"
    Hub-->>Client: "SSE Event: 'project:updated'"
    Client->>Client: "Zustand setSnapshot(snapshot)"
    Client->>Client: "Re-render 2D DAG & 3D Celestial Universe"
```

---

## 4. Security Sandboxing & Guarantees

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart LR
    subgraph Request ["Client HTTP Request"]
        Query["'GET /api/content?path=../../../etc/passwd'"]
    end

    subgraph SecurityChecks ["Server Sandboxing Layers"]
        AssertSafe["'assertSafeWorkspacePath()' Sandbox Check"]
        StatCheck["'fs.stat()' & Normalization"]
        Scrubber["'scrubSecrets()' Secret Redaction"]
    end

    subgraph Outcome ["Result"]
        Denied["'HTTP 403 Forbidden' (PathTraversalError)"]
        SafeData["'HTTP 200 OK' (Safe Redacted Markdown)"]
    end

    Query --> AssertSafe
    AssertSafe -->|"Outside Sandbox"| Denied
    AssertSafe -->|"Inside Sandbox"| StatCheck
    StatCheck --> Scrubber
    Scrubber --> SafeData

    style Request fill:#0f172a,stroke:#3b82f6,stroke-width:1px,color:#ffffff
    style SecurityChecks fill:#1e1e2e,stroke:#6366f1,stroke-width:2px,color:#ffffff
    style Outcome fill:#0f172a,stroke:#334155,stroke-width:1px,color:#ffffff
    style Denied fill:#7f1d1d,stroke:#ef4444,stroke-width:1px,color:#ffffff
    style SafeData fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
```

### 4.1 Immutable Source-of-Truth Enforcement
In Docker environments, your host repository is mounted with `:ro`:
```yaml
volumes:
  - ${WORKSPACE_PATH:-.}:/workspace:ro
  - gsd_viz_data:/app/.gsd-viz
```
Any accidental write attempt by the server container will result in an immediate `EROFS: read-only file system` error.

### 4.2 Path Traversal Prevention
All endpoints accepting file paths (e.g. `/api/content`) pass the path through `assertSafeWorkspacePath`:
1. Resolves absolute real paths.
2. Checks that the path is prefixed with the canonical active workspace root.
3. Rejects relative directory traversal tricks (`../`, encoded bytes, or external symlinks) with `PathTraversalError`.

### 4.3 Secret Redaction (`scrubSecrets`)
Before markdown file contents are sent to the frontend drawer:
- Known token patterns (OpenAI API keys, AWS keys, GitHub tokens, JWTs, Bearer auth tokens) are automatically redacted with `[REDACTED_SECRET]`.

---

## 5. Storage Schema (Sidecar SQLite)

Team collaboration data is isolated inside `.gsd-viz/gsd-viz.db` (or Docker volume `gsd_viz_data`):

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
erDiagram
    COMMENTS ||--o{ MENTIONS : "generates"
    COMMENTS {
        string id PK
        string entity_type "phase | plan | requirement"
        string entity_id "Unique entity ID"
        string author "Display name"
        string content "Markdown body"
        string parent_id FK "Nullable for threads"
        string created_at "ISO-8601"
    }

    MENTIONS {
        string id PK
        string comment_id FK
        string username "Mentioned user"
        integer read_status "0 = unread, 1 = read"
    }

    COORDINATES {
        string node_id PK "Plan or Phase ID"
        string view_type "graph | macro"
        float x_coord "Canvas X position"
        float y_coord "Canvas Y position"
        string updated_at "ISO-8601"
    }
```
