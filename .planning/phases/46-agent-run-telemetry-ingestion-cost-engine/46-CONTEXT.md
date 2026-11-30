# Phase 46 Context: Agent Run Telemetry Ingestion & Cost Engine

## Phase Overview
- **Phase Number:** 46
- **Phase Name:** Agent Run Telemetry Ingestion & Cost Engine
- **Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter
- **Goal:** Stream and parse multi-harness agent execution logs into micro-cent financial rollups, tool latency spans, and real-time SSE broadcasts.
- **Requirements Covered:** TELEM-01, TELEM-02, TELEM-03

---

## Decisions Locked

### 1. Model Pricing & Financial Accounting
- **Pricing Configuration:** Configurable JSON pricing matrix with built-in fallbacks across major models (Claude 3.5 Sonnet / 3.7 Sonnet, Gemini 2.0 Flash / 3.0 Pro, GPT-4o, Codex).
- **Pricing Schema:** Supports input tokens, cached/prompt-read input tokens, and completion output tokens per 1M tokens.
- **Financial Precision:** Integer micro-cents (1/10,000th of a cent = $0.000001 USD) to eliminate IEEE-754 floating-point drift over hundreds of turns.

### 2. Log Ingestion & Harness Discovery
- **Multi-Harness Discovery:** Scans known agent run directories:
  - Antigravity / Gemini CLI: `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`
  - Claude Code / OpenCode: local execution logs under `.planning/logs/`, `.planning/runs/`, or project root logs.
- **Streaming Parser:** Line-by-line streaming reader (`readline` / chunked transform) that avoids reading full multi-megabyte log files into Node.js heap at once.
- **File Watching:** Live tailing using `fs.watch` on active log files with debounce, coupled with a startup batch indexer for historical runs.

### 3. Real-Time Streaming & Fastify API
- **SSE Hub Integration:** Extends Fastify SSE Hub with `TELEMETRY_CHUNK_RECEIVED` and `TELEMETRY_RUN_COMPLETED` events.
- **REST Endpoints:**
  - `GET /api/telemetry/runs` — lists detected agent runs with phase/plan association, turn counts, total tokens, and USD cost.
  - `GET /api/telemetry/runs/:id` — detailed turn-by-turn trace, tool call waterfall events, and latency breakdowns.
  - `GET /api/telemetry/pricing` & `PUT /api/telemetry/pricing` — inspect/customize model token pricing rates.
