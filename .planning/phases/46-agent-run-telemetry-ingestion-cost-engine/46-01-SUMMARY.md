---
phase: 46-agent-run-telemetry-ingestion-cost-engine
plan: 01
subsystem: telemetry
tags: [telemetry, pricing, jsonl, streaming, parser, microcents]
requires: []
provides:
  - shared-telemetry-schemas
  - telemetry-pricing-service
  - telemetry-log-parser
affects:
  - packages/shared
  - packages/server
tech-stack:
  added: []
  patterns:
    - integer-micro-cents-arithmetic
    - node-readline-jsonl-streaming
key-files:
  created:
    - packages/shared/src/types/telemetry.ts
    - packages/server/src/services/telemetry-pricing.ts
    - packages/server/src/services/telemetry-log-parser.ts
    - packages/server/test/telemetry-log-parser.test.ts
  modified:
    - packages/shared/src/types.ts
    - packages/shared/src/index.ts
decisions:
  - "Use integer micro-cents (1/1,000,000 USD) for token pricing calculation to prevent floating point rounding drift"
  - "Line-by-line streaming JSONL parsing with node:readline to bound memory consumption under 10MB per line"
  - "Silent recovery on truncated trailing JSONL lines during mid-write execution"
status: complete
actuals:
  tokens: 45000
  tasks: 2
  commits: 2
---

# Phase 46 Plan 01: Agent Run Telemetry Ingestion & Cost Engine Summary

Streaming JSONL log parser with multi-harness adapter and integer micro-cents pricing engine across Claude, Gemini, and GPT-4o models.

## Accomplishments

1. **Shared Telemetry Domain Schemas (`packages/shared/src/types/telemetry.ts`)**:
   - Defined Zod schemas and TypeScript types for `ModelPricingRateSchema`, `ModelPricingConfigSchema`, `AgentHarnessTypeSchema`, `AgentToolCallSpanSchema`, `AgentTurnTelemetrySchema`, `AgentRunSummarySchema`, `AgentRunDetailSchema`, and `TelemetryPricingResponseSchema`.
   - Re-exported all telemetry models from `@gsd-viz/shared`.

2. **Integer Micro-Cent Pricing Engine (`packages/server/src/services/telemetry-pricing.ts`)**:
   - Implemented `TelemetryPricingService` using BigInt integer arithmetic with micro-cents ($0.000001 USD per micro-cent).
   - Pre-configured pricing matrix for `claude-3-5-sonnet`, `claude-3-7-sonnet`, `gemini-2-0-flash`, `gemini-1-5-pro`/`gemini-2-5-pro`/`gemini-3-0-pro`, `gpt-4o`, and `codex`.
   - Zero float rounding drift over 10,000 turn accumulations.
   - Verified alias normalization (`claude-3-5-sonnet-20241022` -> `claude-3-5-sonnet`) and custom pricing input validation.

3. **Streaming JSONL Log Parser (`packages/server/src/services/telemetry-log-parser.ts`)**:
   - Implemented `TelemetryLogParser` using `node:readline` line-by-line streaming without buffering large logs into memory.
   - Built harness detection and adapters for Antigravity, Claude Code, OpenCode, and Codex.
   - Built error-recovery parsing that gracefully tolerates truncated trailing lines resulting from active writes.
   - Extracted tool spans with start/end duration calculation, turn token metrics, and running cost totals.

## Verification

- Ran automated unit tests covering pricing resolution, micro-cent precision, zero-drift accumulation, Antigravity logs, Claude logs, and truncated line recovery.
- Re-built `@gsd-viz/shared` cleanly.
- `8 passing, 0 failing`.

## Deviations from Plan

None - executed cleanly according to the plan specifications.

## Self-Check: PASSED
- [x] packages/shared/src/types/telemetry.ts exists
- [x] packages/server/src/services/telemetry-pricing.ts exists
- [x] packages/server/src/services/telemetry-log-parser.ts exists
- [x] packages/server/test/telemetry-log-parser.test.ts exists
- [x] Commit bf553e9 verified
- [x] Commit 686441e verified
