# Phase 20 Context: GSD Diagnostic Engine & Health Station

## Goal
Implement a deterministic health diagnostic engine wrapping `gsd-tools check` on the Fastify backend, and build an interactive Health Station modal in the frontend (accessible via header & status bar) with an overall Health Score, detailed drift indicators, and safe 1-click remediation actions.

## User Decisions & Preferences
1. **Interface Placement**:
   - Modal overlay toggleable from top header & status bar with tabbed views (`Overview`, `Drift Details`, `Fixes`).
   - Accessible via keyboard shortcut or header telemetry badge.
2. **Diagnostic Check Coverage**:
   - Schema drift check (frontmatter, required sections, valid state YAML via `gsd-tools check verify-schema-drift`).
   - Codebase & context drift check (via `gsd-tools check verify-codebase-drift` / `verify-context-drift`).
   - Orphan plan/summary detection (unindexed files or plans without active phases).
   - Requirements coverage & gap analysis (unmapped REQs via `gsd-tools gap-analysis`).
3. **Remediation Handling**:
   - Safe actions (e.g. re-indexing, taking state snapshot) auto-apply with toast notifications.
   - Any action that touches or modifies existing files requires a confirmation prompt.

## Architecture & Integration Points
- **Backend API**:
  - `GET /api/health/diagnostics`: Runs and aggregates diagnostic checks with debounced caching.
  - `POST /api/health/remediate`: Runs safe deterministic remediation commands via `gsd-tools`.
- **Frontend UI**:
  - `HealthStationModal.tsx`: The modal container with 3 tabs (`Overview`, `Drift Details`, `Fixes`).
  - `HealthBadge.tsx`: Telemetry badge in `GlobalHeader.tsx` and `BottomTelemetryBar.tsx` showing current score (e.g., 98/100, green/amber/red).
  - Web Audio sound triggers for health checks and fix applications.
