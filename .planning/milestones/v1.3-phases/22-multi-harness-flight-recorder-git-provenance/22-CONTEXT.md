# Phase 22 Context: Multi-Harness Flight Recorder & Git Provenance

## Goal
Build a git provenance scanning engine on the backend and an interactive Flight Recorder timeline view on the frontend. Automatically detect and visualize which AI coding harness (Antigravity, Claude Code, OpenCode, Pi, Ilmucode, or Manual) executed each commit, plan, and phase.

## User Decisions & Preferences
1. **Interface Placement**:
   - Dedicated primary view mode in `ViewModeTabs.tsx` (`flight`) alongside Fleet, Graph, 3D, Kanban, etc.
   - Distinct Harness Badges integrated directly into the `PlanInspectorDrawer.tsx` and commit logs.
2. **Detection Heuristics**:
   - Commit author signatures & `Co-authored-by` git trailers (e.g. `Co-authored-by: Claude <...>`, `Antigravity`, `OpenCode`).
   - Git commit messages, scope tags, and prefixes (e.g. `docs(phase-X)`, `feat(milestone)`, `gsd-quick`).
   - GSD `STATE.md`, `VERIFICATION.md`, and `.planning` metadata logs.

## Architecture & Integration Points
- **Backend API**:
  - `GET /api/provenance/feed`: Analyzes git log and returns structured events with detected harness (`antigravity`, `opencode`, `claude`, `pi`, `ilmucode`, `manual`), phase associations, commit hashes, timestamps, and messages.
- **Frontend Views**:
  - `FlightRecorderView.tsx`: Chronological timeline with harness filter chips, phase markers, and commit details.
  - `HarnessBadge.tsx`: Visual badge component with agent logos/colors.
  - Integration into `ViewModeTabs.tsx`, `MasterLayout.tsx`, and `PlanInspectorDrawer.tsx`.
