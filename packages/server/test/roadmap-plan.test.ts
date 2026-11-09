import { describe, it } from 'node:test';
import assert from 'node:assert';
import { parseRoadmap } from '../src/parser/roadmap.js';
import { parsePlan } from '../src/parser/plan.js';

describe('ROADMAP.md and PLAN.md parsers', () => {
  const sampleRoadmap = `# Roadmap: gsd-viz

## Overview
High-performance visual management dashboard.

## Phases
- [x] **Phase 1: Core E2E Walking Skeleton** - Resilient AST parser and UI shell
- [ ] **Phase 2: Interactive 2D Graph Visualizer** - React Flow DAG and state streaming

## Phase Details

### Phase 1: Core E2E Walking Skeleton
**Goal**: Deliver a functional vertical slice.
**Mode:** mvp
**Scope**: Server setup and AST parsers.
**Depends on**: Nothing
**Requirements**: INGEST-01, INGEST-02
**Success Criteria**:
  1. Server starts and responds.
  2. AST parser extracts plans.
**Plans**: 2 plans

Plans:
- [x] 01-01-PLAN.md — Fastify server foundation
- [ ] 01-02-PLAN.md — AST parser engine

### Phase 2: Interactive 2D Graph Visualizer
**Goal**: Provide interactive DAG.
**Mode:** mvp
**Scope**: React Flow canvas.
**Depends on**: Phase 1
**Requirements**: GRAPH2D-01
**Success Criteria**:
  1. DAG renders cleanly.
**Plans**: 1 plan

Plans:
- [ ] 02-01-PLAN.md — React Flow setup
`;

  it('parses ROADMAP.md extracting milestones, phases, and statuses', () => {
    const roadmap = parseRoadmap(sampleRoadmap);
    assert.strictEqual(roadmap.name, 'gsd-viz');
    assert.strictEqual(roadmap.phases.length, 2);

    const p1 = roadmap.phases[0];
    assert.strictEqual(p1.number, 1);
    assert.strictEqual(p1.name, 'Core E2E Walking Skeleton');
    assert.strictEqual(p1.status, 'completed');
    assert.strictEqual(p1.goal, 'Deliver a functional vertical slice.');
    assert.deepStrictEqual(p1.requirements, ['INGEST-01', 'INGEST-02']);

    const p2 = roadmap.phases[1];
    assert.strictEqual(p2.number, 2);
    assert.strictEqual(p2.name, 'Interactive 2D Graph Visualizer');
    assert.strictEqual(p2.status, 'planned');
  });

  const samplePlan = `---
phase: 01-core-e2e-walking-skeleton
plan: 02
wave: 2
depends_on:
  - 01-01
requirements:
  - INGEST-01
  - INGEST-02
files_modified:
  - packages/server/src/parser/roadmap.ts
  - packages/server/src/parser/plan.ts
---

<objective>
Develop AST parser for planning files.
</objective>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Resilient file reader</name>
  <files>packages/server/src/parser/retry.ts</files>
  <action>Implement readFileWithRetry</action>
  <verify>npm test</verify>
  <done>Resilient file reader handles simulated lock failures</done>
</task>

<task type="checkpoint:human-verify" gate="blocking-human">
  <name>Task 2: Visual check</name>
  <files>packages/ui/App.tsx</files>
  <action>Verify UI components</action>
  <verify>Open browser at http://localhost:3000</verify>
  <done>UI is confirmed by human reviewer</done>
</task>

</tasks>
`;

  it('parses PLAN.md frontmatter and tasks blocks', () => {
    const plan = parsePlan(samplePlan, '01-02-PLAN.md');
    assert.strictEqual(plan.phase, '01-core-e2e-walking-skeleton');
    assert.strictEqual(plan.plan, 2);
    assert.strictEqual(plan.wave, 2);
    assert.deepStrictEqual(plan.depends_on, ['01-01']);
    assert.deepStrictEqual(plan.requirements, ['INGEST-01', 'INGEST-02']);
    assert.strictEqual(plan.tasks.length, 2);

    const t1 = plan.tasks[0];
    assert.strictEqual(t1.name, 'Task 1: Resilient file reader');
    assert.strictEqual(t1.type, 'auto');
    assert.deepStrictEqual(t1.files, ['packages/server/src/parser/retry.ts']);
    assert.strictEqual(t1.action, 'Implement readFileWithRetry');
    assert.strictEqual(t1.verify, 'npm test');
    assert.strictEqual(t1.done, 'Resilient file reader handles simulated lock failures');

    const t2 = plan.tasks[1];
    assert.strictEqual(t2.name, 'Task 2: Visual check');
    assert.strictEqual(t2.type, 'checkpoint');
  });
});
