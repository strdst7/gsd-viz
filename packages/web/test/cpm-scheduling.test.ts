import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCPMSchedule } from '../src/components/temporal/cpm.ts';
import type { Plan } from '@gsd-viz/shared';

describe('CPM/PERT Scheduling Engine', () => {
  test('linear dependency chain marks all nodes as critical path (zero slack)', () => {
    const plans: Plan[] = [
      {
        id: '01-01',
        phase: '01',
        plan: 1,
        wave: 1,
        depends_on: [],
        tasks: [
          { name: 't1', type: 'auto', status: 'completed', files: [] },
          { name: 't2', type: 'auto', status: 'completed', files: [] },
        ], // duration 2
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
      {
        id: '01-02',
        phase: '01',
        plan: 2,
        wave: 2,
        depends_on: ['01-01'],
        tasks: [
          { name: 't1', type: 'auto', status: 'completed', files: [] },
          { name: 't2', type: 'auto', status: 'completed', files: [] },
          { name: 't3', type: 'auto', status: 'completed', files: [] },
        ], // duration 3
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
      {
        id: '01-03',
        phase: '01',
        plan: 3,
        wave: 3,
        depends_on: ['01-02'],
        tasks: [
          { name: 't1', type: 'auto', status: 'completed', files: [] },
        ], // duration 1
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
    ];

    const result = calculateCPMSchedule(plans);

    assert.equal(result.projectDuration, 6); // 2 + 3 + 1
    assert.deepEqual(result.criticalPath, ['01-01', '01-02', '01-03']);

    const n1 = result.nodes.get('01-01')!;
    assert.equal(n1.es, 0);
    assert.equal(n1.ef, 2);
    assert.equal(n1.ls, 0);
    assert.equal(n1.lf, 2);
    assert.equal(n1.slack, 0);
    assert.equal(n1.isCritical, true);

    const n2 = result.nodes.get('01-02')!;
    assert.equal(n2.es, 2);
    assert.equal(n2.ef, 5);
    assert.equal(n2.ls, 2);
    assert.equal(n2.lf, 5);
    assert.equal(n2.slack, 0);
    assert.equal(n2.isCritical, true);

    const n3 = result.nodes.get('01-03')!;
    assert.equal(n3.es, 5);
    assert.equal(n3.ef, 6);
    assert.equal(n3.ls, 5);
    assert.equal(n3.lf, 6);
    assert.equal(n3.slack, 0);
    assert.equal(n3.isCritical, true);
  });

  test('parallel branches identify the longer path as critical and shorter path with positive slack', () => {
    // Branch A: root -> A (duration 4) -> merge
    // Branch B: root -> B (duration 1) -> merge
    const plans: Plan[] = [
      {
        id: 'root',
        phase: '01',
        plan: 1,
        wave: 1,
        depends_on: [],
        tasks: [{ name: 't1', type: 'auto', status: 'completed', files: [] }], // duration 1
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
      {
        id: 'branch-a',
        phase: '01',
        plan: 2,
        wave: 2,
        depends_on: ['root'],
        tasks: [
          { name: 't1', type: 'auto', status: 'completed', files: [] },
          { name: 't2', type: 'auto', status: 'completed', files: [] },
          { name: 't3', type: 'auto', status: 'completed', files: [] },
          { name: 't4', type: 'auto', status: 'completed', files: [] },
        ], // duration 4
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
      {
        id: 'branch-b',
        phase: '01',
        plan: 3,
        wave: 2,
        depends_on: ['root'],
        tasks: [{ name: 't1', type: 'auto', status: 'completed', files: [] }], // duration 1
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
      {
        id: 'merge',
        phase: '01',
        plan: 4,
        wave: 3,
        depends_on: ['branch-a', 'branch-b'],
        tasks: [{ name: 't1', type: 'auto', status: 'completed', files: [] }], // duration 1
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
    ];

    const result = calculateCPMSchedule(plans);

    // root (1) + branch-a (4) + merge (1) = 6
    assert.equal(result.projectDuration, 6);
    assert.deepEqual(result.criticalPath, ['root', 'branch-a', 'merge']);

    const bB = result.nodes.get('branch-b')!;
    assert.equal(bB.es, 1);
    assert.equal(bB.ef, 2);
    // Late start of merge is 5, so LF of branch-b is 5, LS is 4. Slack = 4 - 1 = 3
    assert.equal(bB.lf, 5);
    assert.equal(bB.ls, 4);
    assert.equal(bB.slack, 3);
    assert.equal(bB.isCritical, false);
  });

  test('independent plans without dependencies start at ES = 0', () => {
    const plans: Plan[] = [
      {
        id: 'indep-1',
        phase: '01',
        plan: 1,
        wave: 1,
        depends_on: [],
        tasks: [{ name: 't1', type: 'auto', status: 'completed', files: [] }],
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
      {
        id: 'indep-2',
        phase: '01',
        plan: 2,
        wave: 1,
        depends_on: [],
        tasks: [
          { name: 't1', type: 'auto', status: 'completed', files: [] },
          { name: 't2', type: 'auto', status: 'completed', files: [] },
        ],
        status: 'completed',
        requirements: [],
        files_modified: [],
      },
    ];

    const result = calculateCPMSchedule(plans);
    const n1 = result.nodes.get('indep-1')!;
    const n2 = result.nodes.get('indep-2')!;

    assert.equal(n1.es, 0);
    assert.equal(n2.es, 0);
    assert.equal(n1.ef, 1);
    assert.equal(n2.ef, 2);
    assert.equal(result.projectDuration, 2);
    // indep-2 has duration 2, so it's critical; indep-1 has slack 1
    assert.equal(n2.isCritical, true);
    assert.equal(n1.isCritical, false);
    assert.equal(n1.slack, 1);
  });

  test('handles circular dependencies gracefully without infinite loop (T-03-03)', () => {
    const cyclicPlans: Plan[] = [
      {
        id: 'cycle-1',
        phase: '01',
        plan: 1,
        wave: 1,
        depends_on: ['cycle-2'],
        tasks: [{ name: 't1', type: 'auto', status: 'completed', files: [] }],
        status: 'in-progress',
        requirements: [],
        files_modified: [],
      },
      {
        id: 'cycle-2',
        phase: '01',
        plan: 2,
        wave: 2,
        depends_on: ['cycle-1'],
        tasks: [{ name: 't1', type: 'auto', status: 'completed', files: [] }],
        status: 'in-progress',
        requirements: [],
        files_modified: [],
      },
    ];

    const result = calculateCPMSchedule(cyclicPlans);
    assert.equal(result.hasCycle, true);
    assert.ok(result.nodes.has('cycle-1'));
    assert.ok(result.nodes.has('cycle-2'));
  });
});
