---
phase: 11-wipeout-ag-racing-component-primitives
plan: 02
subsystem: ui
tags:
  - wipeout
  - design-system
  - components
  - web-audio
  - telemetry
  - unit-tests
status: complete
requires:
  - 11-01
provides:
  - WIP-02 (DottedMeter, DashedProgressBar)
  - WIP-03 (telemetry-sound.ts zero-dependency audio synthesizer)
affects:
  - packages/web/src/components/wipeout/
  - packages/web/test/
tech-stack:
  added:
    - Web Audio API procedural synthesis
  patterns:
    - Dot matrix radial gradient mask progress indicator
    - Discrete mechanical dash telemetry meter with glow
    - Zero-dependency procedural micro-cues (sine, triangle, sawtooth)
key-files:
  created:
    - packages/web/src/components/wipeout/DottedMeter.tsx
    - packages/web/src/components/wipeout/DashedProgressBar.tsx
    - packages/web/src/components/wipeout/telemetry-sound.ts
  modified:
    - packages/web/src/components/wipeout/index.ts
    - packages/web/test/wipeout-primitives.test.ts
decisions:
  - "Default telemetry audio synthesizer to disabled/silent state to strictly honor browser autoplay policies and prevent unsolicited playback (T-11-04)"
  - "Use procedural Web Audio API with exponential ramp downs for micro-cues (click, nav, alert, pass, error) to maintain 0 kB asset weight and prevent audio popping"
metrics:
  duration: 4m
  completed_date: "2026-11-11"
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
  plan_head_before: 1e36c2004245ad2b492929e79f323c347f87ebce
  plan_head_after: e73340f11181f084ba4c814aa75086ee73be742c
---

# Phase 11 Plan 02: Telemetry Meters, Web Audio Synthesizer & Test Suite Summary

Implemented telemetry progress meters (`DottedMeter`, `DashedProgressBar`), a zero-dependency Web Audio API procedural telemetry sound synthesizer (`telemetry-sound.ts`), and a comprehensive automated unit test suite (`packages/web/test/wipeout-primitives.test.ts`) covering all requirements of Phase 11 (WIP-01, WIP-02, WIP-03).

## Key Deliverables

1. **`DottedMeter.tsx`**
   - High-density dot matrix progress gauge sourced from `.dot-matrix` in `sample_themes/wipeout_enterprise_dashboard.html`.
   - Continuous progress using radial-gradient background dots (`radial-gradient(circle, ...)`) layered with active fill percentage and optional percentage text.
   - Built-in bounds clamping (0 to max) and ARIA accessibility roles (`role="progressbar"`).

2. **`DashedProgressBar.tsx`**
   - Segmented mechanical dash gauge sourced from the Speed Pads / Acceleration Pads HUD in `sample_themes/wipeout_enterprise_dashboard.html`.
   - Discrete segments configured via `segments` count or `percentage` with active glow effect (`boxShadow: 0 0 8px <color>`) and optional skew angle.

3. **`telemetry-sound.ts`**
   - Procedural Web Audio API sound synthesizer with zero external media files (0 kB network payload).
   - Micro-cues for UI feedback: `'click'`, `'hover'`, `'nav'`, `'alert'`, `'pass'`, and `'error'` waveforms (sine, triangle, sawtooth) with exponential gain ramps to eliminate popping.
   - Guardrails: Autoplay policy compliance, lazy initialization on user gesture, silent error suppression in non-browser / server environments, and explicit toggle controls.

4. **Automated Test Suite (`packages/web/test/wipeout-primitives.test.ts`)**
   - 15 unit tests across 7 test suites validating CSS tokens, structural geometry classes, `WipeoutCutBox` variants, `HudBrackets`, `TechBorderCorners`, `DottedMeter`, `DashedProgressBar`, and `telemetry-sound.ts`.
   - Verification suite passed cleanly with 107 tests passing across the entire web workspace.

## Deviations from Plan

None - plan executed exactly as specified.

## Threat Model Mitigations Handled

- **T-11-03 (Audio DoS / Node Leaks):** Short oscillator decay durations (under 100ms) with automatic node disconnection via cleanup timeouts.
- **T-11-04 (Autoplay / EoP):** Synthesizer defaults to disabled/silent; AudioContext instantiated lazily with suspended state recovery; non-browser environments handled cleanly.

## Self-Check: PASSED
- FOUND: packages/web/src/components/wipeout/DottedMeter.tsx
- FOUND: packages/web/src/components/wipeout/DashedProgressBar.tsx
- FOUND: packages/web/src/components/wipeout/telemetry-sound.ts
- FOUND: packages/web/test/wipeout-primitives.test.ts
- FOUND: commit d4b851d (Task 1)
- FOUND: commit 76a6cc8 (Task 2)
- FOUND: commit e73340f (Task 3)
