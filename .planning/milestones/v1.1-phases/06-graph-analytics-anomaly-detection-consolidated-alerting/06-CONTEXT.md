# Phase 6: Graph Analytics, Anomaly Detection & Consolidated Alerting — Context & Decisions

**Phase:** 6
**Mode:** mvp
**Goal:** Provide automated topological and structural auditing to detect circular blockers, orphaned tasks, milestone drift, and bottleneck plans with debounced alert consolidation.
**Requirements:** ALERT-01, ALERT-02, ALERT-03, ALERT-04
**Created:** 2026-11-10

## Decisions Locked

### 1. Graph Analytics & Anomaly Detection Engines (`packages/server` & `packages/web`)
- **Tarjan's Strongly Connected Components (SCC) Cycle Detector (ALERT-01):**
  - Scans plan dependency graphs across typed `BLOCKS` / `depends_on` edges.
  - Distinguishes strict blocking prerequisites from informational references (`REFERENCES`) to avoid false positives.
  - Discovers all cycle components with their exact circular path sequence (e.g. `02-01` → `02-02` → `02-01`).
- **Orphan Task & Requirement Audit (ALERT-02):**
  - Identifies requirements listed in `REQUIREMENTS.md` that are never mapped to any roadmap phase or plan.
  - Identifies plans or tasks that reference non-existent requirements or dependencies.
- **Betweenness Centrality & Milestone Drift (ALERT-03):**
  - Implements Brandes' algorithm to compute betweenness centrality for all nodes in the DAG.
  - Highlights structural bottleneck plans (high centrality nodes whose delay halts the largest subgraph).
  - Calculates milestone drift by comparing planned wave progress against actual completed tasks.

### 2. Alert Consolidation & Multi-Model Deduplication Engine (ALERT-04)
- **Fingerprinting:** Each alert receives a deterministic SHA-256 fingerprint based on `[type, targetId, ruleSignature]`.
- **Hysteresis Stabilization Window (3.5s):**
  - Buffer incoming anomalies during active agent execution bursts.
  - If a transient condition self-resolves within 3.5s (e.g. an agent writes file A before file B), suppress the alert completely to eliminate alert fatigue.
- **Alert Consolidation:** Group related alerts into actionable incident summaries (e.g. "3 tasks blocked by circular dependency in Phase 2").

### 3. Alerts Panel & UI Presentation
- **Notification Center in Header:**
  - Alert bell icon with unread badge count and status indicator (amber for warnings, rose for critical blockers).
  - Dropdown / Slide-over sheet listing consolidated alerts with severity filters, one-click jump to the affected plan, and markdown preview drawer trigger.
- **Canvas Overlay:**
  - Graph nodes and Gantt bars involved in active alerts show subtle warning pulses or badge indicators.
