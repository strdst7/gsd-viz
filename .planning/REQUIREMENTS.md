# Milestone v2.1 Requirements: Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter

## Overview
Milestone v2.1 elevates `gsd-viz` into a high-precision temporal analysis station, operational AI cost observatory, and portable publishing platform. It enables engineers and teams to non-destructively scrub through project evolution and diff graph revisions, observe live AI agent token consumption and execution waterfalls in micro-cent fidelity, and generate zero-network self-contained interactive report bundles for executive and team distribution.

---

## Requirements

### 1. Git Timeline Scrubber & Snapshot Diffing (TIME)

- [x] **TIME-01**: User can scrub through historical git commits affecting `.planning/` via a fluid transport slider control with Play, Pause, and Step increments.
- [x] **TIME-02**: System extracts historical `.planning/` tree snapshots using non-destructive git plumbing (`git show <hash>:<path>`) with in-memory LRU caching without touching the working tree or checkout.
- [x] **TIME-03**: System computes structural diffs between historical snapshots and current state, classifying phases/plans as added, modified, or removed.
- [x] **TIME-04**: System projects historical virtual snapshots across existing views (Kanban, Gantt, DAG, Tree) seamlessly through Zustand's `useActiveSnapshot()` temporal proxy without component branching.
- [x] **TIME-05**: User can see visual diff decorator halos on graph nodes in React Flow and G6 (`added` = neon pulse, `modified` = amber scanline, `removed` = ghost wireframe) adhering to active morphological theme invariants.
- [x] **TIME-06**: System cleanly differentiates between historical committed snapshots, HEAD, and dirty working tree changes using an explicit 3-state domain model.

### 2. Agent Run Telemetry & Cost Spectrogram (TELEM)

- [ ] **TELEM-01**: System parses agent execution logs (JSONL streams) across supported harnesses (Antigravity, Claude, OpenCode, Codex) extracting turns, tool calls, and duration.
- [ ] **TELEM-02**: System tracks token usage breakdowns (prompt input, cached input, completion output) and calculates precise USD costs using integer micro-cent arithmetic.
- [ ] **TELEM-03**: System streams telemetry events in real time to the frontend via Fastify SSE Hub (`TELEMETRY_CHUNK_RECEIVED`).
- [ ] **TELEM-04**: User can view a visual execution waterfall swimlane showing sequential agent tool invocations, latencies, and phase milestones.
- [ ] **TELEM-05**: User can inspect an interactive Canvas 2D Token/Cost Spectrogram density heatmap with level-of-detail (LOD) time bucketing.
- [ ] **TELEM-06**: System surfaces context window saturation warnings and efficiency ratios (tokens/task) inside the bottom telemetry bar and drawer.

### 3. Standalone Interactive Report Exporter (EXPO)

- [ ] **EXPO-01**: User can export the active project milestone dashboard as a self-contained, single-file `.html` artifact from the header or command palette.
- [ ] **EXPO-02**: System embeds the complete planning snapshot, metrics, and active theme CSS/morphology tokens inlined into the HTML artifact with zero external CDN dependencies.
- [ ] **EXPO-03**: Exported report includes an interactive offline SVG/Canvas topology graph with pan, zoom, and phase inspection drawer functional under `file:///`.
- [ ] **EXPO-04**: System sanitizes embedded JSON payloads against script injection and unescaped HTML tag boundaries (`\u003c/script\u003e`).
- [ ] **EXPO-05**: Exported report includes an executive summary briefing layout optimized for printing and PDF generation (`@media print`).

---

## Future Requirements (Deferred)

- **COLLAB-01**: Multi-user presence and live cursor sync across timeline scrubbing.
- **SIM-01**: Monte Carlo velocity forecasting and bottleneck critical path simulation.
- **BILLING-01**: Direct scraping and reconciliation of cloud provider billing APIs.

---

## Out of Scope

- **Destructive git checkouts**: Modifying or switching the local git working tree during timeline playback is strictly forbidden.
- **Raw prompt text storage in git**: Storing full LLM prompt and completion context blobs directly in git repositories to avoid repository bloat.
- **External CDN runtime assets**: Requiring external network access for font, icon, or script downloads in exported reports.

---

## Traceability Matrix

| Requirement | Phase | Status |
|-------------|-------|--------|
| TIME-01     | Phase 45 | Complete |
| TIME-02     | Phase 44 | Complete |
| TIME-03     | Phase 44 | Complete |
| TIME-04     | Phase 45 | Complete |
| TIME-05     | Phase 45 | Complete |
| TIME-06     | Phase 44 | Complete |
| TELEM-01    | Phase 46 | Pending |
| TELEM-02    | Phase 46 | Pending |
| TELEM-03    | Phase 46 | Pending |
| TELEM-04    | Phase 47 | Pending |
| TELEM-05    | Phase 47 | Pending |
| TELEM-06    | Phase 47 | Pending |
| EXPO-01     | Phase 48 | Pending |
| EXPO-02     | Phase 48 | Pending |
| EXPO-03     | Phase 48 | Pending |
| EXPO-04     | Phase 48 | Pending |
| EXPO-05     | Phase 48 | Pending |
