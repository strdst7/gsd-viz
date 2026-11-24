# Requirements — Milestone v1.3: Poly-Harness Command Center, Health Station & Workflow Bridge

## Overview
Milestone v1.3 elevates `gsd-viz` from an observational telemetry dashboard into an active cockpit and bridge for poly-harness vibe-coding. It enables seamless orchestration between diverse AI coding harnesses (Antigravity, Claude Code, OpenCode, Pi, Ilmucode) via non-invasive clipboard payload bridging, deterministic GSD state operations, deep git/harness provenance tracking, and an automated GSD Health Doctor.

---

## Functional Requirements

### 1. GSD Health Station & Diagnostics
- **REQ-HLTH-01**: Backend endpoint `/api/health/diagnostics` that invokes `gsd-tools check` subcommands (`verify-schema-drift`, `verify-codebase-drift`, `verify-context-drift`, `gap-analysis`, `audit-open`) and aggregates results into a structured JSON diagnostic report.
- **REQ-HLTH-02**: Frontend Health Station view/modal displaying an overall "Project Health Score" (0–100), drift indicators, broken dependency warnings, and orphan phase/plan alerts.
- **REQ-HLTH-03**: 1-click deterministic remediation actions for safe, non-destructive filesystem fixes (e.g. re-running `state-snapshot`, clearing orphaned plan caches, re-indexing).

### 2. Contextual Action Palette & 1-Click Payload Bridge
- **REQ-ACT-01**: Backend endpoint `/api/actions/recommendations` that runs `gsd-tools smart-entry` and analyzes current phase/plan completion to recommend the next 1–3 logical GSD workflow steps.
- **REQ-ACT-02**: Universal Action Command Palette accessible via keyboard shortcut (`[Ctrl+K]` / `[Cmd+K]`) or HUD action button across all views and themes.
- **REQ-ACT-03**: 1-click clipboard payload generator that prepares exact, fully-formed GSD slash commands (e.g. `/gsd-plan-phase 20`, `/gsd-execute-phase 20`, `/gsd-code-review`) and prompt arguments.
- **REQ-ACT-04**: Interactive copy confirmation with visual HUD status toast and optional synthwave audio cue (`click`/`phase`) informing the user the prompt is ready to paste into any active agent harness.

### 3. Multi-Harness Flight Recorder & Git Provenance
- **REQ-PROV-01**: Backend git provenance scanner that parses commit messages, author signatures, and GSD phase logs to detect which AI harness executed each commit/phase (e.g. Antigravity, OpenCode, Claude Code, Pi, Ilmucode, Manual).
- **REQ-PROV-02**: Harness Badges and timeline filter in the MasterLayout and Plan Inspector Drawer showing the exact agent provenance for each plan, phase, and git commit.
- **REQ-PROV-03**: Flight Recorder view displaying a chronological event stream of all agent activities, phase transitions, and milestone achievements across the project lifecycle.

### 4. Visual Phase & Milestone Workbench
- **REQ-WKB-01**: Backend REST endpoints to execute deterministic GSD mutations via `gsd-tools` (e.g. `phase add <name>`, `phase insert <num> <name>`, `phase complete <num>`).
- **REQ-WKB-02**: UI controls in Kanban, 2D Graph, and Macro DAG to add or insert a phase directly from the canvas with instant SSE-driven reactive UI updates.
- **REQ-WKB-03**: Safety confirmation dialog before any roadmap or phase filesystem mutation to prevent unintended changes to `.planning/ROADMAP.md`.

---

## Non-Functional Requirements
- **NFR-SEC-01**: Zero unauthorized process injection — all workflow dispatches to LLM agents must be mediated via user clipboard/prompt bridge, strictly respecting external desktop sandbox boundaries.
- **NFR-PERF-01**: Diagnostic checks and git provenance scanning must be debounced and cached so large git histories do not degrade real-time SSE telemetry latency (<50ms response for cached reads).
- **NFR-THEME-01**: All new components (Health Station, Action Palette, Flight Recorder, Workbench Modals) must fully adhere to the Unified `MasterLayout` and render flawlessly across all 11 visual themes (Wipeout, Tokyo Trilogy, Blueprint CAD, Cyberpunk, etc.).
