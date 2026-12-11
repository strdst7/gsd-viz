# Phase 44 Research: Git Planning Time-Travel Engine & Snapshot Diffing

**Phase Number:** 44  
**Milestone:** v2.1 — Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter  
**Researched:** 2026-11-29  
**Status:** Complete  

---

## Executive Summary

Phase 44 provides non-destructive git plumbing and structural AST diffing over historical `.planning/` revisions without modifying or locking the working tree. This foundation enables the timeline scrubber and visual graph diffing planned for Phase 45.

Key technical requirements:
- **Non-destructive git plumbing (`TIME-02`)**: Use `simple-git` read-only commands (`git log -- .planning/`, `git show <hash>:<path>`, `git ls-tree -r --name-only <hash> .planning`) to inspect historical revisions. Zero `git checkout` or `git switch`.
- **LRU In-memory Caching (`TIME-02`, D-01)**: Cache up to 50 parsed commit planning trees (`ProjectSnapshot`) to prevent process-spawn thrashing on rapid scrubber slider dragging, especially on Windows.
- **3-State Domain Model (`TIME-06`, D-02)**: Categorize states into `COMMITTED_HISTORICAL`, `COMMITTED_HEAD`, and `DIRTY_WORKING_TREE` so uncommitted disk changes are clearly flagged without phantom diff regressions.
- **Structural AST Diff Calculation (`TIME-03`, D-03)**: Compare two snapshots (`from` and `to`) across phases and plans, classifying status transitions (`added`, `modified`, `removed`, `unchanged`), changed plan counts, task completion deltas, and requirement transitions.

---

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---|---|---|---|---|---|---|
| `simple-git` | npm | 13 yrs | ~15M/wk | https://github.com/steveukx/git-js.git | [OK] | Approved |
| `diff` | npm | 15 yrs | ~45M/wk | https://github.com/kpdecker/jsdiff.git | [OK] | Approved |
| `@types/diff` | npm | 10 yrs | ~10M/wk | https://github.com/DefinitelyTyped/DefinitelyTyped | [OK] | Approved |

**Packages removed due to [SLOP] verdict:** none  
**Packages flagged as suspicious [SUS]:** none  

*All packages are verified against the npm registry with over a decade of continuous maintenance and wide production usage.*

---

## Architectural Patterns & System Flow

```
[Client / UI Scrubber]
        │
        ▼
[Fastify Timeline Routes]
  - GET /api/timeline/commits
  - GET /api/timeline/snapshot/:hash
  - GET /api/timeline/diff?from=A&to=B
        │
        ├──▶ [GitTimelineService]
        │         ├── Checks LRU Cache (capacity 50)
        │         ├── If Dirty: parses disk workspace (.planning/) -> DIRTY_WORKING_TREE
        │         ├── If Committed: executes read-only `git show <hash>:<path>` plumbing
        │         └── Emits ProjectSnapshot with TimelineStateType
        │
        └──▶ [PlanningDiffEngine]
                  ├── Ingests fromSnapshot and toSnapshot
                  ├── Compares phases (added, modified, removed, unchanged)
                  ├── Compares plans and tasks (tasksAdded, tasksCompleted)
                  ├── Compares requirements (transitions)
                  └── Emits TimelineDiffResult
```

### Critical Pitfalls & Mitigations

1. **Process Spawn Starvation (Pitfall 1 in Research):**  
   - *Risk:* Fast slider dragging fires dozens of git CLI queries concurrently, exhausting OS process slots on Windows.  
   - *Mitigation:* Map-based LRU snapshot cache (50 entries) + AbortSignal integration to terminate superseded requests immediately.

2. **Phantom Diffs from Dirty Working Tree (Pitfall 2 in Research):**  
   - *Risk:* Comparing historical commits directly to live disk files produces false "modified" deltas when working tree has uncommitted edits.  
   - *Mitigation:* The 3-state domain model explicitly differentiates `COMMITTED_HISTORICAL`, `COMMITTED_HEAD`, and `DIRTY_WORKING_TREE`. HEAD is compared against the actual committed HEAD tree object, not uncommitted disk files.

3. **Early Historical Commits without `.planning/`:**  
   - *Risk:* Querying commits before GSD was initialized in the repo throws errors on missing files.  
   - *Mitigation:* Graceful fallback returning an empty/initial snapshot rather than a 500 error.
