# Technology Stack: Milestone v2.1

**Project:** `gsd-viz`  
**Milestone:** v2.1 — Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter  
**Researched:** 2026-11-29  
**Focus:** Targeted additions & modifications for Git/Planning timeline scrubbing, AI Agent token/waterfall telemetry, and self-contained offline interactive HTML report generation.

---

## Recommended Stack Additions

### 1. Git Timeline Scrubbing & Diffing (Backend: `@gsd-viz/server`)

| Technology | Version | Purpose | Why Recommended |
|---|---|---|---|
| `simple-git` | `^4.1.0` | Git log parsing, branch/tag commit history traversal, ref checkout / file extraction from historical tree objects. | Pure Node.js wrapper over system `git` with Promise API. Avoids native compilation pitfalls (unlike `nodegit` / `libgit2` bindings) across Windows/Linux/macOS platforms. Handles non-destructive reads via `git show <commit>:<path>`. |
| `diff` | `^9.0.0` | Computing line/patch diffs between planning state snapshots (`ROADMAP.md`, `STATE.md`, `PLAN.md`) across git revisions. | De facto standard JavaScript diffing engine (`jsdiff`). Lightweight, zero dependencies, full TypeScript definitions (`@types/diff`), supports structured patch creation and character/word/line diffs. |

### 2. Agent Run Telemetry & Token/Cost Spectrogram (Backend Parser & Frontend Viz)

| Technology | Version | Purpose | Why Recommended |
|---|---|---|---|
| `zod` | `^3.24.2` *(already installed)* | Telemetry payload schema definition & validation across `@gsd-viz/shared`. | Existing shared contract foundation. Standardizes agent session events: turn sequence, tool execution waterfall, token counts (`prompt_tokens`, `completion_tokens`, `cached_tokens`), and compute cost calculation. |
| `@visx/scale` + `@visx/axis` | `^4.0.0` | High-precision time and linear/log scales for multi-tier token waterfalls and cost spectrograms in `@gsd-viz/web`. | Modular, unopinionated React primitives by Airbnb. Unlike monolithic chart engines, Visx components output raw SVG/Canvas primitives that cleanly inherit `gsd-viz`'s root `data-geometry` tokens and custom morphological theme engines without styling conflicts. |

### 3. Standalone Interactive Report Exporter (Offline Bundler & Snapshot Engine)

| Technology | Version | Purpose | Why Recommended |
|---|---|---|---|
| `vite-plugin-singlefile` | `^2.3.4` | Bundling the client-side report viewer and runtime into a single, self-contained HTML artifact (HTML + CSS + JS inlined, zero external network calls). | Integrates directly with Vite 6. Inlines all assets (base64 fonts, svgs, stylesheets, worker bundles) cleanly into an independent executable HTML file that can be sent or opened anywhere offline. |
| `html-to-image` | `^1.11.13` | Rendering client-side DOM/SVG snapshots of interactive graph topologies and token spectrograms into embeddable vector/raster cards. | Pure TS/JS implementation using SVG foreignObject and Canvas. Zero server-side browser dependencies (Puppeteer/Playwright unnecessary), runs directly inside the user's browser during export. |

---

## Supporting Libraries & Shared Types

| Library | Version | Scope | Purpose | When to Use |
|---|---|---|---|---|
| `@types/diff` | `^7.0.2` | `@gsd-viz/server` (devDependencies) | Type definitions for `diff` library. | Build-time type checking for diff operations on historical planning markdown. |
| `zod` | `^3.24.2` | `@gsd-viz/shared` (dependencies) | Schema definition for `GitCommitSnapshot`, `PhaseDiffDelta`, `AgentTelemetrySession`, `TokenWaterfallEvent`, `ExportReportOptions`. | Universal contract across client and server. |

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|---|---|---|---|
| **Git Engine** | `simple-git` (`^4.1.0`) | `nodegit` / `isomorphic-git` | `nodegit` requires native C++ compilation (`libgit2`) which frequently breaks across OS builds (especially Windows dev environments). `isomorphic-git` implements a JS git client but struggles with certain modern git config features, packfile formats, and submodule structures compared to wrapping the installed git binary. |
| **Telemetry Spectrogram** | `@visx/*` (`^4.0.0`) | `Chart.js` / `Recharts` / `ECharts` | Monolithic chart libraries introduce heavy default DOM/canvas canvas scaffolding, custom tooltips, and opinionated styling that clash with `gsd-viz`'s six custom morphological themes (`dieter_rams`, `wipeout`, `scada_defense`, etc.) and root `data-geometry` cascade. Visx provides pure mathematical scales and layout helpers for native React SVGs. |
| **Offline Report Generation** | `vite-plugin-singlefile` + dynamic JSON payload injection | Server-side Puppeteer / Chromium headless PDF/HTML export | Running headless Chrome on the backend introduces severe deployment bloat (hundreds of MBs of binaries), memory spikes, and containerization pain. Client-driven standalone single-file generation produces an interactive offline HTML app with live graph pan/zoom and theme switching. |
| **Diffing Engine** | `diff` (`^9.0.0`) | `git diff` raw CLI output only | CLI diffing is convenient for git trees, but memory-cached GSD timeline scrubbing requires comparing synthetic virtual milestones, parsed ASTs, and unsaved in-memory state against git revisions. Having a JS diff library allows uniform AST and text diffing. |

---

## Integration Architecture & Data Flow

### 1. Git Timeline Scrubber Architecture
- **Route:** `GET /api/projects/:id/timeline` & `GET /api/projects/:id/timeline/diff?from=<sha>&to=<sha>`
- **Backend Service:** `packages/server/src/services/git-timeline-service.ts` uses `simple-git` to walk git commits touching `.planning/` paths (`.planning/ROADMAP.md`, `.planning/STATE.md`, `.planning/phases/**`).
- **Diff Computation:** `diff.diffLines` calculates patch deltas between revisions. Server streams structured phase mutations:
  ```typescript
  export interface PhaseGraphDiff {
    addedPhases: string[];
    removedPhases: string[];
    modifiedPhases: Array<{
      phaseId: string;
      planDeltas: Array<{ planId: string; statusChange?: string }>;
    }>;
  }
  ```
- **Graph Replay:** `@gsd-viz/web` timeline scrubber slider updates Zustand `project-store.ts` with the historical commit SHA, triggering topological diff coloring across React Flow / AntV G6 phase nodes (Green = Added, Red = Removed, Amber = Modified).

### 2. Agent Run Telemetry & Waterfall Spectrogram
- **Stream Ingestion:** `packages/server/src/watcher/planning-watcher.ts` or dedicated webhook/event endpoint receives telemetry logs generated during agent tool calls (`gsd_run`, subagent prompts, token counts).
- **Metric Computation:** Aggregates input tokens, output tokens, cached tokens, execution duration per turn, and calculated USD model costs (e.g. Claude 3.5 Sonnet / Gemini 2.0 Pro / GPT-4o pricing matrices).
- **Spectrogram Rendering:** `@gsd-viz/web` renders a high-density, theme-morphological timeline waterfall utilizing `@visx/scale` for log/linear duration bins and token spectrogram bars.

### 3. Standalone Report Exporter
- **Export Trigger:** User clicks "Export Offline Report" in UI or triggers via CLI/API.
- **Payload Packaging:** The server bundles current project metadata, planning graph AST, timeline diff history, and telemetry logs into a single compressed JSON data block.
- **Single-File Artifact:** The Vite build pipeline uses `vite-plugin-singlefile` to bundle a lightweight standalone reader shell that injects the JSON payload into `window.__GSD_REPORT_DATA__`, producing a portable `.html` file that executes fully offline with theme styling, interactive graphs, and telemetry views intact.

---

## Installation Commands

### Server Dependencies (`packages/server`)
```bash
npm install simple-git@^4.1.0 diff@^9.0.0 -w @gsd-viz/server
npm install -D @types/diff@^7.0.2 -w @gsd-viz/server
```

### Web Dependencies (`packages/web`)
```bash
npm install @visx/scale@^4.0.0 @visx/axis@^4.0.0 html-to-image@^1.11.13 -w @gsd-viz/web
npm install -D vite-plugin-singlefile@^2.3.4 -w @gsd-viz/web
```

---

## What NOT to Add (Anti-Stack Guidelines)

1. **Do NOT add native C++ git packages (`nodegit`, `libgit2`)**: They break Windows CI/dev setups and have fragile node-gyp build dependencies.
2. **Do NOT add headless browser automation (`puppeteer`, `playwright`) for reports**: Heavyweight, prone to memory leaks, and breaks container portability. Offline reports must be bundled client-side via `vite-plugin-singlefile` or template hydration.
3. **Do NOT introduce heavyweight charting frameworks (`echarts`, `recharts`, `chart.js`)**: They bundle their own canvas/DOM layout models and CSS variables, fighting `gsd-viz`'s 6 custom morphological themes (`imperial_bridge`, `dieter_rams`, `scada_defense`, etc.). Stick to modular `@visx` scales or custom SVG components.
4. **Do NOT add heavyweight ORMs or databases**: Git repository history and `.planning/` directory markdown files remain the canonical store. All diff and telemetry indexing must remain lightweight and ephemeral or cached in memory.
