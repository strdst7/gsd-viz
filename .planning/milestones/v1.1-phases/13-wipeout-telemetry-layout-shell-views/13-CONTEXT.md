# Phase 13: Wipeout Telemetry Layout Shell & Views — Context

## Implementation Decisions

### 1. Structure and Spec Alignment (LAY-01 through LAY-06)
Phase 13 composes the primitives built in Phase 10 & 11 into the complete Wipeout Enterprise Dashboard specified by the user from `sample_themes/wipeout_enterprise_dashboard.html`:

1. **Top Bar (`LAY-01`)**:
   - `NEXUS//ENTERPRISE` area: Project name from active workspace.
   - `A·G·R·C PROTOCOL`: `://gsd_viz` protocol indicator with cleaned SVG brand logo `<BrandIcon variant="mark" size={24} />`.
   - `GLOBAL FLEET TELEMETRY`: Active Management View name (e.g. `2D DEPENDENCY DAG`, `FLEET OVERVIEW`, `KANBAN MATRIX`).
   - `SYSTEM CONSOLE • RELEASE v4.08`: `GSD VISUALIZER • RELEASE v1.1`.
   - `NODE LATENCY`: Real-time SSE connection indicator & latency chip.
   - `CLUSTER: EU-CENTRAL-01`: Current theme name badge (e.g. `CLUSTER: WIPEOUT // AG-RACING`).
   - Toggle UI SFX icon: Audio feedback toggle + Notifications drawer icon.

2. **Primary Menu Bar & Secondary Sub-Menu Bar (`LAY-02`)**:
   - Primary Menu Bar: Grouped management navigation:
     - `FLEET OVERVIEW` (Multi-project hub view)
     - `2D GRAPH` (React Flow Plan DAG)
     - `3D UNIVERSE` (WebGL Spatial Cosmos)
     - `MACRO DAG` (AntV G6 Whole Project)
     - `KANBAN` (Temporal management)
     - `GANTT` (CPM Critical Path)
     - `ANALYTICS` (Graph Anomaly & Centrality)
   - Secondary Sub-Menu Bar: Contextual filter bar (`VIEW`, `FILTER WAVES`, `CAMPAIGN GRID`, `ALL UNITS`, `EXPANDED`).

3. **Left Sidebar (`LAY-03`)**:
   - `ENTERPRISE MODULES`: Interactive phases list with status chips (`01`, `02`, ..., `10`) and plan counts. Clicking updates selected phase in the middle area.
   - `SPEED CLASS`: Current milestone details (`v1.1 Multi-Repo Hub`), total plan progress, and completion percentage.
   - `RUNTIME HEALTH`: Live GSD execution status, wave progression, and anomaly counters.

4. **Middle Area Telemetry Cluster (`LAY-04`)**:
   - `OBJECTIVE SPEED`: Currently selected Phase's Plans list with Wipeout `<DottedMeter />` progress meters.
   - `PASS BONUS RATING`: Currently selected Phase's Tasks checklist with active completion checks.
   - `ACCELERATION PADS`: Currently selected Phase's Progress with segmented `<DashedProgressBar />`.
   - `2048 EVENT DIRECTIVE`: Live running phase execution summary feed and telemetry directive log.

5. **Pop-out Right Sidebar (`LAY-05`)**:
   - `VESSEL TELEMETRY HUD`: Collapsible drawer containing node/plan inspector, plan metadata, AST raw markdown preview, and sidecar team annotations.

6. **Bottom Bar (`LAY-06`)**:
   - Industrial telemetry status strip: live file watcher event counter, connected SSE stream state, latency ping, and hotkey quick-legend (`[ESC] Recenter`, `[/] Search`, `[TAB] HUD`, `[M] Mute`).

### 2. Integration with App & Views
- `WipeoutLayout.tsx` operates as a dedicated visual shell active when `theme === 'wipeout'`.
- Supports seamless view swapping into the middle area when navigating to 2D Graph, 3D Cosmos, Kanban, or Gantt while retaining the Wipeout top/sidebars.
- Audio cues triggered on menu clicks, phase selection, and drawer toggle via `playTelemetrySound()`.
