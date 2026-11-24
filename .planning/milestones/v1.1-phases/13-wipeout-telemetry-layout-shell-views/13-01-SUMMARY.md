---
phase: 13-wipeout-telemetry-layout-shell-views
plan: 01
subsystem: ui-layout
tags: [wipeout, telemetry, layout, shell, ag-racing, sfx, navigation]
requires:
  - 10-wipeout-theme-design-tokens
  - 11-wipeout-ag-racing-component-primitives
provides:
  - WipeoutTopBar
  - WipeoutNavBars
  - WipeoutLeftSidebar
  - WipeoutBottomBar
affects:
  - packages/web/src/components/wipeout/layout/WipeoutTopBar.tsx
  - packages/web/src/components/wipeout/layout/WipeoutNavBars.tsx
  - packages/web/src/components/wipeout/layout/WipeoutLeftSidebar.tsx
  - packages/web/src/components/wipeout/layout/WipeoutBottomBar.tsx
  - packages/web/src/components/wipeout/index.ts
tech-stack:
  added: []
  patterns:
    - Chamfered cut-corner navigation tabs with active Wipeout red highlight (.wo-cut-box)
    - Monospace industrial telemetry indicators (latency chip, SSE status, packet counter)
    - Procedural audio cues on tab switching, phase selection, and button clicks (telemetry-sound)
    - Corner brackets and monospace boundary accents (TechBorderCorners)
key-files:
  created:
    - packages/web/src/components/wipeout/layout/WipeoutTopBar.tsx
    - packages/web/src/components/wipeout/layout/WipeoutNavBars.tsx
    - packages/web/src/components/wipeout/layout/WipeoutLeftSidebar.tsx
    - packages/web/src/components/wipeout/layout/WipeoutBottomBar.tsx
  modified:
    - packages/web/src/components/wipeout/index.ts
decisions:
  - "Decided to align primary navigation tabs with management views (FLEET OVERVIEW, 2D GRAPH, 3D UNIVERSE, MACRO DAG, KANBAN, GANTT, WORKLOAD, PROJECT TREE) and trigger micro-audio nav cues."
  - "Decided to map Enterprise Modules in Left Sidebar directly to snapshot phases with plan completion counts and active selection styling."
  - "Decided to integrate hotkey hints ([ESC] Recenter, [/] Search, [TAB] HUD, [M] Mute) and live SSE latency readout in WipeoutBottomBar."
metrics:
  duration: 6m
  completed_date: "2026-11-11"
status: complete
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
  plan_head_before: 52ed87d7b3e157aa0a58fa0f0fe9fb07ba25f82c
  plan_head_after: 547af80ba2d134bfb5ea237a67d0f98be12fe9dc
---

# Phase 13 Plan 01: Wipeout Telemetry Layout Shell & Views Summary

Implemented the outer AG-Racing command frame of the Wipeout Enterprise Dashboard matching `sample_themes/wipeout_enterprise_dashboard.html`: Top Bar (LAY-01), Primary & Secondary Navigation Menu Bars (LAY-02), Left Sidebar with Modules and Health cards (LAY-03), and Bottom Industrial Status Bar (LAY-06).

## Key Accomplishments

1. **WipeoutTopBar (`LAY-01`)**:
   - Container `<header>` with crisp sticky border framing.
   - Cleaned BrandIcon mark inside chamfered tag box with `A·G·R·C PROTOCOL ://gsd_viz`.
   - Real-time project title and system console release label `SYSTEM CONSOLE • RELEASE v1.1`.
   - Node latency chip with pulsing status indicator, `CLUSTER: WIPEOUT // AG-RACING` badge, and audio toggle button wired to `toggleSound()`.

2. **WipeoutNavBars (`LAY-02`)**:
   - Primary navigation bar with chamfered `.wo-cut-box` tabs for all primary views (`FLEET OVERVIEW`, `2D GRAPH`, `3D UNIVERSE`, `MACRO DAG`, `KANBAN`, `GANTT`, `WORKLOAD`, `PROJECT TREE`).
   - Active high-contrast red highlight (`.active-cut-box`) with audio feedback on selection.
   - Secondary sub-bar with chamfered `VIEW` badge, active subview label, filter pills, and live telemetry packets counter (`1,477,729 DATA PACKETS LOGGED | AUTO-SYNC 100Hz`).

3. **WipeoutLeftSidebar (`LAY-03`)**:
   - Enterprise Modules card rendering the active snapshot phases with plan counts and active phase selection.
   - Speed Class card displaying milestone progress metrics (`ONLINE` nodes, matrix completion percentage).
   - Runtime Health card with dark industrial theme and pulsing status indicators.

4. **WipeoutBottomBar (`LAY-06`)**:
   - Industrial footer with live SSE status, packet counter, and latency metrics.
   - Controller hotkey quick-legend (`[ESC] Recenter`, `[/] Search`, `[TAB] HUD`, `[M] Mute`).
   - Shoulder button navigation cues (`L1 / R1 CYCLE VIEW`, `L2 TOP`).

5. **Module Exports & Type Verification**:
   - Cleanly exported all layout components and strict TypeScript prop interfaces from `packages/web/src/components/wipeout/index.ts`.
   - Verified 107 test cases passing and production Vite build compiling without errors.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Type Incompatibility] Fixed Milestone and Phase property names**
- **Found during:** Task 3 Vite build verification
- **Issue:** `phase.id` and `milestone.title` were typed as `phase.number` and `milestone.name` in `@gsd-viz/shared`.
- **Fix:** Updated `WipeoutLeftSidebar.tsx` to reference `phase.number` and `milestone.name`.
- **Files modified:** `packages/web/src/components/wipeout/layout/WipeoutLeftSidebar.tsx`
- **Commit:** `547af80`

**2. [Rule 3 - Broken Import Path] Corrected relative import path for ViewModeTabs**
- **Found during:** Task 3 Vite build verification
- **Issue:** `WipeoutNavBars.tsx` imported `../layout/ViewModeTabs.tsx` instead of `../../layout/ViewModeTabs.tsx`.
- **Fix:** Fixed relative path to `../../layout/ViewModeTabs.tsx`.
- **Files modified:** `packages/web/src/components/wipeout/layout/WipeoutNavBars.tsx`
- **Commit:** `547af80`

## Self-Check: PASSED
- [x] WipeoutTopBar.tsx exists and exports cleanly
- [x] WipeoutNavBars.tsx exists and exports cleanly
- [x] WipeoutLeftSidebar.tsx exists and exports cleanly
- [x] WipeoutBottomBar.tsx exists and exports cleanly
- [x] packages/web/src/components/wipeout/index.ts exports all components
- [x] All 107 unit tests pass
- [x] Production Vite build succeeds
