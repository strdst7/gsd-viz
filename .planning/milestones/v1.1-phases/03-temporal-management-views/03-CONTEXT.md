# Phase 3: Temporal Management Views — Context & Decisions

**Phase:** 3
**Mode:** mvp
**Goal:** Deliver time-oriented and resource-oriented operational views including an interactive multi-lane Kanban board, a critical path PERT/CPM Gantt chart, and workload allocation matrix.
**Requirements:** VIEW-01, VIEW-02, VIEW-03, VIEW-04
**Created:** 2026-11-10

## Decisions Locked

### 1. Interactive Multi-Lane Kanban Board (`@dnd-kit/react` in `packages/web`)
- **Package Selection:** Use modern `@dnd-kit/react` with accessible pointer/keyboard sensors, smooth drop animations, and zero React 19 peer-dependency warnings.
- **Swimlane Grouping Modes:**
  - Group by Phase Status: Planned, In Progress, Blocked, Completed.
  - Group by Plan Wave: Sequential execution waves (`Wave 1`, `Wave 2`, `Wave 3`...).
  - Group by Task Lifecycle: Pending vs Done.
- **Card Affordances:** Render plan cards displaying plan ID, title, wave badge, requirement tags, and progress bar with click-to-open drawer.
- **Read-Only / Simulation Dragging:** Dragging cards across columns simulates state transitions locally in the UI store without modifying on-disk markdown files (preserves the non-destructive contract).

### 2. Critical Path PERT/CPM Gantt Chart & Project Timeline
- **Scheduling Calculation:** Implement Program Evaluation and Review Technique (PERT) and Critical Path Method (CPM) algorithms in `packages/web/src/components/temporal/cpm.ts`:
  - Calculate Early Start (ES), Early Finish (EF), Late Start (LS), Late Finish (LF), and Total Float (Slack).
  - Identify zero-slack plans as the **Critical Path** and render them with high-contrast amber/rose outlines.
- **Gantt Visualization:** Horizontal timeline scale with wave intervals, task bars, dependency connection lines, milestone markers, and today/current progress indicator line.

### 3. Workload & Subagent Allocation Matrix
- **Matrix Layout:** Grid mapping active subagents (`gsd-executor`, `gsd-planner`, `gsd-verifier`, `gsd-project-researcher`) and workstreams along the Y-axis vs Execution Waves / Phases along the X-axis.
- **Allocation Density:** Display active task count, estimated duration, and load distribution with warning indicators for over-allocated execution waves.

### 4. Navigation & Global View Tabs
- Add a top-level View Mode Switcher in the main application shell:
  - `Grid View` (Phase plan cards)
  - `2D Graph` (React Flow DAG)
  - `Kanban` (Multi-lane drag-and-drop board)
  - `Gantt` (Critical path timeline)
  - `Workload` (Agent allocation matrix)
