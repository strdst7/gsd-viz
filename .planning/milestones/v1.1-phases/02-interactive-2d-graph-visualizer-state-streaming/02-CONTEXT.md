# Phase 2: Interactive 2D Graph Visualizer & State Streaming — Context & Decisions

**Phase:** 2
**Mode:** mvp
**Goal:** Provide an interactive 2D node-based DAG of project execution plans with live debounced filesystem synchronization and differential state updates.
**Requirements:** STREAM-02, STREAM-03, GRAPH2D-01, GRAPH2D-02, GRAPH2D-04
**Created:** 2026-11-10

## Decisions Locked

### 1. Watcher Engine & State Ratchet (`packages/server`)
- **Chokidar v4 Config:** Monitor `.planning/` excluding transient/git files with a 75ms sliding-window debounce capped at 250ms to absorb rapid LLM write bursts.
- **State Ratchet Differential Hashing:** Compute SHA-256 hashes per document section (frontmatter, tasks, requirements). Emit granular SSE event types (`file:changed`, `plan:updated`, `phase:updated`) only when section hashes differ, avoiding full graph re-computations.
- **Reconnect Buffer Integration:** Push deltas directly into the Phase 1 monotonic SSE hub ring buffer so disconnected clients replaying missed event IDs receive state changes seamlessly.

### 2. Interactive 2D Graph Canvas (`@xyflow/react` in `packages/web`)
- **Canvas Engine:** `@xyflow/react` (React Flow v12) for custom interactive DOM cards with high visual fidelity and sub-second drag latency.
- **Node Anatomy:** Custom Plan Node rendering plan title, phase pill, wave number badge, task count progress ring/bar, and status indicator (`completed`, `in-progress`, `planned`, `blocked`).
- **Edge Architecture:** Bezier/SmoothStep directed edges indicating wave dependencies (`depends_on`), animated when parent plan is in-progress.
- **Dagre Auto-Layout:** Configured top-to-bottom (`TB`) or left-to-right (`LR`) hierarchical layout engine with manual drag repositioning preserved in component state.

### 3. Drawer & Inspection Linkage
- Clicking any Plan or Phase node in the 2D canvas selects the node and immediately triggers the slide-over Markdown Preview Drawer focused on that document with active section highlighting.

## Scope Boundaries
- Macro graph scaling (>250 nodes) with AntV G6 WebGL is deferred to Phase 4.
- Kanban boards and Gantt charts are deferred to Phase 3.
