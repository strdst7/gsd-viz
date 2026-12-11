import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { parseState } from '../src/parser/state.js';
import { parseRequirements } from '../src/parser/requirements.js';
import { PlanningParserEngine } from '../src/parser/engine.js';
import { ProjectSnapshotSchema } from '@gsd-viz/shared';

describe('STATE.md, REQUIREMENTS.md, and aggregate PlanningParserEngine', () => {
  const sampleState = `---
gsd_state_version: '1.0'
status: in-progress
progress:
  total_phases: 9
  completed_phases: 1
  total_plans: 27
  completed_plans: 2
  percent: 8
---

# Project State

## Current Position

Phase: 1 of 9 (Core E2E Walking Skeleton)
Plan: 2 of 4 in current phase
Status: In progress

## Accumulated Context

### Decisions

- [Phase 1]: Ingest core files via Fastify SSE.
- [Phase 1 Plan 01]: Enforced path sandboxing.

### Blockers/Concerns

- None yet.
`;

  it('parses STATE.md extracting frontmatter progress metrics and markdown body decisions/position', () => {
    const state = parseState(sampleState);
    assert.strictEqual(state.metrics.totalPhases, 9);
    assert.strictEqual(state.metrics.completedPhases, 1);
    assert.strictEqual(state.metrics.totalPlans, 27);
    assert.strictEqual(state.metrics.completedPlans, 2);
    assert.strictEqual(state.metrics.percentComplete, 8);
    assert.match(state.currentPosition || '', /Phase: 1 of 9/);
    assert.strictEqual(state.decisions.length, 2);
    assert.strictEqual(state.decisions[0], '[Phase 1]: Ingest core files via Fastify SSE.');
    assert.strictEqual(state.blockers.length, 0); // "None yet." should be treated as empty
  });

  const sampleReqs = `# Requirements: gsd-viz

## v1 Requirements

### Ingestion & AST Parser Engine

- [ ] **INGEST-01**: Parser extracts metadata from ROADMAP.md.
- [x] **INGEST-06**: Strict filesystem sandboxing.

### Real-Time Streaming & Server Hub

- [x] **STREAM-01**: Fastify v5 server runs on a configurable port.

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| INGEST-01 | Phase 1 | Pending |
| INGEST-06 | Phase 1 | Complete |
| STREAM-01 | Phase 1 | Complete |
`;

  it('parses REQUIREMENTS.md extracting categories, IDs, descriptions, and traceability', () => {
    const reqs = parseRequirements(sampleReqs);
    assert.strictEqual(reqs.length, 3);

    const r1 = reqs.find((r) => r.id === 'INGEST-01');
    assert.ok(r1);
    assert.strictEqual(r1.title, 'INGEST-01');
    assert.strictEqual(r1.description, 'Parser extracts metadata from ROADMAP.md.');
    assert.strictEqual(r1.category, 'Ingestion & AST Parser Engine');
    assert.strictEqual(r1.status, 'pending');
    assert.strictEqual(r1.phase, 'Phase 1');

    const r6 = reqs.find((r) => r.id === 'INGEST-06');
    assert.ok(r6);
    assert.strictEqual(r6.status, 'completed');
  });

  it('aggregates workspace planning directory into valid ProjectSnapshot schema', async () => {
    // We can run PlanningParserEngine against the actual workspace root!
    const workspaceRoot = path.resolve(process.cwd(), '../..');
    const engine = new PlanningParserEngine(workspaceRoot);
    const snapshot = await engine.parseWorkspace();

    assert.ok(snapshot.workspaceRoot);
    assert.ok(snapshot.projectName);
    assert.ok(Array.isArray(snapshot.phases));
    assert.ok(snapshot.phases.length > 0);
    assert.ok(Array.isArray(snapshot.requirements));
    assert.ok(snapshot.requirements.length > 0);
    assert.ok(snapshot.state);

    // Validate with Zod schema from shared
    const validated = ProjectSnapshotSchema.parse(snapshot);
    assert.strictEqual(validated.projectName, snapshot.projectName);

    // Verify milestone plan scoping and archived phase parsing
    assert.ok(snapshot.milestones.length > 0);
    const activeMilestone = snapshot.milestones.find((m) => m.id === 'v1.4');
    if (activeMilestone) {
      assert.ok(activeMilestone.phases.length > 0);
      // Active milestone v1.4 should only contain its own phases (24..28)
      assert.ok(activeMilestone.phases.every((p) => p.number >= 24 && p.number <= 28));
      assert.ok(activeMilestone.phases[0].plans.length > 0);
    }

    const archivedMilestone = snapshot.milestones.find((m) => m.id === 'v1.0');
    if (archivedMilestone) {
      assert.ok(archivedMilestone.phases.length > 0);
      assert.ok(archivedMilestone.phases.some((p) => p.plans && p.plans.length > 0));
    }
  });

  it('serves parsed project data via Fastify endpoints (/api/project, /api/project/summary, /api/phases/:number)', async () => {
    const { createServer } = await import('../src/server.js');
    const { server } = await createServer({
      workspaceRoot: path.resolve(process.cwd(), '../..'),
      heartbeatIntervalMs: 0,
    });

    try {
      // 1. GET /api/project
      const projRes = await server.inject({
        method: 'GET',
        url: '/api/project',
      });
      assert.strictEqual(projRes.statusCode, 200);
      const projJson = projRes.json();
      assert.ok(projJson.projectName);
      assert.ok(Array.isArray(projJson.phases));
      assert.ok(projJson.phases.length > 0);

      // 2. GET /api/project/summary
      const summaryRes = await server.inject({
        method: 'GET',
        url: '/api/project/summary',
      });
      assert.strictEqual(summaryRes.statusCode, 200);
      const summaryJson = summaryRes.json();
      assert.ok(summaryJson.projectName);
      assert.ok(summaryJson.totalPhases > 0);
      assert.ok(summaryJson.state);

      // 3. GET /api/phases/:firstAvailablePhaseNumber
      const targetPhase = projJson.phases.find((p: any) => p.plans && p.plans.length > 0) || projJson.phases[0];
      const targetPhaseNum = targetPhase.number;
      const phaseRes = await server.inject({
        method: 'GET',
        url: `/api/phases/${targetPhaseNum}`,
      });
      assert.strictEqual(phaseRes.statusCode, 200);
      const phaseJson = phaseRes.json();
      assert.strictEqual(Number(phaseJson.number), Number(targetPhaseNum));
      if (targetPhase.plans && targetPhase.plans.length > 0) {
        assert.ok(phaseJson.plans.length > 0);
      }
    } finally {
      await server.close();
    }
  });
});
