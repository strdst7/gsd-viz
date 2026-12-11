# Feature Research: Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter

**Domain:** DevTools / Agentic Observability / Interactive Project Visualization / Single-File Report Generation  
**Milestone:** v2.1  
**Researched:** 2026-11-29  
**Confidence:** HIGH  

---

## Executive Overview

Milestone v2.1 elevates `gsd-viz` from a real-time reactive dashboard into an **analytical temporal station** and **portable decision artifact generator**.

While `gsd-viz` v1.0–v2.0 perfected multi-modal visualization (2D React Flow, 3D spatial Three.js, Macro G6 DAG, Kanban, Gantt, Workload matrix, Fleethub, and 17 morphological themes), users have identified three critical gaps when orchestrating complex, vibe-coded projects driven by autonomous coding agents (`gsd-core` / Claude / Gemini / OpenCode):

1. **Temporal Blindness:** Teams cannot scrub backward to see *how* their plan DAG evolved across iterations, git commits, and milestone archival boundaries. Diffing is currently mental or buried in raw git logs.
2. **Telemetry Opacity:** Coding agents execute multi-turn loops, invoke tools, consume millions of tokens, and accumulate model inference costs without granular per-phase or per-plan visualization (e.g. waterfall charts of tool executions and token spectrograms).
3. **Distribution Barrier:** Sharing project status or architectural phase graphs with non-technical stakeholders, executive sponsors, or external clients currently requires running the local Node/Fastify server or Docker container. Teams need an **offline, zero-dependency, single-file interactive HTML/SVG report** that packages the project topology, metrics, and theme styling.

---

## Feature Landscape

### 1. Project Timeline Scrubber & Visual Graph Diffing

Allows users to scrub through git commit history and `.planning/` artifact states, replaying the sequence of plan execution and highlighting topological mutations.

#### Table Stakes
| Feature | Why Expected | Complexity | Implementation Notes |
|---------|--------------|------------|----------------------|
| **Interactive Slider / Transport Controls** | Users need standard playback controls (Play, Pause, Step Forward, Step Backward, Scrub slider) to inspect timeline progression. | MEDIUM | Standard discrete step slider mapped to ordered historical states `[t_0 ... t_n]`. Keyboard shortcuts (`LeftArrow`, `RightArrow`, `Space` for play/pause). |
| **Commit & Snapshot Milestones on Timeline Bar** | Scrubbing must indicate semantic points (git commit hashes, phase completion events, milestone releases). | MEDIUM | Render tick marks on the scrubber bar with distinct glyphs/colors for phase completion vs checkpoint vs standard commit. |
| **Visual Graph Diff Highlighting (Add/Modify/Delete)** | When scrubbing to a state, the graph must highlight nodes/edges added (green/cyan), modified (amber), or removed/blocked (red/muted). | HIGH | Compute set difference between graph state $G_{t}$ and $G_{t-1}$ (or $G_{reference}$). Apply theme-aware glow/halo or dashed borders to changed nodes without breaking layout stability. |
| **Temporal State Cache / Delta Stream** | Scrubbing must not trigger sequential blocking `git checkout` or expensive re-parsing on every pixel scrub. | HIGH | Pre-index planning state deltas server-side using `ProvenanceService` and git tree object extraction (`git show <commit>:.planning/...`). Stream snapshots or compute lightweight deltas. |
| **Revert to Live ("Head") Indicator** | Users must easily know when they are viewing historical state vs live real-time state, and jump back with one click. | LOW | Prominent "HISTORICAL VIEW: [Commit/Phase] — JUMP TO HEAD" banner or HUD warning pill, disabling live actions while in historical mode. |

#### Differentiators
| Feature | Why Expected / Value Proposition | Complexity | Implementation Notes |
|---------|-----------------------------------|------------|----------------------|
| **Ghost Layout / Virtual Anchor Transitions** | When nodes appear/disappear during scrubbing, sudden layout reflows disorient the user. Preserving ghost silhouettes maintains spatial memory. | HIGH | Use Dagre/G6 virtual layout pins where deleted nodes fade into low-opacity wireframes ("ghosts") rather than collapsing layout coordinates violently. |
| **Bidirectional Scrubbing with Synchronized Metric HUD** | As the user scrubs through time, all metric dials (burnup, completed requirements, bottleneck scores, tarjan cycles) update synchronously. | MEDIUM | Store historical snapshot metrics alongside topological deltas; bind to the active timeline scrubber state in Zustand store. |
| **Milestone Transition Markers (v1.0 → v1.1 → v2.0)** | Visual delineation on the timeline showing when archived milestone phases were closed and new milestones initialized. | MEDIUM | Parse `.planning/milestones/` directory timestamps and correlate with git tags/commit history. |
| **Tactile Audio Scrubbing Feedback** | Subtle mechanical clicks or frequency changes (synthesized pitch) as the slider snaps between commits or phase transitions. | LOW | Trigger Web Audio blips (`playClick`, `playFrequency`) throttled during scrubber scrub gestures. |

#### Anti-Features
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Executing Destructive `git checkout` on Disk** | Changing local working tree files breaks the developer's live editor state, interrupts running tests, and risks data loss. | Read directly from git object database (`git show <commit>:<path>`) without touching working tree files. Historical playback is purely read-only in-memory projection. |
| **Continuous Frame Interpolation Between Graph Topologies** | Attempting smooth morphing of arbitrary graph layouts with hundreds of nodes causes grotesque visual warping and heavy CPU load. | Use stepped discrete topological transitions with quick 150ms opacity fades and ghost wireframes. |
| **Full History Git Log Ingestion for Giant Repos (10,000+ Commits)** | Parsing every commit in a 5-year-old repo causes memory bloat and long initial scan delays. | Filter git log strictly to commits touching `.planning/` or commits following GSD conventional tags (`feat(phase-*)`, `milestone(*)`, etc.), bounded to the last 200 relevant revisions. |

---

### 2. Agent Run Telemetry & Token/Cost Spectrogram

Provides visibility into AI agent execution loops, model token utilization, tool call waterfalls, and compute costs per phase and plan.

#### Table Stakes
| Feature | Why Expected | Complexity | Implementation Notes |
|---------|--------------|------------|----------------------|
| **Token Breakdown per Plan/Phase** | Users must see input tokens, output tokens, and cache-read/cache-write tokens consumed by agents. | LOW | Aggregate token metrics across model runs. Display grouped stacked bar charts (Prompt / Completion / Cache). |
| **Estimated Inference Cost ($ USD)** | Users need to know financial cost per plan and milestone, computed via standard model pricing tables (Claude 3.7/Sonnet, Gemini 2.0/Pro, GPT-4o). | LOW | Configurable cost-per-million-token matrix with preset pricing for leading providers; compute `(prompt_tokens * rate_in) + (completion_tokens * rate_out)`. |
| **Agent Execution Waterfall / Gantt Span** | Visualizing agent turn durations, subagent dispatches, and tool execution times (e.g. read_file, run_command, web_search). | MEDIUM | Chrome DevTools-style waterfall swimlanes showing phase duration, broken down into sequential and parallel tool calls with millisecond timestamps. |
| **Model / Harness Attribution** | Seeing which harness (Antigravity, Claude Code, OpenCode, Codex, Pi, Cursor) executed each plan or task. | LOW | Integrate with existing `ProvenanceService` harness classification and badge each telemetry span with harness insignia. |
| **Tool Call Breakdown & Failure Rate** | Identifying which tools are called most frequently and which failed/retried (e.g. command exit code != 0). | MEDIUM | Pie/donut or ranked horizontal bar chart of tool calls with green/red status bars indicating success vs failure/timeout. |

#### Differentiators
| Feature | Why Expected / Value Proposition | Complexity | Implementation Notes |
|---------|-----------------------------------|------------|----------------------|
| **Token/Cost Spectrogram Heatmap** | A 2D density spectrogram (frequency vs time or phase vs token intensity) highlighting "hot" phases where agents looped excessively or experienced context blowups. | MEDIUM | Canvas 2D or SVG heatmap grid (columns: phases/plans, rows: token tiers or tool types, cell color: token volume or cost density) styled to active theme palette (phosphor, amber, rams monochrome). |
| **Context Window Saturation Warning** | Visual indicator when an agent run approached model context limits (e.g. >160k tokens in a 200k window), alerting to memory degradation or compression risk. | MEDIUM | Threshold gauge or gradient warning stripe on phase cards showing peak context window utilization. |
| **Token Efficiency Ratio (Tokens per Completed Task/LOC)** | An analytical metric showing developer value: tokens expended divided by tasks validated or files modified. | LOW | Metric computation `tokens_total / tasks_completed` and `cost / file_modified` displayed in Telemetry HUD. |
| **Live SSE Telemetry Stream (Active Agent Watch)** | As an agent runs in the background, token counters tick up and tool spans light up in real time over SSE. | MEDIUM | Extend Fastify SSE hub (`/api/stream`) to broadcast telemetry events emitted by file watchers or harness log watchers. |

#### Anti-Features
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Storing Full Raw LLM Prompt/Completion Payloads in Graph Store** | Storing megabytes of prompt text inside `.gsd-viz` state or git history causes massive bloat and leaks secrets/PII. | Extract and persist only structured telemetry metadata (token counts, tool names, durations, exit statuses, timestamp). Expose raw prompts only via ephemeral inspect links if local log files exist. |
| **Hardcoding Vendor API Keys or Direct Billing Scrapes** | Requiring users to enter OpenAI/Anthropic secret API keys to fetch billing data introduces security vulnerabilities. | Parse token counts directly from local execution logs, harness metadata, or planning headers; calculate costs locally via transparent pricing presets. |
| **Blocking Visualizer Rendering on Telemetry Ingestion** | Ingesting large JSON log files during initial page load freezes canvas initialization. | Stream telemetry asynchronously; decouple graph rendering from telemetry tab mounting. |

---

### 3. Standalone Interactive Single-File Report Exporter

Enables developers to generate an offline, zero-dependency, self-contained HTML/SVG file that packages the full project dashboard for team reviews, client handoffs, or static archiving.

#### Table Stakes
| Feature | Why Expected | Complexity | Implementation Notes |
|---------|--------------|------------|----------------------|
| **Single-File Zero-Dependency Output (.html)** | Recipient can double-click the file in any browser (Chrome, Safari, Firefox, Edge) with no server, no node_modules, and no internet connection required. | HIGH | Inlined CSS, inlined SVG icons (no external icon font CDNs), bundled minimal JS runtime, and embedded JSON payload (`<script id="gsd-snapshot" type="application/json">`). |
| **Interactive Topology Graph (Pan & Zoom)** | The exported report cannot be a flat static image; stakeholders must be able to pan, zoom, click nodes, and inspect phase objectives. | HIGH | Lightweight SVG or micro-canvas graph renderer bundled into the export, pre-rendered with pre-computed coordinates (Dagre/G6 layout baked into JSON). |
| **Active Theme & Morphology Fidelity** | The exported report must preserve the chosen theme styling (Imperial Bridge, Dieter Rams, Wipeout, CRT Phosphor, etc.) and typography. | MEDIUM | Inline CSS custom properties and embedded web-safe fallbacks or base64 woff2 font subsets. |
| **Phase & Requirement Details Drawer** | Clicking any node in the exported report slides open a detail panel showing plan objectives, tasks, modified files, and completion status. | MEDIUM | Pure client-side Vanilla JS or pre-bundled micro React component reading from the inlined snapshot JSON. |
| **Executive Release Summary Header** | High-level summary card: milestone status, completion percentage, total phases/plans, harness stats, and date stamp. | LOW | Pre-rendered semantic HTML header with high contrast metrics and print-friendly styling. |

#### Differentiators
| Feature | Why Expected / Value Proposition | Complexity | Implementation Notes |
|---------|-----------------------------------|------------|----------------------|
| **Offline Telemetry Spectrogram & Cost Breakdown** | Including the token usage and cost charts directly inside the standalone export. | MEDIUM | Pre-rendered SVG charts or bundled lightweight Canvas renderer (<30KB) drawing bar and waterfall graphs from embedded telemetry JSON. |
| **Interactive Search & Filter in Static Export** | Stakeholders can search phases, filter by status (completed, planned, blocked), or filter by requirement ID without a backend. | LOW | In-memory client-side filter engine operating on the embedded JSON dataset. |
| **Clean Print / PDF Export Stylesheet (`@media print`)** | Printing the standalone HTML produces a formatted executive briefing document without broken canvas viewports or clipped panels. | MEDIUM | Dedicated print CSS rules: unwraps scroll containers, hides interactive toolbars/controls, expands phase summaries into a clean multi-page grid. |
| **Self-Contained Audit Trail & Watermark** | Export includes SHA-256 hash of the `.planning` state, git commit hash, and export timestamp for regulatory/compliance verification. | LOW | Generated during export assembly and displayed in the report footer metadata band. |

#### Anti-Features
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Bundling Full React + Three.js + G6 + Vite Runtime (>15MB HTML)** | Generating an enormous HTML file that takes 5 seconds to load and chokes mobile browsers. | Use an optimized export compiler: bake pre-computed node layouts into SVG + minimal interaction script (<150KB total uncompressed, <50KB gzip). |
| **External CDN Links for Scripts or Fonts in the "Offline" Report** | If the recipient opens the file behind a corporate firewall, on an airplane, or air-gapped network, external CDN requests fail and break the UI. | Zero external requests: inline all styles, embed base64/SVG assets, and self-contain all logic. |
| **Interactive Writeback or Editing in Static Report** | Adding checkboxes or edit fields that fool the user into thinking edits will save back to git. | Strict read-only report presentation with clear "STATIC ARCHIVE" stamp and export provenance. |

---

## Feature Dependencies & Architectural Sequencing

```
                    ┌────────────────────────────────────────┐
                    │      Milestone v2.0 Live State         │
                    │  (Macro G6, React Flow, 17 Themes,     │
                    │   Provenance Service, Fastify Server)  │
                    └───────────────────┬────────────────────┘
                                        │
             ┌──────────────────────────┴──────────────────────────┐
             ▼                                                     ▼
┌─────────────────────────────┐                       ┌─────────────────────────────┐
│  Temporal Git Delta Engine  │                       │ Agent Telemetry Aggregator  │
│  - Commit log scanner       │                       │ - Log parser / stream       │
│  - In-memory tree reader    │                       │ - Token breakdown by plan   │
│  - Planning state ratchet   │                       │ - Pricing calculation engine│
└─────────────┬───────────────┘                       └──────────────┬──────────────┘
              │                                                      │
              ▼                                                      ▼
┌─────────────────────────────┐                       ┌─────────────────────────────┐
│  Timeline Scrubber HUD      │                       │ Token/Cost Spectrogram View │
│  - Transport controls       │                       │ - Waterfall swimlanes       │
│  - Visual graph diff halo   │                       │ - Token heatmaps            │
│  - Virtual ghost anchors    │                       │ - Harness attribution badges│
└─────────────┬───────────────┘                       └──────────────┬──────────────┘
              │                                                      │
              └──────────────────────────┬───────────────────────────┘
                                         ▼
                      ┌──────────────────────────────────────┐
                      │ Standalone Report Compiler (Packer)  │
                      │ - Pre-computed layout baker          │
                      │ - Theme CSS inliner                  │
                      │ - Self-contained interactive SVG/JS  │
                      │ - Zero-CDN packaging                 │
                      └──────────────────────────────────────┘
```

---

## MVP Recommendation & Prioritization

To ensure rapid delivery and cohesive feature validation, v2.1 should be phased into three deliberate layers:

### Phase 1: Agent Telemetry & Token/Cost Spectrogram (Fastest Value)
1. **Telemetry Data Pipeline:** Parse agent telemetry events (tokens, cost, tool durations) from local logs or planning headers.
2. **Telemetry Waterfall & Spectrogram UI:** Implement telemetry panel with token distribution, cost estimate, and tool execution waterfall.
3. **Phase Card Telemetry Badges:** Surface micro-telemetry tokens directly on the Macro DAG and Plan DAG cards.

### Phase 2: Project Timeline Scrubber & Visual Graph Diffing
1. **Git Planning Tree Delta Reader:** Backend endpoint (`/api/provenance/timeline`) serving historical planning snapshots without disk checkout.
2. **Scrubber Bar Component:** Transport slider with semantic commit/phase pins and keyboard navigation.
3. **Visual Diff Highlighter:** Additive (green) and modified (amber) node borders with ghost silhouettes for deleted/unborn phases.

### Phase 3: Standalone Interactive Single-File Report Exporter
1. **Export Compiler:** Server-side or client-side packer bundling the active project snapshot, pre-computed layout, and theme tokens into a single `.html`.
2. **Interactive Offline SVG Canvas:** Pan, zoom, and node click detail drawer in the static file.
3. **Print & Executive Summary Mode:** Formatted print stylesheet and compliance watermark.

---

## Sources & Confidence Assessment

- **Confidence:** HIGH
- **Sources Consulted:**
  - `gsd-viz` codebase (`ProvenanceService`, `ProjectSnapshotSchema`, `@xyflow/react`, `@antv/g6`, `useViewportSync`).
  - GitHub Timeline & GitKraken graph diffing interaction paradigms.
  - LLM Observability standards (OpenInference, LangSmith trace waterfalls, Phoenix token telemetry).
  - Single-file report packaging architectures (HTML webpack plugins, pytest-html, Jupyter nbconvert static single-file HTML).
