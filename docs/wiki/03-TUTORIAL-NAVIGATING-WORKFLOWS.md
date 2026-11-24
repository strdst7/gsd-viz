# Tutorial: Navigating Workflows & Interactive Views

Learn how to master the 10 view modes in `gsd-viz` to monitor, inspect, and optimize complex project workflows.

---

## 1. Visual Mode Tour

You can switch between view modes using the top navigation bar or keyboard shortcuts:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
graph LR
    Views["'View Modes'"] --> Structural["'Structural / DAG'"]
    Views --> Temporal["'Temporal & Schedule'"]
    Views --> Hierarchical["'Hierarchical'"]
    Views --> Spatial["'Spatial 3D'"]

    Structural --> V1["'2D Graph Canvas'"]
    Structural --> V2["'Macro DAG'"]

    Temporal --> V3["'Gantt Timeline'"]
    Temporal --> V4["'Kanban Board'"]
    Temporal --> V5["'Workload Matrix'"]

    Hierarchical --> V6["'Project Tree'"]
    Hierarchical --> V7["'List View'"]
    Hierarchical --> V8["'Phase Dashboard'"]

    Spatial --> V9["'3D Cosmos Universe'"]

    style Views fill:#0f172a,stroke:#3b82f6,stroke-width:2px,color:#ffffff
    style Structural fill:#1e1e2e,stroke:#6366f1,stroke-width:1px,color:#ffffff
    style Temporal fill:#1e1e2e,stroke:#f59e0b,stroke-width:1px,color:#ffffff
    style Hierarchical fill:#1e1e2e,stroke:#10b981,stroke-width:1px,color:#ffffff
    style Spatial fill:#1e1e2e,stroke:#ec4899,stroke-width:1px,color:#ffffff
```

---

## 2. The 2D Topological DAG

The **2D Graph** view maps your execution plans as nodes connected by directional dependency arrows.

### Screen Reference
<div align="center">
  <img src="sample_screens/knowledge_graph.jpg" alt="Knowledge Graph Preview" width="85%" />
</div>

### Key Interactions
- **Pan & Zoom**: Click and drag empty canvas space to pan; use scroll wheel to zoom in and out.
- **Node Drag-and-Drop**: Click and drag any plan node to position it manually. Coordinates are immediately saved to the SQLite sidecar database (`/api/coordinates`) and preserved across page refreshes.
- **Selecting Nodes**: Clicking a node highlights its upstream prerequisites (inbound lines) and downstream dependents (outbound lines).
- **Inspecting Plans**: Double-clicking or clicking "Inspect" opens the **Plan Inspector HUD** drawer on the right side.

---

## 3. 3D Cosmic Universe View

The **3D Cosmos** mode represents your project as a dynamic stellar system powered by Three.js WebGL:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart TD
    subgraph CelestialStructure ["Planetary Hierarchy"]
        MilestoneCore["'Milestone Supermassive Core'"]
        PhaseSun["'Phase Central Stars (Suns)'"]
        PlanPlanet["'Plan Satellites (Orbiting Planets)'"]
        TaskMoons["'Task Particles / Moons'"]
    end

    MilestoneCore --> PhaseSun
    PhaseSun --> PlanPlanet
    PlanPlanet --> TaskMoons

    style CelestialStructure fill:#080811,stroke:#a855f7,stroke-width:2px,color:#f8fafc
    style MilestoneCore fill:#3b0764,stroke:#c084fc,stroke-width:1px,color:#ffffff
    style PhaseSun fill:#78350f,stroke:#fbbf24,stroke-width:1px,color:#ffffff
    style PlanPlanet fill:#1e3a8a,stroke:#60a5fa,stroke-width:1px,color:#ffffff
    style TaskMoons fill:#064e3b,stroke:#34d399,stroke-width:1px,color:#ffffff
```

### Controls in 3D Space
- **Left Mouse Click + Drag**: Orbit around the galactic camera target.
- **Right Mouse Click + Drag**: Pan the camera laterally through space.
- **Scroll Wheel**: Smooth zoom towards the stellar core.
- **Plan Click**: Smoothly animates the camera to focus on that specific planetary node.

---

## 4. Temporal Views: Gantt, Kanban & Workload

### Gantt Timeline
Visualizes phases across time waves:
- **Bars**: Phase durations calculated from plan task counts.
- **Connectors**: Milestone progression paths.
- **Critical Path Highlighting**: Identifies the sequence of stages that directly control total project turnaround.

<div align="center">
  <img src="sample_screens/Kanban-Swimlanes-1200x702.webp" alt="Kanban Swimlanes" width="80%" />
</div>

### Kanban Board
Divides execution plans into status columns:
- `PENDING`: Plans planned but not started.
- `IN PROGRESS`: Currently active plans being worked on.
- `COMPLETED`: Finished plans with generated summaries and verification criteria.

### Workload Matrix
Highlights resource concentration:
- Shows which execution waves have high plan densities.
- Allows team leads to spot over-parallelization or wave bottlenecks.

---

## 5. Keyboard Navigation & HUD Shortcuts

Boost your workflow productivity with built-in hotkeys:

| Key | Action | Scope |
|-----|--------|-------|
| `Tab` | Toggle **Plan Inspector HUD** Drawer | Global |
| `Cmd + K` or `Ctrl + K` or `/` | Open **Universal Command Palette** | Global |
| `M` | Toggle **Wipeout Sound FX Engine** (Audio On/Off) | Global |
| `Esc` | Close active modals, drawers, or command palette | Global |
| `Space` + Drag | Canvas Pan Mode | 2D Graph |
