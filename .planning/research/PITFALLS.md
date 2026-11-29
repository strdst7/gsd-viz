# Pitfalls Research: Milestone v2.1 — Timeline Scrubber, Agent Token Telemetry & Standalone Report Exporter

**Domain:** Git History Time-Travel & Graph Diffing, Agent Run Telemetry Parsers, Token/Cost Spectrograms, & Standalone Interactive Single-File Report Bundler  
**Researched:** 2026-11-29  
**Confidence:** HIGH (Verified against Git CLI/plumbing protocols, Node.js stream processing & JSON-lines parsers, React 19 / Zustand state machines, CSS theme token isolation, and data-URI/single-file bundling limits)

---

## Executive Summary

Milestone v2.1 for `gsd-viz` introduces three major feature systems to the existing visualization platform:
1. **Project Timeline Scrubber & Visual Graph Diffing:** Scrubbing through git history and `.planning/` revisions, replaying phase state transitions, and highlighting additions, removals, and modifications across the graph.
2. **Agent Run Telemetry & Token/Cost Spectrogram:** Ingesting and parsing agent execution telemetry (turns, tool calls, model token splits: input, output, cache-read, cache-write, and cost metrics) into visual waterfall/spectrogram analytics.
3. **Standalone Interactive Report Exporter:** Packaging the full project graph, metrics, theme aesthetics, and offline viewer into a single, self-contained, serverless HTML/SVG report file for stakeholder sharing.

Integrating these capabilities into an already sophisticated application (Fastify server with active file watchers, Zustand state store, pluggable `IGraphPlugin` micro-architecture, and multi-theme aesthetic system) exposes non-obvious engineering traps. These range from **Git process spawn starvation** and **corrupted diff states from uncommitted working trees**, to **unbounded telemetry memory leaks from mega agent logs**, **floating-point token cost inaccuracies**, and **broken single-file bundle exports due to CSP, external asset leakage, or script tag escaping attacks**.

This document catalogs critical pitfalls, integration hazards, performance traps, and defensive mitigations for Milestone v2.1 to ensure architectural safety before roadmap phase planning.

---

## Critical Pitfalls (Blockers & Architecture Risks)

### Pitfall 1: Git Command Spawn Starvation & Event Loop Freezes During Timeline Scrubbing

**What goes wrong:**  
When an operator drags the timeline scrubber across 100+ commits, the frontend fires rapid revision query events to the backend (`/api/projects/:id/timeline/revision?commit=...` or SSE). If the backend naively executes `child_process.execFile('git', ['show', `${commit}:.planning/...`])` or `git checkout` on each scrub event without throttling or caching, the Node.js server exhausts OS file descriptors and process table slots. The server becomes completely unresponsive, pending HTTP connections time out, and git lock errors (`.git/index.lock exists`) can crash ongoing repo operations.

**Why it happens:**  
Git process invocation incurs cold process startup overhead (especially on Windows, ~30-50ms per spawn). A smooth 60fps drag over 50 commits generates 50 concurrent process spawns if un-debounced. Furthermore, executing git operations against the repository root can collide with external git clients or live development.

**Consequences:**  
Server lockup, 502/504 gateway errors, UI freeze, high CPU spikes, and potential `.git` lock corruption.

**Prevention:**
1. **Never use `git checkout` for timeline scrubbing.** Scrubbing must be 100% read-only using git plumbing (`git show <hash>:<path>` or `git archive`). The working tree must remain untouched.
2. **Commit Digest Pre-indexing:** During initial repository scan, extract the `.planning/` tree metadata across commits in a single batch pass (`git log --raw --name-status -- ".planning/"`), building a fast in-memory index or SQLite/KV lookup table of commits affecting `.planning/`.
3. **Plumbing Worker / Request Deduplication:** Implement a queued timeline resolver with sliding-window LRU caching (`Map<CommitHash, ParsedPlanningState>`) and abort controllers (`AbortSignal`). When scrubbing rapidly, immediately cancel previous in-flight git reads and resolve only the latest target frame or keyframes.
4. **Client-side Scrub Throttling:** On the frontend, decouple slider thumb position from backend fetches using a 50ms throttle or `requestAnimationFrame` latch, immediately displaying pre-fetched commit metadata while lazily resolving deep graph diffs.

**Detection / Warning Signs:**  
- Server logs show `EMFILE: too many open files` or `spawn EAGAIN`.
- Dragging the timeline slider results in multi-second lag followed by a flood of out-of-order state updates.

---

### Pitfall 2: Working Tree "Phantom State" & Dirty Working Copy Collisions

**What goes wrong:**  
When diffing a historical commit against the current project state, the system compares historical git blobs against the *on-disk working tree files* (which may contain uncommitted edits, partially written plans, or scratch notes). This causes the diff engine to report phantom additions/deletions that do not correspond to any valid git commit. If the user scrubs back to "HEAD", uncommitted changes appear as unexplained "diff noise" or break the DAG parser.

**Why it happens:**  
Conflating git `HEAD` (committed state) with the dirty workspace filesystem. The live `.planning/` watcher tracks raw filesystem changes, whereas timeline scrubbing tracks git commit history.

**Consequences:**  
Misleading phase diffs; visual state jumps; syntax errors in the parser if files are read mid-write by an external editor; user confusion over why their current work shows as a "diff from HEAD".

**Prevention:**
1. **Explicit 3-State Domain Model:** Define clear boundaries in the timeline engine:
   - `COMMITTED_HISTORICAL(hash)`: Immutable blob fetched via git plumbing.
   - `COMMITTED_HEAD`: The tip of the current branch in git.
   - `WORKING_TREE`: The current disk state tracked by the file watcher.
2. **Virtual "Working Changes" Synthetic Node:** Present the uncommitted working tree as an explicit top-level pseudo-commit (`"Working Tree (Uncommitted)"`) on the timeline track. If the working tree is clean, omit it.
3. **Graceful Fallback on Parser Error:** If parsing uncommitted files fails during diff generation, mark the diff as "Draft / Incomplete" rather than blowing up the entire timeline view with a toast error.

**Detection / Warning Signs:**  
- Graph shows deleted phases when switching between timeline points, even though the user just saved them in their editor.
- Diff engine emits schema validation errors during live typing.

---

### Pitfall 3: Massive Telemetry Log Ingestion Memory Leaks (Streaming JSON-Lines)

**What goes wrong:**  
AI agent runs (such as multi-wave phase execution in GSD) generate verbose event logs (`agent-run.jsonl`, tool execution traces, deep step outputs). Over a complex milestone with 30+ plans, telemetry log files can grow to hundreds of megabytes. If the server attempts to parse these logs using `fs.readFileSync()` and `JSON.parse()` on every telemetry query or broadcasts entire raw traces over SSE, the Node.js V8 heap exhausts (`JavaScript heap out of memory`) and browser clients crash with out-of-memory tabs.

**Why it happens:**  
Naive whole-file JSON parsing loads the entire uncompressed string and creates tens of thousands of intermediate JavaScript objects. Sending full tool inputs/outputs (like entire file diffs or terminal dumps) to the frontend when the user only needs high-level token metrics and turn waterfalls overwhelms client memory.

**Consequences:**  
Backend crashes with OOM; frontend dashboard drops to 0 FPS or browser tab crashes; SSE connection drops continuously.

**Prevention:**
1. **Two-Tier Telemetry Architecture:**
   - **Summary Metrics (Hot Path):** Stream-parse logs using `readline` or `split2` to extract only token counts (input, output, cache-read, cache-write), model IDs, timestamp deltas, and tool names. Store these in a compact in-memory circular buffer or lightweight store.
   - **Payload Details (Cold Path / On-Demand):** Do not load raw tool inputs, prompt dumps, or outputs into the frontend spectrogram view. Provide lazy pagination / drill-down endpoints (`/api/telemetry/runs/:id/turn/:index/details`) that stream only the requested turn's payload.
2. **Downsampled Spectrogram Bucketing:** When rendering long execution runs (thousands of turns), aggregate metrics into time or turn buckets (e.g., 50-turn chunks or 1-minute bins) for the macroscopic overview chart, loading high-resolution points only upon zooming.

**Detection / Warning Signs:**  
- Node.js memory footprint climbs by hundreds of megabytes upon loading the telemetry view.
- Browser tab memory usage exceeds 1.5GB; garbage collection pauses (GC freeze) cause noticeable stutters during chart interactions.

---

### Pitfall 4: Token Cost Miscalculation & Model Pricing Drift

**What goes wrong:**  
The token spectrogram displays monetary costs (e.g., `$4.82` for Phase 40). However, modern LLMs feature complex multi-tiered pricing: cached input tokens cost 10%–25% of standard input tokens; cache-creation tokens incur higher rates; output tokens cost 3x–5x more; and different model aliases (`claude-3-5-sonnet-20241022` vs `claude-3-7-sonnet` vs `gpt-4o-mini`) change prices over time. Hardcoding a single flat multiplier (e.g., `$3 / 1M tokens`) results in wildly inaccurate cost telemetry (often off by 400%–1000%). Furthermore, floating-point summation errors (`0.1 + 0.2 !== 0.3`) accumulate in aggregate summaries.

**Why it happens:**  
Over-simplifying LLM token pricing models; failing to capture prompt caching tiers (`cache_creation_input_tokens`, `cache_read_input_tokens`); using IEEE 754 floating-point math directly for currency calculations; lack of model pricing configuration tables.

**Consequences:**  
Misleading cost metrics shown to stakeholders; loss of credibility in telemetry reports; incorrect ROI calculations on agent planning runs.

**Prevention:**
1. **Configurable Model Pricing Matrix:** Maintain a versioned pricing lookup schema with explicit tier definitions:
   ```typescript
   interface ModelPricing {
     inputPerMillion: number;
     outputPerMillion: number;
     cacheReadPerMillion?: number;
     cacheWritePerMillion?: number;
   }
   ```
2. **Integer/Micro-Cent Accounting:** Store all monetary figures internally as micro-cents or micro-dollars (`bigint` or integer millicents) to prevent floating-point drift, formatting to standard currency strings only at the presentation boundary.
3. **Explicit Unknown Model Fallback:** When encountering unknown or custom local models (e.g., `ollama/deepseek-r1`), display exact token breakdown counts (input/output/cache) and clearly mark cost as `"Unpriced / Local"` rather than displaying `$0.00` or a bogus estimate.

**Detection / Warning Signs:**  
- Runs using heavy prompt caching report astronomical costs that do not match provider billing.
- Summing plan costs does not equal total phase cost due to floating-point rounding artifacts (`$12.300000000000004`).

---

### Pitfall 5: Standalone Single-File Exporter Dependency Leakage & Incomplete Bundling

**What goes wrong:**  
A user exports a "Standalone Single-File Interactive Report" (`gsd-report-v2.1.html`) to share with clients or leadership via Slack or email. When the recipient opens the file offline, on an air-gapped machine, or behind a corporate proxy:
- Fonts fail to load (defaulting to Times New Roman and breaking layout).
- Icons appear as empty boxes or broken glyphs.
- Interactive graph fails to render with `TypeError: window.ReactFlow is undefined` or CSP errors.
- Theme CSS styles and SVG symbols are missing because they relied on external CDN links (`fonts.googleapis.com`, unpkg, or local server assets like `/assets/logo.svg`).

**Why it happens:**  
The exporter bundles the HTML shell but leaves asset URLs referencing external servers or the local dev server (`http://localhost:3000/api/...`). Modern corporate environments also block cross-origin requests from `file:///` protocols due to browser CORS/CORB policies.

**Consequences:**  
The exported report is completely broken, embarrassing the user when presented to executive stakeholders.

**Prevention:**
1. **True Zero-Network Self-Containment:** The exported HTML document must be 100% self-contained:
   - All client JavaScript (minified production build of the viewer) inlined inside a single `<script>` tag.
   - All CSS and theme token variables embedded in an inline `<style>` tag.
   - All icons, logos, and UI glyphs embedded as inline SVGs or base64 data URIs.
   - Typography: Ship system font fallbacks (`ui-sans-serif, system-ui, sans-serif`) with optional inlined WOFF2 base64 fonts for the signature telemetry/mono headings.
2. **Static Hydration Payload:** Serialize the entire project snapshot (graph nodes, edges, phase metrics, telemetry summaries, markdown content) as a single sanitized JSON payload assigned to `window.__GSD_VIZ_REPORT_DATA__`.
3. **Automated Offline Smoke Test:** Include an automated CI test that opens the generated HTML file using headless Playwright with network access disabled (`page.route('**/*', route => route.abort())`) and asserts that the graph, theme toggle, and phase drawers render cleanly without any console errors.

**Detection / Warning Signs:**  
- Opening the exported `.html` file with WiFi/Ethernet disconnected fails to render styles or graph canvases.
- Browser DevTools shows 404 or CORS errors for external CSS/JS or API endpoints.

---

### Pitfall 6: XSS & Script Injection via Unsanitized Markdown / Planning Artifacts in Exported HTML

**What goes wrong:**  
Planning files (`PLAN.md`, `TASK.md`) or telemetry logs may contain untrusted user text, shell commands, or raw code blocks containing literal `</script>` tags or raw HTML (`<img src=x onerror=alert(1)>`). If the single-file exporter naively interpolates this data into the HTML string (e.g., `<script>window.__DATA__ = ${JSON.stringify(data)};</script>`), an embedded `</script>` string terminates the script block prematurely. The browser then executes the remaining payload as arbitrary HTML/JS in the recipient's browser context.

**Why it happens:**  
HTML parsers look for the literal character sequence `</script>` regardless of whether it appears inside a JavaScript string literal. Direct string concatenation without HTML entity escaping or JSON serialization sanitation leads directly to injection vulnerabilities.

**Consequences:**  
Security vulnerability (CWE-79 / XSS); exported report crashes upon opening with `SyntaxError: Unexpected token`.

**Prevention:**
1. **JSON Script Sanitization:** When injecting JSON payloads into `<script>` blocks, always replace `<` with its Unicode escape sequence `\u003c` or base64-encode the payload:
   ```typescript
   function serializeForScript(data: unknown): string {
     return JSON.stringify(data).replace(/</g, '\\u003c');
   }
   ```
2. **Strict DOMPurify on Render:** Ensure all markdown and task descriptions rendered within the standalone viewer pass through DOMPurify with strict HTML sanitization rules, even in offline mode.
3. **Restrictive Meta CSP:** Inject a strict Content-Security-Policy meta tag in the exported report:
   ```html
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:;">
   ```

**Detection / Warning Signs:**  
- A plan containing markdown code blocks with `<script>` tags causes the exported report to fail to load.
- Security scanners flag unescaped JSON injection in export templates.

---

## Moderate Pitfalls

### Pitfall 7: Graph Layout "Teleportation" & Visual Disorientation During Scrubber Scrubbing

**What goes wrong:**  
As the user scrubs through project history, the set of phases and plans changes. If the graph layout engine (Dagre / React Flow / AntV G6) recomputes the entire layout from scratch on every commit change without stable node coordinates, existing nodes jump, flip, or teleport to completely new positions on screen. The operator loses mental spatial context and cannot discern what actually changed.

**Why it happens:**  
DAG layout algorithms (like Dagre) are sensitive to edge additions/removals; removing an intermediate phase alters the entire rank and order assignments of unrelated sibling nodes.

**Prevention:**
1. **Anchor-Stabilized Incremental Layout:** Maintain fixed coordinates for established nodes across revisions. When a node disappears or appears, animate its opacity (fade in / fade out) at its topological anchor rather than shifting all other nodes.
2. **Visual Diff Highlighting Convention:**
   - **Added:** Signal green / cyan dashed border with entrance glow.
   - **Modified (Status or Content changed):** Amber / signal orange pulse.
   - **Removed (in current compared to previous):** Ghosted wireframe with strikethrough or red dimming.
3. **Scrubber Scrub Preview Overlay:** In fast scrubbing mode, display an abstracted timeline track or minimap view first, triggering the full DAG layout re-render only when the scrubber settles or pauses (150ms debounce).

**Detection / Warning Signs:**  
- Dragging the timeline slider causes the graph nodes to shake, rearrange violently, or swap sides of the screen.

---

### Pitfall 8: Spectrogram Canvas Performance Bottlenecks & DOM Node Bloat

**What goes wrong:**  
A team attempts to build the Agent Token Telemetry waterfall/spectrogram by rendering each agent turn and tool call as individual React DOM elements or SVG `<rect>` elements. For an agent run with 500+ turns and 3,000 tool executions, rendering 3,500+ interactive DOM/SVG nodes causes massive layout thrashing, scrolling lag (<15 FPS), and high memory consumption.

**Why it happens:**  
SVGs and DOM nodes carry heavy layout and style recalculation overhead. When zooming or panning an interactive spectrogram, recalculating thousands of DOM element positions exhausts the browser compositor.

**Prevention:**
1. **Canvas 2D / WebGL for High-Density Telemetry:** Use an HTML5 Canvas 2D or lightweight WebGL renderer for the main spectrogram/waterfall timeline bars, rendering only visible columns/time segments (virtualized canvas rendering).
2. **DOM-based Overlay for Tooltips Only:** Use a single floating DOM tooltip/reticle that tracks mouse hover coordinates and queries the in-memory telemetry array, avoiding per-turn DOM listeners.
3. **Decimated Level-of-Detail (LOD):** When viewing the entire run macroscopically, merge sub-millisecond tool executions into aggregate phase execution bands. Expand into individual tool turns only when zoomed into a specific time window.

**Detection / Warning Signs:**  
- Timeline chart stutters when scrolling horizontally.
- Chrome DevTools shows Recalculate Style and Layout taking >50ms per frame.

---

### Pitfall 9: Theme Invariant Regressions in Exported Report & New Telemetry Components

**What goes wrong:**  
New v2.1 components (Timeline Scrubber track, Spectrogram waterfall bars, Export Modal, Standalone Report Shell) introduce ad-hoc styles, standard rounded corners (`rounded-md`), or generic blue colors, violating the project's strict morphological theme invariants established in v1.4, v1.5, and v2.0 (`cad`, `wipeout`, `crt`, `dieter_rams`, `obsidian`). Furthermore, the exported standalone report looks completely different from the main dashboard because themes were not bundled or the CSS cascade failed.

**Why it happens:**  
Developers quickly import default Tailwind utilities or third-party charting libraries (Chart.js, Recharts) that inject their own opinionated colors and rounded styles, bypassing the `data-geometry` and `--color-*` token system.

**Prevention:**
1. **Automated Invariant Scanner Enforcement:** Ensure the AST invariant scanner (established in Milestone v2.0) checks all new telemetry and timeline files for forbidden utilities (`rounded-*`, hardcoded hex codes, non-thematic blues).
2. **Theme Token Packaging in Exporter:** The exporter must serialize the full active CSS custom property token dictionary into the report shell, guaranteeing 100% aesthetic parity with the live dashboard.
3. **Bespoke Telemetry Primitives:** Style timeline scrubbers and spectrogram waterfalls using the design system's established tactile components: HUD brackets, dotted meters, chamfered cards, and mechanical toggles.

**Detection / Warning Signs:**  
- The exported report has rounded buttons or soft drop shadows while the app uses the `dieter_rams` or `wipeout` geometric theme.
- Invariant tests fail in CI on new timeline/telemetry pull requests.

---

## Minor Pitfalls

### Pitfall 10: Clock Skew and Timezone Discrepancies in Git vs Agent Timestamps

**What goes wrong:**  
The timeline scrubber aligns git commit timestamps with agent run telemetry. If commits were authored in UTC or local developer timezones without ISO-8601 normalization, or if agent runs logged local machine time with sub-millisecond drift, the waterfall chart displays tool calls occurring *before* the phase plan was created or *after* the milestone was finalized.

**Prevention:**
- Store and parse all timestamps strictly as ISO-8601 UTC epoch milliseconds (`Date.now()`).
- In the UI, display relative deltas (`+2m 14s into Phase 40`) alongside normalized local time strings.

---

### Pitfall 11: Exported Single-File Payload Size Bloat

**What goes wrong:**  
Exporting a comprehensive report with multiple high-res SVG diagrams, full markdown history, and raw telemetry traces produces a massive 30MB+ HTML file that crashes email servers or fails to upload to Slack.

**Prevention:**
- Strip debug-level telemetry and verbose terminal outputs from the export payload.
- Minify the inlined JSON data string and client bundle during export.
- Set a sensible default telemetry retention threshold for exports (e.g., aggregate token summaries per plan, omitting full prompt text unless explicitly opted-in via export options).

---

## Phase-Specific Warnings & Roadmap Allocation

| Feature / Topic | Likely Pitfall | Prevention / Mitigation | Recommended Target Phase |
|-----------------|----------------|-------------------------|--------------------------|
| **Git Timeline Backend & Indexer** | Process spawn starvation, git lock collisions, slow plumbing lookups | Plumbing worker, commit metadata cache, LRU cache, read-only git show | **Phase 1: Git Planning Time-Travel Engine** |
| **Interactive Scrubber & Diff Visualizer** | Graph node teleportation, dirty working tree phantom diffs, slider lag | Coordinate anchoring, 3-state domain model (Historical vs Head vs Working), diff animations | **Phase 2: Timeline Scrubber & Graph Diffing UI** |
| **Agent Telemetry Parser & Model Pricing** | OOM from mega JSONL logs, token price inaccuracies, floating point drift | Streaming readline parser, integer micro-cent accounting, multi-tier pricing schema | **Phase 3: Agent Run Telemetry Ingestion & Cost Engine** |
| **Spectrogram Waterfall Analytics** | DOM element bloat, chart scrolling lag, theme invariant violations | Canvas 2D / virtualized rendering, LOD bucketing, theme token integration | **Phase 4: Token/Cost Spectrogram & Waterfall Station** |
| **Single-File Report Exporter** | Network dependency leakage, XSS via `</script>`, file size bloat, broken offline view | 100% asset inlining, JSON Unicode escaping, headless offline smoke tests | **Phase 5: Standalone Interactive Report Exporter** |

---

## Sources & Confidence Assessment

- **Confidence:** HIGH
- **Sources Verified:**
  - Git plumbing specifications (`git-show`, `git-log --raw`, `rev-parse`)
  - Node.js `child_process` and `stream/promises` memory benchmarks
  - `@xyflow/react` v12 & `@antv/g6` v5 dynamic layout stability constraints
  - Modern LLM provider pricing and caching models (Anthropic Claude 3.5/3.7, OpenAI GPT-4o)
  - W3C Content Security Policy Level 3 & HTML5 single-file packaging specs
  - Existing `gsd-viz` codebase architecture (`packages/server/src/parser/`, `packages/web/src/store/`, `theme/src/tokens.css`)
