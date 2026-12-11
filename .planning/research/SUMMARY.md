# Project Research Summary

**Project:** `gsd-viz`  
**Domain:** Visual Management, Agentic Observability, Git Planning Time-Travel & Static Report Generation  
**Milestone:** v2.1 — Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter  
**Researched:** 2026-11-29  
**Confidence:** HIGH  

---

## Executive Summary

Milestone v2.1 transforms `gsd-viz` from a real-time reactive project dashboard into a comprehensive temporal analysis station, operational AI cost observatory, and portable publishing platform. While milestones v1.0 through v2.0 established multi-modal visual topology (React Flow, AntV G6, Three.js 3D), live SSE synchronization, and strict tactile theme morphologies, complex agentic coding workflows demand three missing capabilities: historical planning replay without git working tree disruption, granular token and inference cost observability across agent execution loops, and zero-dependency standalone HTML report generation for external stakeholders.

The recommended architectural approach builds upon existing foundation layers rather than introducing monolithic replacements. For timeline scrubbing, the backend executes read-only git tree plumbing (`git show <hash>:.planning/...`) wrapped by `simple-git`, pre-indexing commit digests touching planning assets and diffing snapshots with `diff` (`jsdiff`) without executing disruptive `git checkout` commands on disk. For agent telemetry, a two-tier streaming pipeline parses token metrics (input, output, cache-read, cache-write) and tool execution waterfall spans from agent execution logs, rendering them via high-precision modular `@visx/scale` primitives and Canvas 2D spectrogram heatmaps. For reporting, `vite-plugin-singlefile` and dynamic JSON state injection bundle an interactive, zero-network HTML artifact preserving the 18 themes and DAG exploration offline.

The primary engineering risks center on resource exhaustion and state integrity: rapid timeline dragging can starve OS process slots and crash Node.js if git CLI calls are un-throttled; uncommitted working tree edits can pollute historical diffs; massive multi-megabyte JSONL agent traces can induce V8 heap OOM crashes; floating-point math can distort token billing; and standalone HTML exports risk broken layouts if external asset dependencies or `</script>` sanitization boundaries are mishandled. Strict mitigations—including in-memory LRU snapshot caches, integer micro-cent accounting, read-only git plumbing workers, and Unicode-escaped script payloads—ensure stability and performance.

---

## Key Findings

### Recommended Stack

Milestone v2.1 introduces minimal, carefully bounded dependencies to maintain container portability, cross-platform stability (specifically Windows dev environments), and morphological theme isolation. Monolithic charting frameworks (`Chart.js`, `Recharts`, `ECharts`), native C++ git wrappers (`nodegit`), and headless server-side browser automations (`Puppeteer`, `Playwright`) are strictly rejected.

**Core technologies:**
- `simple-git` (`^4.1.0`): Backend git log parsing and non-destructive tree object retrieval (`git show`) without native compilation issues.
- `diff` (`^9.0.0`): Lightweight, pure-JS structured patch calculation between historical and live markdown planning ASTs.
- `zod` (`^3.24.2` *already installed*): Universal validation schemas across `@gsd-viz/shared` for commit snapshots, diff deltas, and telemetry event streams.
- `@visx/scale` + `@visx/axis` (`^4.0.0`): Modular React SVG scale and layout math primitives for token spectrograms and duration waterfalls, inheriting CSS theme tokens without canvas layout conflicts.
- `vite-plugin-singlefile` (`^2.3.4`): Client build-time plugin bundling the standalone report runtime into a zero-dependency, single `.html` file.
- `html-to-image` (`^1.11.13`): In-browser DOM/SVG canvas card rasterization for report previews without backend dependencies.

### Expected Features

**Must have (table stakes):**
- **Interactive Scrubber Bar & Transport Controls:** Play/pause, step forward/backward, and scrub slider mapped to commit history with semantic milestone/phase pins.
- **Visual Graph Diff Highlighting:** Topological overlays showing nodes added (green/cyan halo), modified (amber pulse), or removed (ghost wireframe) without layout destabilization.
- **Non-Destructive Historical Replay:** Instant time-travel through historical project snapshots without modifying or locking the working directory.
- **Token Breakdown & Inference Costing:** Stacked bar charts and summary cards for prompt, completion, and cache tokens with USD cost estimates calculated against model pricing tiers.
- **Agent Execution Waterfall:** Chronological timeline swimlanes displaying agent turns, subagent dispatches, and tool execution durations.
- **Single-File Zero-Dependency HTML Exporter:** Self-contained, portable `.html` file with embedded interactive SVG graph, theme selector, phase drawers, and search/filter.

**Should have (competitive differentiators):**
- **Ghost Layout Virtual Anchors:** Preserves spatial positions of deleted or past phases as low-opacity wireframes during scrubbing, eliminating jarring DAG re-layouts.
- **Token/Cost Spectrogram Heatmap:** 2D density spectrogram highlighting agent context blowups, looping retries, or expensive phases.
- **Context Window Saturation Warning:** Visual gauge alerting when agent prompt context approaches model memory limits (>80% saturation).
- **Offline Telemetry in Report Export:** Bundling compact telemetry rollups and cost charts inside the static export file.
- **Print / PDF Briefing Stylesheet:** Clean `@media print` rules transforming the interactive standalone report into an executive briefing document.

**Defer (v2.2+ / Future):**
- Real-time LLM prompt/response text debugger (avoiding storing megabytes of raw prompt text in planning stores).
- Continuous spline-morph frame interpolation between arbitrary graph layouts (causes CPU thrashing and visual distortion).
- Direct billing scrapers requiring secret third-party cloud API keys.

### Architecture Approach

Milestone v2.1 maintains strict system boundaries across four layers:
1. **Server & Git Pipeline (`packages/server`):** `GitTimelineService` indexes commits affecting `.planning/` and streams snapshot ASTs via `PlanningDiffEngine` without working tree checkouts. `TelemetryService` stream-parses agent run logs via `readline` and broadcasts telemetry chunks over the Fastify SSE hub.
2. **Shared Contract (`packages/shared`):** Canonical schemas for `GitCommitSnapshot`, `GraphDiffResult`, and `AgentTurnTelemetry`.
3. **Web Presentation & Stores (`packages/web`):** Zustand `project-store.ts` introduces `timeline` and `telemetry` slices. Canvas and DAG renderers consume state via a unified `useActiveSnapshot()` proxy. Visual diffs hook into `@xyflow/react` and `@antv/g6` through the existing `IGraphPlugin` interface via `DiffDecoratorLayer`.
4. **Offline Bundler (`ReportPackagerService`):** Serializes active snapshot topology and theme tokens into an inlined, Unicode-sanitized JSON payload (`window.__GSD_VIZ_REPORT_DATA__`) inside a minimal viewer shell.

### Critical Pitfalls

1. **Git Process Spawn Starvation:** Rapid scrubbing spawning dozens of concurrent `git show` processes can lock the OS file table and freeze Node.js.  
   *Mitigation:* Pre-index planning commit logs, implement LRU snapshot caching, debounce slider events (50ms / RAF latch), and use an abortable plumbing worker queue.
2. **Working Tree Collisions & Phantom Diffs:** Comparing historical commits directly to an uncommitted or dirty disk working tree produces misleading phantom diffs.  
   *Mitigation:* Formalize a 3-state domain model (`COMMITTED_HISTORICAL`, `COMMITTED_HEAD`, `WORKING_TREE`) with an explicit "Working Changes" synthetic node.
3. **Telemetry Memory Leaks from Massive JSONL Logs:** Parsing multi-hundred-megabyte agent logs into memory exhausts V8 heap and crashes browsers.  
   *Mitigation:* Two-tier architecture: stream-parse summary token metrics into compact circular buffers on the hot path; fetch verbose tool payloads lazily on-demand.
4. **Token Cost Drift & Floating-Point Distortion:** Inaccurate pricing models that ignore prompt caching tiers (up to 90% discount) and standard JS floating-point rounding errors.  
   *Mitigation:* Multi-tier model pricing matrix with cache-read/write rates, and integer micro-cent accounting formatted only at display time.
5. **Single-File Exporter Dependency Leakage & XSS:** External CDN font/script leaks breaking offline viewing, and unescaped `</script>` tags in planning markdown causing code injection.  
   *Mitigation:* Inlined CSS tokens, base64 fonts, embedded SVGs, Unicode escaping (`\u003c`) for inlined JSON, strict Content-Security-Policy headers, and automated offline Playwright smoke tests.

---

## Implications for Roadmap

### Suggested Phase Structure

#### Phase 1: Git Planning Time-Travel Engine & Snapshot Diffing (Server & Shared)
- **Rationale:** Establishes the backend non-destructive git plumbing, commit indexer, and structural diff engine required before any UI scrubber or graph diff overlay can function.
- **Delivers:** `GitTimelineService`, `PlanningDiffEngine`, Fastify endpoints (`/api/timeline/revisions`, `/api/timeline/snapshot/:hash`, `/api/timeline/diff`), shared diff schemas, and LRU caching.
- **Addresses:** Non-destructive historical replay, commit milestone extraction.
- **Avoids:** Pitfall 1 (Process spawn starvation) via sliding LRU cache and plumbing queues; Pitfall 2 (Working tree phantom diffs) via explicit 3-state domain model.

#### Phase 2: Interactive Timeline Scrubber & Visual Graph Diffing (Web UI)
- **Rationale:** Connects the frontend store and canvas plugins to Phase 1's backend endpoints, delivering immediate interactive time-travel.
- **Delivers:** Shell `TimelineScrubberControl` (playback, scrubbing, keyboard shortcuts, semantic pins), Zustand timeline slice with `useActiveSnapshot()`, `DiffDecoratorLayer` plugin for React Flow and AntV G6, ghost layout pins.
- **Addresses:** Interactive scrubber bar, visual graph diff highlighting, ghost wireframe anchors.
- **Avoids:** Pitfall 7 (Graph layout teleportation) via anchor-stabilized coordinates; Pitfall 9 (Theme regressions) via invariant scanner checks on new scrubber controls.

#### Phase 3: Agent Run Telemetry Ingestion & Cost Engine (Server & Shared)
- **Rationale:** Telemetry data parsing and pricing mathematics must be validated backend-side before building high-density UI spectrograms.
- **Delivers:** `TelemetryService` log stream parser, model pricing matrix (Claude 3.5/3.7, Gemini 2.0, GPT-4o), integer micro-cent accumulator, Fastify telemetry endpoints and SSE stream events.
- **Addresses:** Token breakdown by phase/plan, model cost estimation, tool call stats.
- **Avoids:** Pitfall 3 (OOM on mega logs) via streaming `readline` parser and summary decimation; Pitfall 4 (Token pricing drift) via tiered prompt cache matrices and micro-cent math.

#### Phase 4: Token Spectrogram & Agent Waterfall Station (Web UI)
- **Rationale:** Translates ingested telemetry into high-density visualization components utilizing modular `@visx` scales and canvas primitives.
- **Delivers:** `TelemetryDashboard`, `TokenSpectrogram` (Canvas 2D heatmap), `AgentWaterfall` (swimlane timeline with tool spans), harness badges, context saturation gauges.
- **Addresses:** Execution waterfalls, token spectrogram heatmaps, context window warnings.
- **Avoids:** Pitfall 8 (DOM bloat) via Canvas 2D and LOD bucketing; Pitfall 9 (Theme violations) via tactile VU meters and morphological CSS token bindings.

#### Phase 5: Standalone Interactive Single-File Report Exporter (Full Stack)
- **Rationale:** Depends on all previous systems (graph topology, timeline diffs, telemetry summaries, and themes) to generate complete, portable project artifacts.
- **Delivers:** `ReportPackagerService`, Vite single-file export bundle, standalone HTML viewer shell with embedded JSON hydration, client export dialog, `@media print` styling.
- **Addresses:** Single-file zero-dependency HTML exporter, interactive topology in static files, offline telemetry charts, print stylesheets.
- **Avoids:** Pitfall 5 (Dependency leakage) via true zero-network inlining; Pitfall 6 (XSS injection) via Unicode sanitization and strict meta CSP.

---

### Phase Ordering Rationale

1. **Backend Infrastructure Precedes UI:** Phase 1 and Phase 3 establish stable data contracts, non-destructive git plumbing, and log parsers before frontend views are attached, preventing architectural rework.
2. **Independent Workstreams:** Timeline Scrubbing (Phases 1 & 2) and Telemetry Observability (Phases 3 & 4) address distinct domains and can be developed without cross-blocking dependencies.
3. **Exporter as Capstone:** Phase 5 aggregates the entire visualizer state (topologies, diff snapshots, telemetry charts, and theme tokens). Placing it last ensures all data models and visual components are finalized and can be serialized cleanly into the single-file viewer.

---

### Research Flags

**Phases likely needing deeper research / spiking during planning:**
- **Phase 2 (Visual Graph Diffing Layout Stability):** Spiking how `@xyflow/react` and `@antv/g6` handle node additions/removals with virtual ghost anchors while keeping Dagre layout ranks stable.
- **Phase 5 (Standalone Exporter Asset Inlining):** Validating the asset inlining pipeline (`vite-plugin-singlefile`) to ensure all custom fonts and theme CSS variables bundle under 150KB without cross-origin CSP failures under `file:///` protocols.

**Phases with standard patterns (skip research-phase):**
- **Phase 1 (Git Timeline Backend):** Standard `git log -- .planning` and `git show` plumbing wrapped by `simple-git`.
- **Phase 3 (Telemetry Stream Parsing & Pricing Matrix):** Well-understood streaming `readline` patterns and standard dictionary lookup math.
- **Phase 4 (Visx Scales & Canvas Spectrogram):** Established modular SVG/Canvas scale math patterns.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Minimal, battle-tested additions (`simple-git`, `diff`, `@visx/scale`, `vite-plugin-singlefile`). Heavy/fragile alternatives thoroughly vetted and rejected. |
| Features | HIGH | Detailed breakdown of table stakes, differentiators, and explicit anti-features informed by developer ergonomics and stakeholder needs. |
| Architecture | HIGH | Clean extension of existing Fastify routes, Zustand stores, and `IGraphPlugin` contracts without breaking theme or viewport invariants. |
| Pitfalls | HIGH | Specific, verified pitfalls across git process limits, AST diff collisions, JSONL memory exhaustion, LLM pricing tiers, and single-file bundling CSP. |

**Overall confidence:** HIGH

### Gaps to Address During Planning

- **Agent Log Locations Across Environments:** Agent telemetry log paths vary between harnesses (`.planning/`, `.agents/`, `.gemini/`, or `gsd-core` execution traces). Phase 3 plan must define a deterministic discovery/search order with sensible fallback paths.
- **Offline Report Size Budget:** Ensure the standalone single-file export stays strictly below 2MB uncompressed (and ideally <500KB) by filtering raw agent prompt dumps and bundling only pre-computed layout coordinates.

---

## Sources

### Primary (HIGH confidence)
- `gsd-viz` codebase inspection: `packages/server/src/`, `packages/web/src/`, `packages/shared/src/`, `theme/src/tokens.css`
- Git Core Plumbing Documentation (`git-show`, `git-log`, `rev-parse`, `name-status`)
- Node.js Stream & Child Process Architecture specifications
- Anthropic, OpenAI, and Google Cloud LLM pricing and prompt caching rate cards (Q1 2026 / late 2024 revisions)
- W3C Content Security Policy Level 3 & HTML5 Data URI specifications

### Secondary (MEDIUM confidence)
- `@xyflow/react` v12 and `@antv/g6` v5 node lifecycle and animation guides
- OpenInference / OpenTelemetry LLM trace standards and waterfall visualization models
- Single-page snapshot bundler implementations (`pytest-html`, `vite-plugin-singlefile`)

---
*Research completed: 2026-11-29*  
*Ready for roadmap: yes*
