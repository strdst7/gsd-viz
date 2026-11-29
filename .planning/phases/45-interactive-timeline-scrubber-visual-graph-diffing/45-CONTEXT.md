# Phase 45 Context: Interactive Timeline Scrubber & Visual Graph Diffing

## Phase Overview
- **Phase Number:** 45
- **Phase Name:** Interactive Timeline Scrubber & Visual Graph Diffing
- **Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter
- **Goal:** Enable users to scrub through project history interactively and inspect morphological visual diff overlays across React Flow, AntV G6, Kanban, and Gantt views.
- **Requirements Covered:** TIME-01, TIME-04, TIME-05

---

## Decisions Locked

### 1. UI Placement & Transport Controls
- **Anchor Location:** Integrated into `BottomTelemetryBar.tsx` as an expandable HUD transport strip with Play, Pause, Step Backward, Step Forward, and Scrub slider controls.
- **Cross-View Synchronization:** Modifying the temporal slider updates the global Zustand virtual snapshot proxy (`useActiveSnapshot()`), causing all active views (React Flow DAG, Macro G6, Kanban, Gantt, Tree) to seamlessly reflect the selected historical revision.

### 2. Diff Visualization & Layout Stability
- **Diff Decorator Layer:** Pluggable `DiffDecoratorLayer` in graph renderers (React Flow and AntV G6):
  - `added` = Neon green pulse border / badge.
  - `modified` = Amber scanline / badge indicator.
  - `removed` = Ghost wireframe silhouette (preserves layout coordinates so nodes do not collapse or teleport).
- **Theme Invariant Guarantee:** Adheres strictly to active theme morphology tokens (`--theme-accent`, `--theme-clip-cut`, `data-geometry`) with zero hardcoded Tailwind radius or colors.

### 3. State Management & Playback
- **Temporal Slice in Zustand (`project-store.ts`):**
  - Manages `isScrubbing`, `activeCommitHash`, `playbackSpeed`, `isPlaying`.
  - Timer-based playback tick stepping through commit history with Web Audio click feedback on step transitions.
- **Fast-path Caching:** Client-side caching of retrieved historical snapshots to ensure instant, stutter-free slider response.
