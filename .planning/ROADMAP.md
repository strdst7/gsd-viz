# Roadmap — Milestone v1.3: Poly-Harness Command Center, Health Station & Workflow Bridge

## Milestone Goal
Transform `gsd-viz` into a poly-harness command station that seamlessly bridges workflows across heterogeneous AI coding agents (Antigravity, Claude Code, OpenCode, Pi, Ilmucode) through clipboard payload bridging, deterministic GSD state operations, deep git provenance tracking, and an automated GSD Health Doctor.

---

## Phases

### Phase 20: GSD Diagnostic Engine & Health Station
- **Goal**: Implement backend diagnostic aggregation using `gsd-tools check` and build the frontend Health Station modal/view with health scoring, drift indicators, and 1-click safe repairs.
- **Plans**:
  - `20-01-PLAN.md`: Backend diagnostic service wrapping `gsd-tools check` subcommands and caching health reports (`/api/health/diagnostics`).
  - `20-02-PLAN.md`: Frontend Health Station UI with Health Score gauge, drift warnings, and 1-click remediation actions integrated into MasterLayout.
- **Requirements Covered**: `REQ-HLTH-01`, `REQ-HLTH-02`, `REQ-HLTH-03`, `NFR-PERF-01`, `NFR-THEME-01`.

### Phase 21: Contextual Action Command Palette & 1-Click Payload Bridge
- **Goal**: Create an intelligent command palette and payload generator that uses `smart-entry` to suggest next steps and copy ready-to-paste GSD slash commands to the clipboard with audio-visual telemetry.
- **Plans**:
  - `21-01-PLAN.md`: Backend recommendation API calling `smart-entry` and evaluating phase readiness (`/api/actions/recommendations`).
  - `21-02-PLAN.md`: Universal Action Command Palette (`[Ctrl+K]`) with smart recommendations, search, 1-click clipboard payload copy, and synthwave audio feedback.
- **Requirements Covered**: `REQ-ACT-01`, `REQ-ACT-02`, `REQ-ACT-03`, `REQ-ACT-04`, `NFR-SEC-01`, `NFR-THEME-01`.

### Phase 22: Multi-Harness Flight Recorder & Git Provenance
- **Goal**: Build a git provenance analyzer that detects which AI harness executed each commit and phase, rendering agent badges and a chronological Flight Recorder stream.
- **Plans**:
  - `22-01-PLAN.md`: Git provenance analyzer engine parsing commit signatures, commit messages, and GSD phase logs (`/api/provenance/feed`).
  - `22-02-PLAN.md`: Harness Badges in Plan Inspector / Graph cards and a full Flight Recorder timeline view in MasterLayout.
- **Requirements Covered**: `REQ-PROV-01`, `REQ-PROV-02`, `REQ-PROV-03`, `NFR-THEME-01`.

### Phase 23: Deterministic Phase & Milestone Workbench
- **Goal**: Provide UI controls on Kanban, 2D Graph, and Macro DAG to deterministically add, insert, or complete phases via `gsd-tools` backend APIs with safety confirmations and instant SSE updates.
- **Plans**:
  - `23-01-PLAN.md`: Backend REST endpoints for deterministic phase operations (`phase add`, `phase insert`, `phase complete`) with validation.
  - `23-02-PLAN.md`: Frontend Workbench UI controls, phase creation modals with safety confirmation, and reactive SSE synchronization.
- **Requirements Covered**: `REQ-WKB-01`, `REQ-WKB-02`, `REQ-WKB-03`, `NFR-THEME-01`.
