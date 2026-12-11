---
phase: 47-token-spectrogram-agent-waterfall-station
plan: 02
subsystem: telemetry
tags:
  - telemetry
  - spectrogram
  - canvas-2d
  - agent-drawer
  - morphology-compliance
status: complete
requires:
  - 47-01
provides:
  - TELEM-05
  - TELEM-06
affects:
  - packages/web/src/components/telemetry/TokenSpectrogramCanvas.tsx
  - packages/web/src/components/telemetry/AgentTelemetryDrawer.tsx
  - packages/web/src/components/layout/BottomTelemetryBar.tsx
  - packages/web/src/components/layout/MasterLayout.tsx
  - packages/web/test/telemetry-spectrogram-drawer.test.ts
  - packages/web/test/theme-invariants.test.ts
tech-stack:
  added: []
  patterns:
    - HTML5 Canvas 2D with devicePixelRatio scaling and theme CSS variable ramp
    - Level-of-Detail (LOD) time bucketing for high-turn agent execution runs
    - Universal drawer station mounting via zustand telemetry store
decisions:
  - "Canvas 2D Spectrogram: extract theme accent RGB dynamically from CSS variables (--color-primary, --accent-primary) with fallback, mapping density to alpha gradients."
  - "LOD Bucketing: automatically group turns into aggregate buckets when turn count exceeds horizontal pixel density, preserving full metrics (tokens, cached, cost, tools)."
  - "Drawer Architecture: right-docked sliding drawer housing Spectrogram, Waterfall Swimlane, and Saturation Efficiency Meter with Esc shortcut."
  - "Zero Hardcoded Radius: bind all card and button geometry to var(--theme-corner-radius) and enforce via automated AST invariant tests."
metrics:
  duration: 7m
  completed_date: "2026-11-30"
actuals:
  tokens: 28000
  tasks: 3
  commits: 3
  plan_head_before: 227e28b8cf451480f7aa9586144e5903b41e64ff
  plan_head_after: f6ded5e3b5df56f71a938c628e93aa5b6ceaa739
---

# Phase 47 Plan 02: Token Spectrogram & Agent Waterfall Station Summary

Interactive Canvas 2D Token/Cost Spectrogram density heatmap and expandable right-side Agent Telemetry Drawer integrated into MasterLayout and BottomTelemetryBar with 100% theme morphology compliance.

## Key Deliverables

1. **TokenSpectrogramCanvas (`packages/web/src/components/telemetry/TokenSpectrogramCanvas.tsx`)**:
   - HTML5 Canvas 2D matrix rendering with `window.devicePixelRatio` scaling for crisp 60 FPS visual rendering.
   - Level-of-Detail (LOD) bucketing algorithm that dynamically clusters turn series into density columns when turn volume exceeds viewport resolution.
   - Dynamic theme color ramp extraction from CSS variables (`--color-primary`, `--accent-primary`), rendering intensity gradients matching the active UI theme.
   - Interactive hover hit-testing with floating HUD tooltip displaying turn index, duration, prompt/cached/completion token breakdowns, and micro-cent USD costs.
   - View mode toggle between Token Density and Cost Density ($ USD).

2. **AgentTelemetryDrawer (`packages/web/src/components/telemetry/AgentTelemetryDrawer.tsx`)**:
   - Slide-out station drawer mounted on the right boundary of the viewport.
   - Agent run selector dropdown with live streaming indicator badge, harness tag, and cost readouts.
   - Tabbed workspace switcher:
     - *Spectrogram Density*: embeds `TokenSpectrogramCanvas` and token overview strip.
     - *Execution Waterfall*: embeds `AgentWaterfallSwimlane`.
     - *Saturation & Models*: embeds `SaturationEfficiencyMeter` and models breakdown list.
   - Full keyboard accessibility (Esc to close) with audio synthesis sound effects (`playTelemetrySound('click')`).

3. **Universal Shell Integration & Morphological Compliance**:
   - **BottomTelemetryBar**: added agent telemetry station trigger button with live cost pill, plus context saturation warning pill (>70% saturation).
   - **MasterLayout**: mounted `AgentTelemetryDrawer` connected to the telemetry store state.
   - **Theme Invariants Scanner**: updated `packages/web/test/theme-invariants.test.ts` to audit all Phase 47 components, ensuring zero hardcoded Tailwind radius classes and strict `var(--theme-corner-radius)` adherence.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed hardcoded `rounded` class from `AgentWaterfallSwimlane.tsx`**
- **Found during:** Task 3 theme invariant scanning.
- **Issue:** Span popover status badge contained hardcoded `rounded` Tailwind utility class, failing theme invariant audit.
- **Fix:** Replaced with `style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}`.
- **Files modified:** `packages/web/src/components/telemetry/AgentWaterfallSwimlane.tsx`
- **Commit:** `f6ded5e`

## Verification Results

1. `node --import tsx --test packages/web/test/telemetry-spectrogram-drawer.test.ts` passed (7/7 tests).
2. `node --import tsx --test packages/web/test/theme-invariants.test.ts` passed (2/2 tests, zero violations).
3. `node --import tsx --test packages/web/test/telemetry-waterfall-store.test.ts` passed (9/9 tests).
4. `npx vite build packages/web` passed and produced production bundle cleanly.

## Self-Check: PASSED
- [x] `packages/web/src/components/telemetry/TokenSpectrogramCanvas.tsx` exists and verified.
- [x] `packages/web/src/components/telemetry/AgentTelemetryDrawer.tsx` exists and verified.
- [x] `packages/web/src/components/layout/BottomTelemetryBar.tsx` updated and verified.
- [x] `packages/web/src/components/layout/MasterLayout.tsx` updated and verified.
- [x] Commits `66a2d9c`, `7fdc50d`, `f6ded5e` exist in git history.
