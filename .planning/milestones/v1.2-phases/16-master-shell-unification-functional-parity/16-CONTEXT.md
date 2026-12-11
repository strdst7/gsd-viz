# Phase 16: Master Shell Unification & Functional Parity - Context & Design Decisions

## 1. Executive Summary

Phase 16 unifies the layout architecture of `gsd-viz`. Previously, `App.tsx` branched between two distinct shells:
1. **Wipeout Shell**: Rendered `WipeoutLayout` (`WipeoutTopBar`, `WipeoutNavBars`, `WipeoutLeftSidebar`, `WipeoutTelemetryCluster`, `WipeoutVesselHud`, `WipeoutBottomBar`).
2. **Standard Multi-Theme Shell**: Rendered standard `Header`, `Sidebar`, `PhaseDashboard`, and `MarkdownDrawer`.

This branching created functional divergence: views such as `FleetOverview` were primarily surfaced in Wipeout, the Plan/Vessel HUD inspector drawer was locked to Wipeout, and telemetry audio controls and bottom status readouts were absent in standard themes.

Phase 16 refactors this into a unified master shell architecture where all functionalities are equally accessible across all themes, while styling, chamfers, brackets, and telemetry readouts adapt gracefully based on the active theme.

---

## 2. Key Architecture & Design Decisions

### Decision 1: Full Navigation Bar at Top of Viewport
- **Choice:** Maintain a unified primary navigation bar (`ViewModeNav`) at the top of the main viewport.
- **Views Supported:**
  - `fleet` (Fleet Overview & Sector Health)
  - `graph` (2D DAG Plan Visualizer)
  - `3d` (3D Spatial Universe)
  - `macro` (Macro Network Topology)
  - `kanban` (Temporal Kanban Board)
  - `gantt` (Critical Path Gantt Timeline)
  - `workload` (Workload Matrix)
  - `tree` (Project Tree View)
  - `list` (Project List View)
- **Theme Adaptation:** In geometric themes (Wipeout, Blueprint CAD, Neon Tokyo), navigation tabs render with geometric cut-boxes, brackets, and upper-case telemetry indicators. In standard themes (Obsidian, Paper, Cyberpunk, Terminal), tabs render with sleek pills and theme border tokens.

### Decision 2: Universal Plan/Vessel HUD Inspector Drawer
- **Choice:** Toggleable sliding right drawer (`PlanInspectorDrawer`).
- **Trigger:** Accessible via keyboard shortcut `[Tab]` or header action button across all themes.
- **Content:** Inspects the active plan: objectives, dependency status, wave metrics, task completion meters, and quick actions (open markdown document, copy slug).
- **Theme Adaptation:** Adapts vector craft wireframe and geometric brackets for Wipeout, precision technical callouts for Blueprint CAD, cyber glow for Neon Tokyo, and clean card containers for standard themes.

### Decision 3: Unified Bottom Telemetry Strip
- **Choice:** Global bottom status strip (`BottomTelemetryBar`) mounted across all themes.
- **Telemetry Indicators:**
  - SSE Stream Connection Status (`CONNECTED` / `RECONNECTING` / `OFFLINE` with status beacon)
  - Event packet counter and latency readout
  - Active theme badge and UX mode indicator (`Operate` / `Read`)
  - Web Audio sound indicator with mute/unmute toggle (`[M]`)
  - Global hotkey hints (`[Tab] Plan HUD`, `[Cmd/Ctrl+K] Search`, `[/] Palette`, `[M] Audio`)

### Decision 4: Single Master Layout in `App.tsx`
- **Choice:** Eliminate the `if (activeTheme === 'wipeout'...)` conditional branch in `App.tsx`.
- **Structure:**
  ```tsx
  <MasterLayout>
    <Header />
    <div className="flex flex-1 overflow-hidden relative">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <ViewModeNav activeView={activeView} onViewChange={setActiveView} />
        <MainViewport activeView={activeView} />
      </main>
      <PlanInspectorDrawer isOpen={isHudOpen} onClose={() => setIsHudOpen(false)} />
      <MarkdownDrawer />
    </div>
    <BottomTelemetryBar onToggleHud={() => setIsHudOpen(prev => !prev)} />
  </MasterLayout>
  ```
- All themes operate through this master shell, leveraging CSS variables (`--theme-clip-cut`, `--border-subtle`, `--bg-canvas`, etc.) and theme tokens.

---

## 3. Verification Criteria
- `SHL-01`: Single `App.tsx` rendering without layout fork.
- `SHL-02`: All 9 view modes accessible and operational across every theme.
- `SHL-03`: `[Tab]` opens and closes the Plan Inspector in all themes.
- `SHL-04`: Bottom telemetry strip displays real SSE state, latency, and audio mute toggle across all themes.
- `SHL-05`: Workspace scan trigger accessible in header across all themes.
- Zero regressions in existing test suite.
