# Tutorial: Graph Analytics & Anomaly Detection

One of `gsd-viz`'s standout capabilities is automated structural auditing. The built-in graph analytics engine processes your dependency topology to flag deadlocks, blockers, and coverage gaps before they stall project delivery.

---

## 1. Analytics Architecture

Whenever planning files update, `@gsd-viz/server` runs 4 specialized topological audits:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart TD
    Snapshot["'Project Planning Snapshot'"] --> Tarjan["'1. Tarjan SCC Algorithm'"]
    Snapshot --> Brandes["'2. Brandes Centrality'"]
    Snapshot --> Orphan["'3. Orphan & Integrity Audit'"]
    Snapshot --> Drift["'4. Milestone Drift Detector'"]

    Tarjan -->|"Cycles (Deadlocks)"| Aggregator["'Alert Consolidator'"]
    Brandes -->|"Bottleneck Plans"| Aggregator
    Orphan -->|"Unmapped Requirements"| Aggregator
    Drift -->|"Out-of-Sync Phases"| Aggregator

    Aggregator --> API["'/api/analytics/alerts'"]
    API --> UI["'Header Alert Pill & Anomaly Drawer'"]

    style Snapshot fill:#0f172a,stroke:#3b82f6,stroke-width:2px,color:#ffffff
    style Tarjan fill:#7f1d1d,stroke:#ef4444,stroke-width:1px,color:#ffffff
    style Brandes fill:#78350f,stroke:#f59e0b,stroke-width:1px,color:#ffffff
    style Orphan fill:#312e81,stroke:#6366f1,stroke-width:1px,color:#ffffff
    style Drift fill:#3b0764,stroke:#c084fc,stroke-width:1px,color:#ffffff
    style Aggregator fill:#1e1e2e,stroke:#10b981,stroke-width:2px,color:#ffffff
    style UI fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#ffffff
```

---

## 2. Anomaly Classifications

### 2.1 Dependency Cycles (`Tarjan's SCC`)
- **Severity**: `CRITICAL`
- **Definition**: Mutual circular dependencies where Plan A requires Plan B, and Plan B requires Plan A (or complex loops like $A \to B \to C \to A$).
- **Impact**: Execution waves stall because no node in the cycle can be dispatched safely.
- **Resolution**: Break the loop by splitting shared utilities into a preceding foundation plan.

### 2.2 Bottleneck Plans (`Brandes Betweenness Centrality`)
- **Severity**: `WARNING`
- **Definition**: A plan with high betweenness centrality ($> 0.3$) that sits on the critical path of numerous independent sub-branches.
- **Impact**: Any delay or deviation in this plan cascades to delay the entire milestone.
- **Resolution**: Prioritize this plan in early waves or parallelize subtasks.

### 2.3 Orphan Nodes & Broken Links
- **Severity**: `WARNING` / `INFO`
- **Definition**:
  - A plan refers to a prerequisite ID that does not exist in `.planning/`.
  - A requirement defined in `REQUIREMENTS.md` is never linked or fulfilled by any plan.
- **Resolution**: Clean up outdated IDs or generate a targeted plan to cover orphan requirements.

### 2.4 Milestone Drift
- **Severity**: `INFO` / `WARNING`
- **Definition**: Discrepancy between phases outlined in `ROADMAP.md` vs phase directories discovered on disk.
- **Resolution**: Run `/gsd-phase` or `/gsd-plan-phase` to sync roadmap definitions.

---

## 3. Investigating Alerts in the UI

1. Look at the **Top Navigation Bar**. When anomalies are detected, a pulsing alert counter appears (e.g. `⚠️ 2 ALERTS`).
2. Click the alert pill to open the **Anomaly Drawer**.
3. Each item provides:
   - **Type**: `CYCLE`, `BOTTLENECK`, `ORPHAN_REQUIREMENT`, or `DRIFT`.
   - **Affected Nodes**: Direct links to offending plans.
   - **Remediation Recommendation**: Actionable steps to restore graph integrity.

---

## 4. Querying Analytics via API

You can programmatically integrate anomaly checks into CI/CD pipelines:

```bash
curl -s http://localhost:3001/api/analytics/alerts | jq .
```

Example JSON Response:
```json
{
  "timestamp": "2026-11-24T14:00:00.000Z",
  "summary": {
    "total": 1,
    "critical": 0,
    "warning": 1,
    "info": 0
  },
  "anomalies": [
    {
      "id": "anomaly-bottleneck-02-01",
      "type": "bottleneck",
      "severity": "warning",
      "title": "Critical Bottleneck Detected: Plan 02-01",
      "description": "Plan 02-01 has a betweenness centrality score of 0.42. 8 downstream plans depend on its completion.",
      "nodeIds": ["02-01"]
    }
  ],
  "bottlenecks": [
    { "nodeId": "02-01", "centrality": 0.42 }
  ]
}
```
