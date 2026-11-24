import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoadmap } from '../src/parser/roadmap.js';
import { PlanningParserEngine } from '../src/parser/engine.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

describe('Active & In-Progress Milestone and Phase Discovery', () => {
  test('parseRoadmap extracts active in-progress milestone from checklist and heading', () => {
    const roadmapMd = `# Roadmap: test-app

## Milestones

- [x] **v1.0 Baseline** - Initial release. [View Archive](milestones/v1.0-ROADMAP.md)
- [ ] **v1.1 Advanced Analytics** - In progress milestone with real-time charts.

---

## Milestone v1.1: Advanced Analytics

### Phase 10: Realtime Charts
**Goal:** Render live telemetry charts
**Requirements:** REQ-10
**Status:** In Progress

### Phase 11: Export Engine
**Goal:** Export CSV and PDF reports
**Requirements:** REQ-11
**Status:** Planned
`;

    const parsed = parseRoadmap(roadmapMd);

    assert.equal(parsed.name, 'test-app');
    assert.ok(parsed.activeMilestone, 'Should identify activeMilestone');
    assert.equal(parsed.activeMilestone?.id, 'v1.1');
    assert.equal(parsed.activeMilestone?.status, 'in-progress');
    assert.equal(parsed.milestoneEntries?.length, 2);
    assert.equal(parsed.milestoneEntries?.[0].status, 'completed');
    assert.equal(parsed.milestoneEntries?.[1].status, 'in-progress');

    // Check phases status
    assert.equal(parsed.phases.length, 2);
    assert.equal(parsed.phases[0].number, 10);
    assert.equal(parsed.phases[0].status, 'in-progress');
    assert.equal(parsed.phases[1].number, 11);
    assert.equal(parsed.phases[1].status, 'planned');
  });

  test('PlanningParserEngine discovers in-progress milestone alongside archived ones', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gsd-test-milestone-'));

    try {
      const planningDir = path.join(tmpDir, '.planning');
      const milestonesDir = path.join(planningDir, 'milestones');
      const phasesDir = path.join(planningDir, 'phases');

      await fs.mkdir(milestonesDir, { recursive: true });
      await fs.mkdir(phasesDir, { recursive: true });

      // Archived v1.0
      await fs.writeFile(
        path.join(milestonesDir, 'v1.0-ROADMAP.md'),
        `# Roadmap: test-app\n\n### Phase 1: Core\n**Goal:** Core app\n`
      );

      // Active ROADMAP.md with v1.1 in-progress
      await fs.writeFile(
        path.join(planningDir, 'ROADMAP.md'),
        `# Roadmap: test-app

## Milestones

- [x] **v1.0 Baseline** - Core.
- [ ] **v1.1 Enterprise Hub** - Multi-repo hub.

---

## Milestone v1.1: Enterprise Hub

### Phase 2: Hub Scanner
**Goal:** Workspace scanner
**Status:** In Progress
`
      );

      // STATE.md
      await fs.writeFile(
        path.join(planningDir, 'STATE.md'),
        `---
milestone: v1.1
milestone_name: Enterprise Hub
status: in_progress
---
# State
`
      );

      // Create phase directory for Phase 2
      const phase2Dir = path.join(phasesDir, '02-hub-scanner');
      await fs.mkdir(phase2Dir, { recursive: true });
      await fs.writeFile(
        path.join(phase2Dir, '02-01-PLAN.md'),
        `---
phase: 02-hub-scanner
plan: 1
wave: 1
---
# Plan 02-01
`
      );

      const engine = new PlanningParserEngine(tmpDir);
      const snapshot = await engine.parseWorkspace();

      assert.equal(snapshot.milestones.length, 2);

      const v10 = snapshot.milestones.find((m) => m.id === 'v1.0');
      assert.ok(v10, 'v1.0 should exist in milestones');
      assert.equal(v10?.status, 'completed');

      const v11 = snapshot.milestones.find((m) => m.id === 'v1.1');
      assert.ok(v11, 'v1.1 should exist in milestones');
      assert.equal(v11?.status, 'in-progress');
      assert.equal(v11?.phases.length, 1);
      assert.equal(v11?.phases[0].number, 2);
      assert.equal(v11?.phases[0].status, 'in-progress');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
