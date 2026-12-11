# Getting Started & Setup Guide

This guide covers everything you need to run, configure, and integrate `gsd-viz` with your GSD project workflows.

---

## 1. Prerequisites

Choose the deployment method that fits your environment:

| Method | Requirements | Best For |
|--------|--------------|----------|
| **Docker Compose** | Docker v20.10+, Docker Compose v2.0+ | Production, instant zero-config sandboxing |
| **Native Node.js** | Node.js v20+, npm v10+ | Local development, custom theme hacking, code contribution |

---

## 2. Quickstart with Docker Compose

Running via Docker Compose guarantees read-only sandboxing for your `.planning/` directory while keeping all collaboration data persisted in an isolated Docker volume.

### Step 1: Clone the Repository
```bash
git clone https://github.com/your-org/gsd-viz.git
cd gsd-viz
```

### Step 2: Configure Workspace Target

By default, Docker Compose visualizes the `gsd-viz` repository itself. To visualize an external project, set the `WORKSPACE_PATH` environment variable:

```bash
# On Linux / macOS:
export WORKSPACE_PATH="/path/to/my-agent-project"
docker compose up -d

# On Windows (PowerShell):
$env:WORKSPACE_PATH="C:\Users\Username\Projects\my-agent-project"
docker compose up -d
```

### Step 3: Access Mission Control
Open your browser and navigate to:
```
http://localhost:3000
```

### Step 4: Verify Container Health
```bash
# Check container status
docker compose ps

# View live streaming logs
docker compose logs -f gsd-viz
```

Expected output:
```text
[gsd-viz-server] Fastify listening on http://0.0.0.0:3001
[gsd-viz-server] Monitoring workspace: /workspace
[PlanningWatcher] Initialized chokidar watcher on /workspace/.planning (polling: true, interval: 1000ms)
```

---

## 3. Native Local Development Setup

If you wish to modify the frontend or contribute to the server:

### Step 1: Install Dependencies
`gsd-viz` is managed as an npm monorepo. Install all workspace dependencies from the repository root:

```bash
npm install
```

### Step 2: Build Shared Packages
Build `@gsd-viz/shared` first so TypeScript definitions are linked:

```bash
npm run build -w @gsd-viz/shared
```

### Step 3: Start the Backend Server

Start the Fastify backend pointing at your target planning folder:

```bash
# Default targets current directory
npm run dev -w @gsd-viz/server

# Or point to a specific directory and port
npm run dev -w @gsd-viz/server -- --dir /path/to/my-project --port 3001
```

### Step 4: Start the Web Client

In another terminal, launch the Vite dev server:

```bash
npm run dev -w @gsd-viz/web
```

The Vite dev server will run on `http://localhost:5173` and proxy API calls to the server at `http://localhost:3001`.

---

## 4. Validating Your `.planning` Directory

`gsd-viz` scans your project's `.planning/` directory for standard GSD artifacts:

```text
my-project/
├── .planning/
│   ├── PROJECT.md          # Project title, overview, and core goals
│   ├── ROADMAP.md          # Milestones and high-level phase list
│   ├── STATE.md            # Current active phase, progress metrics
│   ├── phases/
│   │   ├── 01-foundation/
│   │   │   ├── 01-01-PLAN.md
│   │   │   └── 01-01-SUMMARY.md
│   │   └── 02-core-engine/
│   │       ├── 02-01-PLAN.md
│   │       └── 02-02-PLAN.md
```

### Auto-Repair Tolerance
If your planning files contain slight naming anomalies, `gsd-viz` automatically recovers:
- Unpadded phase numbers (e.g. `phases/1-init` normalized to `01`)
- Redundant suffixes (e.g. `01-PLAN-PLAN.md` auto-repaired to `01-PLAN.md`)
- Slug variations in filenames

---

## 5. First-Time Walkthrough Checklist

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart LR
    Step1["'1. Launch App'"] --> Step2["'2. Verify Fleet'"]
    Step2 --> Step3["'3. Explore 2D DAG'"]
    Step3 --> Step4["'4. Check Anomaly Alerts'"]
    Step4 --> Step5["'5. Switch Theme'"]

    style Step1 fill:#1e293b,stroke:#0ea5e9,stroke-width:1px,color:#ffffff
    style Step2 fill:#1e293b,stroke:#0ea5e9,stroke-width:1px,color:#ffffff
    style Step3 fill:#312e81,stroke:#6366f1,stroke-width:1px,color:#ffffff
    style Step4 fill:#451a03,stroke:#f59e0b,stroke-width:1px,color:#ffffff
    style Step5 fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
```

1. **Verify Fleet**: Ensure your project name shows up in the top header.
2. **Inspect a Plan**: Click any plan node in the 2D Graph or press `Tab` to open the HUD Inspector.
3. **Test Real-Time Sync**: Edit a task checkbox (`- [ ]` to `- [x]`) in one of your `.planning/` files; observe the browser update instantly without reloading.
4. **Choose Your Theme**: Click the theme indicator in the header to select **Wipeout Light/Dark**, **Cyberpunk**, **Tokyo Shinjuku**, or **Architectural Blueprint CAD**.
