# Phase 4: High-Density Macro Exploration & Search — Context & Decisions

**Phase:** 4
**Mode:** mvp
**Goal:** Enable rapid keyboard-driven navigation and macroscopic project visualization for large-scale repositories via AntV G6, global command palette, and structured tree/list views.
**Requirements:** GRAPH2D-03, UI-03, VIEW-05
**Created:** 2026-11-10

## Decisions Locked

### 1. AntV G6 High-Density Macro DAG (`@antv/g6` in `packages/web`)
- **Engine Selection:** AntV G6 v5 (`@antv/g6`) rendering via Canvas/WebGL for macro project exploration when projects scale beyond 250+ nodes.
- **Topology:** Render the full project graph across all Milestones, Phases, Plans, and Wave edges in a single bird's-eye canvas.
- **Auto-Switching & Hybrid Threshold:**
  - Standard React Flow (`@xyflow/react`) remains the default for single-phase drill-downs (<150 nodes).
  - A "Macro Project Graph" toggle in the header/view switcher activates the AntV G6 canvas for whole-project topological navigation.
- **Interaction:** Smooth zoom/pan at 60fps, lasso zoom, minimap, and click-node selection linked directly to the slide-over markdown drawer.

### 2. Global `Cmd+K` / `Ctrl+K` Command Palette
- **Keyboard Shortcut:** `Cmd+K` (macOS) and `Ctrl+K` (Windows/Linux), plus clickable search trigger button in the top navigation header.
- **Searchable Entities:**
  - Phases: jump to Phase and focus dashboard.
  - Plans: jump to Plan and open preview drawer.
  - Tasks: search task descriptions and jump to parent plan.
  - Requirements: search atomic REQ-IDs and view status.
  - Documents: quick-open `ROADMAP.md`, `STATE.md`, `PROJECT.md`, `REQUIREMENTS.md`.
- **Keyboard Navigation:** Arrow keys up/down, Enter to select, Escape to close, fuzzy matching on titles, IDs, and tags.

### 3. Hierarchical Tree View & Filterable List View
- **Hierarchical Tree View:** Collapsible tree structure (`Milestone` → `Phase` → `Plan` → `Task`) with expand/collapse-all controls, completion checkboxes, and status pills.
- **Searchable List View:** Dense tabular list with faceted filter chips (Status: all, planned, in-progress, completed, blocked; Wave: 1..N; Phase: 1..N), sortable columns (ID, Title, Status, Tasks, Wave), and quick drawer trigger.
