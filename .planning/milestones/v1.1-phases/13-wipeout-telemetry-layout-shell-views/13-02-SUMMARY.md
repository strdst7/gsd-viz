---
phase: 13-wipeout-telemetry-layout-shell-views
plan: 02
subsystem: ui-layout
tags: [wipeout, telemetry, layout, shell, ag-racing, hud, vessel, automated-tests]
requires:
  - 13-01
provides:
  - WipeoutTelemetryCluster
  - WipeoutVesselHud
  - WipeoutLayout
  - App.tsx theme-conditional layout switching
  - Automated test suite (wipeout-layout.test.ts)
affects:
  - packages/web/src/components/wipeout/layout/WipeoutTelemetryCluster.tsx
  - packages/web/src/components/wipeout/layout/WipeoutVesselHud.tsx
  - packages/web/src/components/wipeout/layout/WipeoutLayout.tsx
  - packages/web/src/components/wipeout/index.ts
  - packages/web/src/App.tsx
  - packages/web/test/wipeout-layout.test.ts
tech-stack:
  added: []
  patterns:
    - 3-card telemetry cluster with Objective Speed (DottedMeter), Pass Bonus (medal), and Acceleration Pads (DashedProgressBar)
    - Dynamic vector craft wireframe SVG HUD with system gauges (Speed, Handling, Throughput, Integrity)
    - Theme-conditional mounting in App.tsx preserving SSE event listeners, store instances, and command palette
    - Hotkey orchestration ([TAB] HUD, [/] Search, [M] Mute) inside WipeoutLayout
key-files:
  created:
    - packages/web/src/components/wipeout/layout/WipeoutTelemetryCluster.tsx
    - packages/web/src/components/wipeout/layout/WipeoutVesselHud.tsx
    - packages/web/src/components/wipeout/layout/WipeoutLayout.tsx
    - packages/web/test/wipeout-layout.test.ts
  modified:
    - packages/web/src/components/wipeout/index.ts
    - packages/web/src/App.tsx
    - packages/web/src/components/graph/GraphCanvas.tsx
    - packages/web/src/index.css
    - packages/web/src/store/project-store.ts
decisions:
  - "Decided to wrap specialized canvas views inside high-contrast HUD brackets within WipeoutTelemetryCluster when activeView switches away from grid overview."
  - "Decided to implement pure SVG vector craft wireframe in WipeoutVesselHud with dynamic accent colors and system gauges representing plan metrics."
  - "Decided to switch App.tsx layout to WipeoutLayout when activeTheme === 'wipeout' without unmounting SSE hooks or resetting project stores."
  - "Moved @xyflow/react css import to index.css and guarded snapshot.state in project-store to ensure clean Node SSR testing."
metrics:
  duration: 8m
  completed_date: "2026-11-11"
status: complete
actuals:
  tokens: 46000
  tasks: 3
  commits: 3
  plan_head_before: dbb3eca
  plan_head_after: 03cd981
---

# Phase 13 Plan 02: Wipeout Telemetry Layout Shell & Views Summary

## Executive Summary

Plan 13-02 delivers the complete Wipeout Enterprise Telemetry shell assembly, middle telemetry workspace cluster (LAY-04), pop-out right vessel HUD inspector (LAY-05), seamless theme-conditional mounting in `App.tsx`, and an end-to-end automated layout test suite in `packages/web/test/wipeout-layout.test.ts` covering requirements LAY-01 through LAY-06 with 100% test pass rates and zero regressions.

## Key Changes

1. **WipeoutTelemetryCluster Component (LAY-04)**:
   - 3 top KPI cards:
     - `■ OBJECTIVE SPEED`: Uses `DottedMeter` to display plan completion velocity in KPH.
     - `■ PASS BONUS RATING`: Displays circular green medal (`#0d8744`) and verified task ratio.
     - `■ ACCELERATION PADS`: Uses `DashedProgressBar` mechanical dashes indicating active phase triggers.
   - Interactive leaderboard data table with live filter query, position ranks, status pills, and plan document opening.
   - Seamless specialized view rendering (`GraphCanvas`, `SpatialUniverseView`, `MacroGraphCanvas`, `KanbanBoard`, `GanttChart`, `WorkloadMatrix`, `ProjectTreeView`, `ProjectListView`) enclosed in authentic Wipeout `.hud-brackets`.

2. **WipeoutVesselHud Component (LAY-05)**:
   - Dynamic SVG hover craft wireframe graphic with cockpit canopy, racing decals, exhaust pulse, and targeting crosshairs.
   - Subagent / team livery assignment badge (e.g. `FEISAR AERO-SPACE`, `AG SYSTEMS TOKYO`).
   - 4 System specification gauges: Speed Class, Stability & Handling, Node Throughput / IOPS, and Cluster Integrity (Shield).
   - Action command buttons (`ENGAGE BOOST`, `DIAGNOSTICS`) wired to open plan markdown AST documents.
   - 2048 Event Directive card highlighting active wave goals.

3. **WipeoutLayout & App.tsx Integration (LAY-01..06)**:
   - Complete grid/flexbox viewport unifying `WipeoutTopBar`, `WipeoutNavBars`, `WipeoutLeftSidebar`, `WipeoutTelemetryCluster`, `WipeoutVesselHud`, and `WipeoutBottomBar`.
   - Global keyboard shortcuts: `[TAB]` toggles vessel HUD, `[/]` opens command palette, `[M]` toggles procedural Web Audio telemetry sounds.
   - Theme-conditional activation in `App.tsx` when `activeTheme === 'wipeout'`, maintaining full state parity with standard view modes, drawer state, and SSE connections.

4. **Automated Layout Test Suite (LAY-01..06)**:
   - `packages/web/test/wipeout-layout.test.ts` validates all 6 layout requirements:
     - LAY-01: Header console branding, protocol badge, release badge, latency readout, audio toggle.
     - LAY-02: Chamfered navigation tabs, active view highlight, sub-bar packet counter.
     - LAY-03: Left sidebar modules list, milestone speed class, runtime health operational pulse.
     - LAY-04: Top 3 KPI cards, dotted meter, medal badge, mechanical dashed progress, leaderboard, specialized view rendering.
     - LAY-05: Vessel HUD wireframe SVG, system gauges, livery badge, diagnostics action buttons.
     - LAY-06: Bottom status bar connection state, packet counter, latency readout, hotkey legend.
     - Layout Shell: Root container attributes and unified component tree assembly.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Optional chaining on snapshot.state in project-store**
- **Found during:** Task 3 test execution
- **Issue:** `setSnapshot` accessed `snapshot.state.activePhase` without optional chaining, failing if a snapshot object had no state property.
- **Fix:** Added `snapshot.state?.activePhase` check.
- **Files modified:** `packages/web/src/store/project-store.ts`
- **Commit:** `03cd981`

**2. [Rule 3 - Blocking Issue] Moved @xyflow/react CSS import to index.css**
- **Found during:** Task 3 test execution
- **Issue:** Node test runner threw `ERR_UNKNOWN_FILE_EXTENSION` when importing `.css` inside `GraphCanvas.tsx`.
- **Fix:** Moved `@import "@xyflow/react/dist/style.css";` to `packages/web/src/index.css` alongside Tailwind imports.
- **Files modified:** `packages/web/src/components/graph/GraphCanvas.tsx`, `packages/web/src/index.css`
- **Commit:** `03cd981`

## Verification Results

- `packages/web/test/wipeout-layout.test.ts`: 8 test suites, 8 tests, 100% passed.
- Entire web workspace test suite (`npm test`): 115 tests across 34 suites passed, 0 failures.
- TypeScript compilation and Vite build (`npm run build`): Clean build, zero type errors.

## Self-Check: PASSED
- Created files verified:
  - FOUND: `packages/web/src/components/wipeout/layout/WipeoutTelemetryCluster.tsx`
  - FOUND: `packages/web/src/components/wipeout/layout/WipeoutVesselHud.tsx`
  - FOUND: `packages/web/src/components/wipeout/layout/WipeoutLayout.tsx`
  - FOUND: `packages/web/test/wipeout-layout.test.ts`
- Commits verified:
  - FOUND: `5a8f8ac` (feat: build WipeoutTelemetryCluster and WipeoutVesselHud components)
  - FOUND: `86fa717` (feat: assemble WipeoutLayout shell and wire into App.tsx)
  - FOUND: `03cd981` (test: build automated test suite for WipeoutLayout)
