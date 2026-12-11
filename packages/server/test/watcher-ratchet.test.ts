import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DebounceQueue } from '../src/watcher/debounce-queue.js';
import { StateRatchet, hashString } from '../src/watcher/state-ratchet.js';

describe('DebounceQueue', () => {
  it('coalesces rapid pushes within 75ms sliding window', async () => {
    const flushed: string[] = [];
    const queue = new DebounceQueue<string>({
      windowMs: 75,
      maxWaitMs: 250,
      onFlush: (items) => {
        for (const item of items.values()) {
          flushed.push(item);
        }
      },
    });

    queue.push('fileA', 'update-1');
    await new Promise((r) => setTimeout(r, 30));
    queue.push('fileA', 'update-2');
    await new Promise((r) => setTimeout(r, 30));
    queue.push('fileA', 'update-3');

    // Total elapsed: 60ms; within 75ms timer, so nothing flushed yet
    assert.equal(flushed.length, 0);

    // Wait until 75ms window expires
    await new Promise((r) => setTimeout(r, 90));

    // Should have flushed only the latest item
    assert.equal(flushed.length, 1);
    assert.equal(flushed[0], 'update-3');

    queue.dispose();
  });

  it('guarantees flush within maxWaitMs cap (250ms) under continuous writes', async () => {
    let flushCount = 0;
    const queue = new DebounceQueue<string>({
      windowMs: 75,
      maxWaitMs: 200, // test with 200ms cap
      onFlush: () => {
        flushCount++;
      },
    });

    const startTime = Date.now();
    queue.push('fileB', 'start');

    // Repeatedly push every 40ms to continuously reset the 75ms window
    const interval = setInterval(() => {
      queue.push('fileB', `pulse-${Date.now()}`);
    }, 40);

    // Wait 250ms (exceeding maxWaitMs of 200ms)
    await new Promise((r) => setTimeout(r, 260));
    clearInterval(interval);

    assert.ok(flushCount >= 1, `Expected at least 1 flush due to maxWaitMs cap, got ${flushCount}`);
    queue.dispose();
  });

  it('immediate flush() pushes all pending entries immediately', async () => {
    const flushed: string[] = [];
    const queue = new DebounceQueue<string>({
      windowMs: 200,
      maxWaitMs: 500,
      onFlush: (items) => {
        for (const item of items.values()) {
          flushed.push(item);
        }
      },
    });

    queue.push('k1', 'val1');
    queue.push('k2', 'val2');
    assert.equal(queue.size, 2);

    await queue.flush();
    assert.equal(flushed.length, 2);
    assert.ok(flushed.includes('val1'));
    assert.ok(flushed.includes('val2'));
    assert.equal(queue.size, 0);

    queue.dispose();
  });
});

describe('StateRatchet', () => {
  it('computes SHA-256 section hashes for PLAN documents', () => {
    const ratchet = new StateRatchet();
    const planContent = `---
phase: 01
plan: 01
wave: 1
---

<objective>Test objective</objective>

<tasks>
<task type="auto">
  <name>Task 1</name>
</task>
</tasks>
`;

    const hashes = ratchet.extractSectionHashes('01-01-PLAN.md', planContent);
    assert.ok(hashes.fullHash);
    assert.ok(hashes.sectionHashes['frontmatter']);
    assert.ok(hashes.sectionHashes['tasks']);
    assert.ok(hashes.sectionHashes['task-0']);
    assert.ok(hashes.sectionHashes['objective']);
  });

  it('suppresses event emission if file content is identical (unchanged hash)', () => {
    const ratchet = new StateRatchet();
    const content = '# Roadmap\n\n## Overview\nOverview text';

    const event1 = ratchet.processFileChange('ROADMAP.md', content);
    assert.ok(event1, 'First change should emit an event');

    const event2 = ratchet.processFileChange('ROADMAP.md', content);
    assert.equal(event2, null, 'Identical content must be suppressed by ratchet');
  });

  it('emits PLAN_UPDATED when task or frontmatter changes in a PLAN file', () => {
    const ratchet = new StateRatchet();
    const contentV1 = `---
phase: 01
plan: 01
wave: 1
---

<tasks>
- [ ] Task 1
</tasks>
`;
    const event1 = ratchet.processFileChange('01-01-PLAN.md', contentV1);
    assert.equal(event1?.type, 'PLAN_UPDATED');

    const contentV2 = `---
phase: 01
plan: 01
wave: 1
---

<tasks>
- [x] Task 1
</tasks>
`;
    const event2 = ratchet.processFileChange('01-01-PLAN.md', contentV2);
    assert.equal(event2?.type, 'PLAN_UPDATED');
    const planData = event2?.payload as any;
    assert.equal(planData.tasks[0].status, 'completed');
  });

  it('emits STATE_SNAPSHOT when STATE.md changes', () => {
    const ratchet = new StateRatchet();
    const stateContent = `---
gsd_state_version: 1.0
progress:
  total_phases: 3
  completed_phases: 1
---

## Current Position
Phase: 2
Plan: 02-01
`;
    const event = ratchet.processFileChange('STATE.md', stateContent);
    assert.equal(event?.type, 'STATE_SNAPSHOT');
    const payload = event?.payload as any;
    assert.equal(payload.state.activePhase, '2');
    assert.equal(payload.state.activePlan, '02-01');
  });

  it('emits FILE_CHANGED on unlink', () => {
    const ratchet = new StateRatchet();
    const event = ratchet.processFileUnlink('.planning/phases/01/tmp.md');
    assert.equal(event.type, 'FILE_CHANGED');
    const payload = event.payload as any;
    assert.equal(payload.action, 'unlink');
  });
});

describe('PlanningWatcher & Fastify server integration', () => {
  it('initializes PlanningWatcher on server start and closes cleanly', async () => {
    const { createServer } = await import('../src/server.js');
    const { server, planningWatcher, sseHub } = await createServer({
      workspaceRoot: process.cwd(),
      enableWatcher: true,
    });

    assert.ok(planningWatcher);
    assert.equal(typeof planningWatcher.flush, 'function');
    assert.equal(typeof planningWatcher.close, 'function');
    assert.equal(typeof planningWatcher.triggerRefresh, 'function');

    // Test POST /api/refresh
    const res = await server.inject({
      method: 'POST',
      url: '/api/refresh',
    });
    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.status, 'ok');

    await server.close();
  });
});


