# Architecture Research: Milestone v2.1 Integration & System Topology

**Domain:** Visual Management & AI Telemetry Dashboard (`gsd-viz`)  
**Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter  
**Researched:** 2026-11-29  
**Confidence:** HIGH  

---

## Executive Summary

Milestone v2.1 expands `gsd-viz` from a real-time reactive project visualizer into a temporal analysis, operational AI cost telemetry observatory, and portable publishing platform. 

The core challenge of v2.1 is integrating three distinct high-density capabilities without compromising existing core invariants:
1. **60 FPS Bidirectional Rendering & Invariant Theming:** Preserving morphological tokens (`data-theme`, `data-geometry`) across interactive graphs and exported artifacts.
2. **Strict Read-Only Non-Destructive Integrity:** Analyzing historical `.planning` states and live agent runs without mutating underlying repository files or locking the git tree.
3. **Pluggable Viewport Architecture:** Integrating temporal diff overlays into `@xyflow/react` and `@antv/g6` through the existing `IGraphPlugin` micro-architecture and `IViewportDriver` contracts.

This document articulates the concrete system boundaries, integration points with existing Fastify server routes, chokidar watcher queues, Zustand stores, and graph plugins, alongside data flow models and dependency-ordered implementation phases.

---

## System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                   Web Presentation Layer                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  Top / Bottom Shell Controls                                                           │
│  ├── TimelineScrubberControl (Play/Pause, Slider, Commit/State Step, Branch Pins)      │
│  ├── TelemetryDashboard (Agent Waterfall, Token Spectrogram, Cost/Model Metrics)       │
│  └── ReportExporterModal (Theme selector, Viewport/Topology bake, HTML/SVG Generator)  │
│                                                                                        │
│  Graph Canvas & Viewport Plugins (IGraphPlugin / IViewportDriver)                      │
│  ├── Plan Graph (React Flow)  <── GraphPluginErrorBoundary ──>  DiffDecoratorLayer     │
│  ├── Macro Graph (AntV G6)   <── UnifiedMinimap (Radar)    ──>  DiffDecoratorLayer     │
│  └── Spatial Galaxy (3D)                                                               │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              Client State & Stores (Zustand)                           │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  project-store.ts (Extended with Temporal & Telemetry Slices)                          │
│  ├── Active Mode: Live (SSE-driven) vs. Scrubbing (Virtual State Snapshot)             │
│  ├── Timeline Slice: timelineIndex, historicalSnapshots, diffLedger (add/mod/del)      │
│  └── Telemetry Slice: activeAgentRuns, tokenWaterfall, costAggregates                  │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ (REST / SSE / WebWorker)
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               Server & Service Layer (Node)                            │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  Fastify Endpoints:                                                                    │
│  ├── GET /api/timeline/revisions       (Git commit log & planning diff tree)           │
│  ├── GET /api/timeline/snapshot/:hash  (Virtual ProjectSnapshot at git revision)       │
│  ├── GET /api/telemetry/runs           (Agent execution records & token usage)         │
│  └── GET /api/telemetry/stream         (Live SSE for active agent run chunks)          │
│                                                                                        │
│  New & Augmented Backend Services:                                                     │
│  ├── GitTimelineService: Reads git history of .planning/ without worktree disruption   │
│  ├── PlanningDiffEngine: Structural AST/Object diffing between snapshots               │
│  ├── AgentTelemetryWatcher: Monitors agent execution logs, token logs, and .planning   │
│  └── ReportPackagerService: Bundles client assets + embedded JSON state into 1 HTML    │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Boundaries & Integration Points

### 1. Project Timeline Scrubber & Visual Graph Diffing

#### Server Integration
- **New Service:** `packages/server/src/services/git-timeline-service.ts`
  - Utilizes `simple-git` or low-level child process `git log -- .planning` and `git show <hash>:.planning/...` to read planning history without checking out files into the developer's working directory.
  - Maintains an in-memory cache of parsed historical snapshots indexed by commit hash.
- **New Service:** `packages/server/src/analytics/planning-diff-engine.ts`
  - Computes `GraphDiffResult`:
    ```typescript
    export interface GraphDiffResult {
      baseCommit: string;
      targetCommit: string;
      addedPhases: string[];
      removedPhases: string[];
      modifiedPhases: Array<{
        number: string | number;
        statusChanged?: { from: Status; to: Status };
        plansDiff: { added: string[]; removed: string[]; modified: string[] };
      }>;
      addedPlans: string[];
      removedPlans: string[];
      modifiedPlans: Array<{
        id: string;
        statusChanged?: { from: Status; to: Status };
        tasksChanged?: { completed: number; total: number };
      }>;
    }
    ```
- **New Routes:** `packages/server/src/routes/timeline-api.ts`
  - `GET /api/timeline/revisions` (returns chronological list of commits modifying `.planning`)
  - `GET /api/timeline/snapshot/:commit` (returns synthetic `ProjectSnapshot` reconstructed from that git tree)
  - `GET /api/timeline/diff?from=:fromCommit&to=:toCommit` (returns `GraphDiffResult`)

#### Store Integration (`project-store.ts`)
- The store introduces a `timeline` state slice:
  - `isScrubbing: boolean`
  - `scrubPosition: number` (0.0 to 1.0 or commit index)
  - `scrubCommitHash: string | null`
  - `virtualSnapshot: ProjectSnapshot | null`
  - `activeDiff: GraphDiffResult | null`
- **Selector Integration:**
  - `useProjectSnapshot()` returns `isScrubbing ? virtualSnapshot : liveSnapshot`.
  - Views consume this transparently: Gantt, Kanban, Tree, and Graphs re-render without view-specific code changes.

#### Graph Plugin & Canvas Integration (`IGraphPlugin`)
- Visual graph diffing must NOT break the `IGraphPlugin` contract.
- A new visual overlay plugin/decorator `DiffDecoratorLayer` hooks into the active graph container:
  - **Added nodes/edges:** Neon green outline / pulsing glow (`var(--status-completed)` with animated stroke-dasharray).
  - **Modified nodes:** Yellow / amber scanlines (`var(--status-in-progress)`).
  - **Removed nodes:** Rendered as translucent ghost wireframes (`opacity: 0.35`, dashed red outline).
- Works cleanly across both `@xyflow/react` (via custom React Flow node wrappers) and `@antv/g6` (via custom G6 node state mapping `diff-added`, `diff-modified`, `diff-removed`).

---

### 2. Agent Run Telemetry & Token/Cost Spectrogram

#### Server Integration
- **New Service:** `packages/server/src/services/telemetry-service.ts`
  - Inspects agent logs / session logs in `.planning/` or agent execution directories (e.g. `.agents/`, `.gemini/`, or `gsd-core` run traces).
  - Parses tool call traces, model identifiers (Claude 3.7 Sonnet, Claude 3.5 Haiku, Gemini 2.0 Flash, GPT-4o), input tokens, output tokens, cache read/write tokens, and execution durations.
- **Watcher Augmentation:** `packages/server/src/watcher/planning-watcher.ts`
  - Augments chokidar watch patterns to monitor agent run logs or trace events.
- **SSE Hub Integration:** `packages/server/src/streaming/sse-hub.ts`
  - Emits new SSE event types: `TELEMETRY_RUN_STARTED`, `TELEMETRY_CHUNK_RECEIVED`, `TELEMETRY_RUN_COMPLETED`.
- **Shared Types:** `packages/shared/src/types/telemetry.ts`
  ```typescript
  export interface AgentTurnTelemetry {
    turnId: string;
    timestamp: number;
    agentName: string;
    model: string;
    phase?: string;
    plan?: string;
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    estimatedCostUsd: number;
    durationMs: number;
    toolCalls: Array<{
      toolName: string;
      durationMs: number;
      status: 'success' | 'error';
    }>;
  }
  ```

#### Web Presentation
- **New Component Tree:** `packages/web/src/components/telemetry/`
  - `TelemetryDashboard.tsx`: High-level summary of milestone spend, token volume, and agent efficiency.
  - `TokenSpectrogram.tsx`: High-density canvas/SVG spectrogram showing token intensity and cache hit ratios over time.
  - `AgentWaterfall.tsx`: Interactive horizontal waterfall timeline (similar to Chrome DevTools Network tab) showing parallel tool executions, context expansion, and model latency per phase/plan.
  - Supports tactile morphological styling (analog audio theme VU meters for token bandwidth, SCADA LED gauges for cost threshold warnings).

---

### 3. Standalone Interactive Single-File Report Exporter

#### Architecture & Delivery Model
- Must output a self-contained `.html` file that can be opened locally via `file://` or hosted on static storage (S3/Cloudflare Pages) with:
  1. Embedded SVG/Canvas topology graph and snapshot data.
  2. Inlined CSS tokens for all 18 themes and 10 morphologies (`data-theme`, `data-geometry`).
  3. Interactive DOM viewer: searchable phase list, markdown summaries, token/cost rollup, and status metrics.
  4. Zero external network dependencies (no unpkg/CDN calls required for basic inspection).

#### Integration Points
- **Client Exporter Engine:** `packages/web/src/lib/exporter/report-generator.ts`
  - Generates the report client-side (via WebWorker or dynamic template synthesis) or queries `GET /api/reports/export`.
  - Serializes current Zustand state: active snapshot, computed metrics, telemetry summary, and project health stats into an inlined `<script id="gsd-snapshot-data" type="application/json">` payload.
  - Inlines a lightweight runtime script (`report-runtime.js`) that handles theme toggling, search filtering, and SVG pan/zoom without loading full heavy dependencies.

---

## Data Flow & State Lifecycle

### 1. Timeline Scrubbing Data Flow

```
[User drags Scrubber] ──> projectStore.setScrubPosition(pct)
                                │
                                ▼
                       Commit Index Lookup
                                │
          ┌─────────────────────┴─────────────────────┐
     Cache Hit                                   Cache Miss
          │                                           │
          ▼                                           ▼
Fetch from Store Cache                    Fetch /api/timeline/snapshot/:hash
          │                                           │
          └─────────────────────┬─────────────────────┘
                                │
                                ▼
                   Store sets virtualSnapshot
                                │
                                ▼
                 PlanningDiffEngine calculates Diff
             (added / modified / removed nodes & plans)
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
  GraphCanvas             Gantt / Kanban          Minimap Radar
 (Diff Overlays)        (Historic Slices)       (Ghost Entities)
```

### 2. Live Agent Telemetry Data Flow

```
Agent Execution ──> Log/Trace File Written ──> PlanningWatcher detects change
                                                        │
                                                        ▼
                                                DebounceQueue (75ms)
                                                        │
                                                        ▼
                                             TelemetryParserService
                                                        │
                                                        ▼
                                             SSEHub broadcast event:
                                            'TELEMETRY_CHUNK_RECEIVED'
                                                        │
                                                        ▼
                                                 useSSE Hook (Web)
                                                        │
                                                        ▼
                                            projectStore.appendTelemetry
                                                        │
                                      ┌─────────────────┴─────────────────┐
                                      ▼                                   ▼
                              AgentWaterfall                      TokenSpectrogram
                            (Canvas RAF update)                 (Cache Ratio Meter)
```

---

## Patterns to Follow

### Pattern 1: Non-Destructive Git History Inspection
**What:** Read historical `.planning/` revisions using `git show <hash>:<path>` instead of checking out branches or tags.  
**Why:** The developer is often running `gsd-viz` concurrently with live AI agent runs. Running `git checkout` would clobber uncommitted working tree changes, fail with dirty tree errors, or interrupt active plans.  
**Example Implementation:**
```typescript
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function readHistoricalPlanningFile(
  workspaceRoot: string,
  commitHash: string,
  relativePath: string
): Promise<string> {
  const gitPath = relativePath.replace(/\\/g, '/');
  const { stdout } = await execFileAsync(
    'git',
    ['show', `${commitHash}:${gitPath}`],
    { cwd: workspaceRoot, maxBuffer: 10 * 1024 * 1024 }
  );
  return stdout;
}
```

### Pattern 2: Virtual Snapshot Selection via Store Proxy
**What:** Views and graph engines should not have branching `if (isScrubbing) { ... } else { ... }` code littered across components.  
**When:** The store exposes standard unified getters:
```typescript
export const useActiveSnapshot = () => useProjectStore((s) => 
  s.isScrubbing && s.virtualSnapshot ? s.virtualSnapshot : s.snapshot
);
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Heavy React Flow Re-Mounting on Every Scrub Tick
- **Why bad:** If dragging the timeline slider unmounts and remounts the entire React Flow / G6 canvas on every frame (60 times a second), the UI will freeze, garbage collector will spike, and canvas contexts will crash.
- **Instead:** Keep canvas instances mounted. Update node data attributes (`diffStatus: 'added' | 'modified' | 'removed' | 'normal'`) and trigger smooth element transitions via CSS classes and Canvas RAF passes.

### Anti-Pattern 2: Dynamic Cloud CDN Bundling for Offline Exporter
- **Why bad:** Injecting `<script src="https://unpkg.com/...">` into the standalone exported HTML fails completely when opened in air-gapped enterprise environments, VPNs, or airplanes without internet.
- **Instead:** Embed self-contained inline SVG topology, pure CSS themes, and a minimal vanilla JS interaction script directly within the exported document.

---

## Suggested Build Order (Phase Progression)

Dependencies dictate a 4-phase rollout:

```mermaid
flowchart TD
    P1["Phase 1: Git History Extraction & Snapshot Diff Engine"] --> P2["Phase 2: Timeline Scrubber UI & Graph Diff Overlay"]
    P3["Phase 3: Agent Run Telemetry & Token Spectrogram"]
    P1 --> P4["Phase 4: Standalone Interactive Single-File Exporter"]
    P2 --> P4
    P3 --> P4
```

1. **Phase 1: Git History Extraction & Snapshot Diff Engine (Server & Shared)**
   - Create shared schemas in `packages/shared/src/types/timeline.ts` and `events.ts`.
   - Implement `GitTimelineService` and `PlanningDiffEngine` in `packages/server`.
   - Implement Fastify routes: `/api/timeline/revisions`, `/api/timeline/snapshot/:hash`, `/api/timeline/diff`.
   - Test with repository git histories.

2. **Phase 2: Interactive Timeline Scrubber & Visual Graph Diffing (Web)**
   - Add timeline state slice to `project-store.ts`.
   - Build `TimelineScrubberControl` with step controls, play/pause, and commit markers in the shell.
   - Implement `DiffDecoratorLayer` for `@xyflow/react` and `@antv/g6` plugins.
   - Ensure visual diff styling respects `data-theme` and `data-geometry`.

3. **Phase 3: Agent Run Telemetry & Token/Cost Spectrogram (Server & Web)**
   - Implement `TelemetryService` and log parser in `packages/server`.
   - Wire SSE telemetry event streaming.
   - Build `TelemetryDashboard`, `AgentWaterfall`, and `TokenSpectrogram` UI components with morphological metrics.

4. **Phase 4: Standalone Interactive Single-File Report Exporter (Full Stack)**
   - Build `ReportPackagerService` and client export dialog.
   - Bundle self-contained static HTML renderer with inlined snapshot data, CSS themes, and interactive topology.
   - Add verification suite ensuring exported single-file artifacts run offline via `file://`.
