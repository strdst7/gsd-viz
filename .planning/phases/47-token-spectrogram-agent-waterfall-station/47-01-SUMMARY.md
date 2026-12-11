---
phase: 47-token-spectrogram-agent-waterfall-station
plan: 01
subsystem: telemetry-web
tags: [telemetry, waterfall, zustand, sse, saturation, efficiency]
requires:
  - TELEM-04
  - TELEM-06
provides:
  - useTelemetryStore
  - AgentWaterfallSwimlane
  - SaturationEfficiencyMeter
affects:
  - packages/web/src/store/telemetry-store.ts
  - packages/web/src/components/telemetry/AgentWaterfallSwimlane.tsx
  - packages/web/src/components/telemetry/SaturationEfficiencyMeter.tsx
tech-stack:
  added: []
  patterns:
    - Zustand store with Zod schema validation
    - SSE real-time chunk streaming handling
    - Theme corner radius CSS custom property morphology
    - ChamferCard layout integration
key-files:
  created:
    - packages/web/src/store/telemetry-store.ts
    - packages/web/src/components/telemetry/AgentWaterfallSwimlane.tsx
    - packages/web/src/components/telemetry/SaturationEfficiencyMeter.tsx
    - packages/web/test/telemetry-waterfall-store.test.ts
  modified: []
decisions:
  - Validated API payloads against Zod schemas in telemetry-store.ts to protect frontend memory from corrupted data (T-47-01).
  - Capped maximum visible tool spans per turn to 50 in AgentWaterfallSwimlane to prevent DOM explosion (T-47-02).
  - Used ChamferCard and var(--theme-corner-radius) across telemetry components to maintain strict morphology compliance.
status: complete
actuals:
  tokens: 28500
  tasks: 3
  commits: 3
  plan_head_before: 7b4a6d4e77a02aea5ec83ec4202b860e4114983a
  plan_head_after: 725c5f844680359a1821485cf9980c414e190cc4
---

# Phase 47 Plan 01: Token Spectrogram & Agent Waterfall Station Summary

Client-side telemetry Zustand store with SSE real-time event integration, Agent Execution Waterfall Swimlane Gantt timeline component, and Context Window Saturation Warning Meter with Task Efficiency Ratio.

## Delivered Components

### 1. Telemetry Zustand Store (`useTelemetryStore`)
- Manages runs list, selected run ID, active run details, turns, tool call spans, loading, error, and drawer state.
- Exposes `fetchRuns()`, `fetchRunDetail(runId)`, `handleTelemetryChunk(chunk)`, `selectRun(runId)`, and `toggleDrawer()`.
- Calculates context saturation (`computeContextSaturation`) with model limit mapping (Claude 3.5: 200k, Gemini 1.5/2.0: 1M/2M, GPT-4o: 128k) and flags >70% saturation warnings.
- Computes efficiency ratio (`computeEfficiencyRatio`) for tokens per task completed.
- Validates all incoming payloads against `AgentRunSummarySchema`, `AgentRunDetailSchema`, and `AgentTurnTelemetrySchema` (T-47-01 mitigation).

### 2. Agent Execution Waterfall Swimlane (`AgentWaterfallSwimlane`)
- Visualizes sequential agent turns in chronological rows with model badge, duration, token counts, and collapsible controls.
- Renders tool call spans (`run_command`, `read_file`, `write_file`, etc.) with durations in milliseconds and status badges (`success`, `error`, `running`).
- Includes interactive tool details inspection card displaying execution metadata and sanitized error strings (T-47-03 mitigation).
- Implements a 50-tool virtualization cap per turn to prevent DOM node explosion (T-47-02 mitigation).
- Enforces morphological compliance using `var(--theme-corner-radius, 0.25rem)`.

### 3. Context Saturation Warning Meter & Efficiency Ratio (`SaturationEfficiencyMeter`)
- Visual meter showing current context saturation percentage against the model's token ceiling.
- Displays animated warning alert badge (`>70% SATURATED`) when prompt tokens exceed 70% of model window.
- Readout showing tokens per task completed along with estimated USD cost per task.
- Structured with `ChamferCard` using chamfered cut polygon geometry and theme token styling.

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- Automated test suite `packages/web/test/telemetry-waterfall-store.test.ts` passed (9 tests, 2 suites).
- Vite build verification (`packages/web`) succeeded cleanly in 28.22s.

## Self-Check: PASSED
- FOUND: `packages/web/src/store/telemetry-store.ts`
- FOUND: `packages/web/src/components/telemetry/AgentWaterfallSwimlane.tsx`
- FOUND: `packages/web/src/components/telemetry/SaturationEfficiencyMeter.tsx`
- FOUND: `packages/web/test/telemetry-waterfall-store.test.ts`
- FOUND: commit `b5134b3`
- FOUND: commit `0796366`
- FOUND: commit `725c5f8`
