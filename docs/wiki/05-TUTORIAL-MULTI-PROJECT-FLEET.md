# Tutorial: Multi-Project Fleet Hub

Engineers and engineering managers rarely work on a single repository. `gsd-viz` includes a first-class **Fleet Hub** engine that scans parent directories for GSD projects and enables dynamic workspace hot-switching without restarting the server or browser.

---

## 1. How Fleet Discovery Works

When the server starts or when triggered from the client, the `WorkspaceManager` and `project-scanner` inspect directory hierarchies up to a specified depth (default: 3 levels):

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart TD
    ParentDir["'Developer Parent Folder (e.g. ~/Projects)'"]
    
    ParentDir --> P1["'Project Alpha (.planning/ found)'"]
    ParentDir --> P2["'Project Beta (.planning/ found)'"]
    ParentDir --> P3["'Project Gamma (No .planning/ - Skipped)'"]
    ParentDir --> P4["'gsd-viz (.planning/ found)'"]

    P1 --> Scanner["'Workspace Scanner Service'"]
    P2 --> Scanner
    P4 --> Scanner

    Scanner --> Hub["'Fleet Hub Store (Zustand)'"]
    Hub --> UI["'Fleet Grid View & Fast Switcher'"]

    style ParentDir fill:#0f172a,stroke:#3b82f6,stroke-width:2px,color:#ffffff
    style P1 fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
    style P2 fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
    style P3 fill:#334155,stroke:#64748b,stroke-width:1px,color:#94a3b8
    style P4 fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
    style Scanner fill:#1e1e2e,stroke:#6366f1,stroke-width:2px,color:#ffffff
    style Hub fill:#312e81,stroke:#818cf8,stroke-width:1px,color:#ffffff
    style UI fill:#181825,stroke:#38bdf8,stroke-width:2px,color:#ffffff
```

---

## 2. Navigating the Fleet Hub

1. In the top navigation tabs, select **Fleet Hub**.
2. You will see a grid of all discovered projects with live telemetry:
   - **Repository Name**: Base directory name.
   - **Active Milestone**: e.g., `v1.2 (Execution Phase 04)`.
   - **Progress Gauge**: Completion percentage of all planned tasks.
   - **Status**: `Active` or `Standby`.

<div align="center">
  <img src="sample_screens/project-portfolio-768x476.webp" alt="Project Portfolio Fleet View" width="80%" />
</div>

---

## 3. Hot-Switching Workspaces

Switching projects is non-disruptive and instantaneous:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
sequenceDiagram
    autonumber
    actor User as "User / Developer"
    participant Web as "Fleet UI"
    participant API as "POST /api/projects/active"
    participant Mgr as "WorkspaceManager (Server)"
    participant Watcher as "PlanningWatcher"
    participant Hub as "SSE Broadcast"

    User->>Web: "Clicks 'Switch to Project Beta'"
    Web->>API: "{ path: '/path/to/project-beta' }"
    API->>Mgr: "switchWorkspace('/path/to/project-beta')"
    Mgr->>Watcher: "Rebind watcher to new .planning directory"
    Mgr->>Mgr: "Rebind CollabDatabase to project's sidecar SQLite"
    Mgr-->>API: "Switch confirmation"
    API-->>Web: "Success payload"
    Mgr->>Hub: "broadcast('workspace:switched', { newRoot })"
    Web->>Web: "Fetch new project snapshot & refresh canvas"
```

---

## 4. REST API for Fleet Automation

You can also trigger workspace scans and switches programmatically:

### Scan for Projects
```bash
curl -X GET "http://localhost:3001/api/projects/scan?depth=3"
```

### Get Active Project
```bash
curl -X GET "http://localhost:3001/api/projects/current"
```

### Hot-Switch Active Project
```bash
curl -X POST "http://localhost:3001/api/projects/active" \
  -H "Content-Type: application/json" \
  -d '{"path": "/absolute/path/to/my-other-project"}'
```
