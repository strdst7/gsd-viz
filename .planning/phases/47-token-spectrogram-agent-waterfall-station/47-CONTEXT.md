# Phase 47 Context: Token Spectrogram & Agent Waterfall Station

## Phase Overview
- **Phase Number:** 47
- **Phase Name:** Token Spectrogram & Agent Waterfall Station
- **Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter
- **Goal:** Deliver high-density, interactive telemetry dashboards featuring Canvas 2D cost spectrograms, tool execution waterfalls, and context saturation monitors.
- **Requirements Covered:** TELEM-04, TELEM-05, TELEM-06

---

## Decisions Locked

### 1. UI Layout & Placement
- **Location:** Integrated as an expandable `AgentTelemetryDrawer` on the right side of the screen with a fast toggle icon and live readout in `BottomTelemetryBar.tsx`.
- **Theme Invariant Guarantee:** Uses `--theme-corner-radius`, `--theme-accent`, and `--theme-clip-cut` with zero hardcoded Tailwind `rounded-*` classes.

### 2. High-Density Token/Cost Spectrogram (Canvas 2D)
- **Rendering Mechanism:** Canvas 2D matrix rendering with devicePixelRatio normalization for 60 FPS buttery smoothness even with hundreds of turns.
- **Heatmap Palette:** Dynamically samples the active morphological theme palette (e.g. amber for Blueprint CAD, cyan/magenta for Wipeout, monochrome amber for SCADA) mapping token density into color intensity.
- **Interactivity:** Canvas mouse tracking with precise hover tooltips detailing turn number, prompt vs completion tokens, USD cost, and tool call breakdown.

### 3. Agent Execution Waterfall Swimlane
- **Swimlane Architecture:** Sequential Gantt-style timeline visualization of agent turns and individual tool call spans (`run_command`, `read_file`, `write_file`, etc.) with start time, duration, and execution status badges.
- **Context Saturation & Efficiency Metrics:**
  - Context saturation meter indicating % of model context window consumed (warning indicator when > 70%).
  - Efficiency ratio display (tokens per task completed) to track model economy.
