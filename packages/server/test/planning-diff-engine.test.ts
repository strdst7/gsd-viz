import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PlanningDiffEngine } from '../src/services/planning-diff-engine.js';
import type { ProjectSnapshot, Phase, Plan, Requirement } from '@gsd-viz/shared';

function createMockSnapshot(overrides?: Partial<ProjectSnapshot>): ProjectSnapshot {
  return {
    workspaceRoot: '/test-workspace',
    projectName: 'test-project',
    milestones: [],
    phases: [],
    requirements: [],
    state: {
      activePhase: null,
      activePlan: null,
      currentPosition: '',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 0,
        completedPhases: 0,
        totalPlans: 0,
        completedPlans: 0,
        totalRequirements: 0,
        completedRequirements: 0,
        percentComplete: 0,
      },
    },
    lastUpdated: new Date().toISOString(),
    ...overrides,
  };
}

describe('PlanningDiffEngine (TIME-03, D-03)', () => {
  let engine: PlanningDiffEngine;

  beforeEach(() => {
    engine = new PlanningDiffEngine();
  });

  describe('Identical Snapshots', () => {
    it('produces zero delta metrics and all unchanged statuses when comparing identical snapshots', () => {
      const planA: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: ['REQ-01'],
        files_modified: ['src/app.ts'],
        status: 'completed',
        tasks: [
          { name: 'Task 1', type: 'auto', status: 'completed', files: ['src/app.ts'] },
          { name: 'Task 2', type: 'auto', status: 'completed', files: ['src/app.ts'] },
        ],
      };

      const phaseA: Phase = {
        number: 1,
        name: 'Initialization',
        slug: '01-init',
        status: 'completed',
        goal: 'Project setup',
        requirements: ['REQ-01'],
        plans: [planA],
      };

      const reqA: Requirement = {
        id: 'REQ-01',
        title: 'Initial Setup',
        status: 'completed',
      };

      const snapshot1 = createMockSnapshot({
        phases: [phaseA],
        requirements: [reqA],
      });

      const snapshot2 = createMockSnapshot({
        phases: [JSON.parse(JSON.stringify(phaseA))],
        requirements: [JSON.parse(JSON.stringify(reqA))],
      });

      const diff = engine.computeDiff(snapshot1, snapshot2, {
        fromCommit: 'commitA',
        toCommit: 'commitB',
      });

      // Verify commit linkage
      assert.equal(diff.fromCommit, 'commitA');
      assert.equal(diff.toCommit, 'commitB');

      // Verify summary metrics are all 0
      assert.equal(diff.summary.changedPlanCount, 0);
      assert.equal(diff.summary.addedTaskCount, 0);
      assert.equal(diff.summary.completedTaskCount, 0);
      assert.equal(diff.summary.requirementTransitionsCount, 0);
      assert.equal(diff.summary.phasesAdded, 0);
      assert.equal(diff.summary.phasesModified, 0);
      assert.equal(diff.summary.phasesRemoved, 0);

      // Verify phase status
      assert.equal(diff.phases.length, 1);
      assert.equal(diff.phases[0].status, 'unchanged');
      assert.equal(diff.phases[0].phaseNumber, 1);

      // Verify plan status
      assert.equal(diff.phases[0].plans.length, 1);
      assert.equal(diff.phases[0].plans[0].status, 'unchanged');
      assert.equal(diff.phases[0].plans[0].tasksAdded, 0);
      assert.equal(diff.phases[0].plans[0].tasksCompleted, 0);

      // Verify requirement transition
      assert.equal(diff.requirements.length, 1);
      assert.equal(diff.requirements[0].transition, 'unchanged');
      assert.equal(diff.requirements[0].id, 'REQ-01');
    });
  });

  describe('Added Phase & Plan Diffing', () => {
    it('detects added phase and added plan with accurate task counts', () => {
      const existingPhase: Phase = {
        number: 1,
        name: 'Core',
        slug: '01-core',
        status: 'completed',
        requirements: [],
        plans: [
          {
            id: '01',
            phase: '1',
            plan: '01',
            wave: 1,
            depends_on: [],
            requirements: [],
            files_modified: [],
            status: 'completed',
            tasks: [{ name: 'Task 1', type: 'auto', status: 'completed', files: [] }],
          },
        ],
      };

      const newPhase: Phase = {
        number: 2,
        name: 'Feature X',
        slug: '02-feature-x',
        status: 'in-progress',
        requirements: [],
        plans: [
          {
            id: '01',
            phase: '2',
            plan: '01',
            wave: 1,
            depends_on: [],
            requirements: [],
            files_modified: ['src/feature.ts'],
            status: 'in-progress',
            tasks: [
              { name: 'Task A', type: 'auto', status: 'completed', files: ['src/feature.ts'] },
              { name: 'Task B', type: 'auto', status: 'pending', files: ['src/feature.ts'] },
              { name: 'Task C', type: 'auto', status: 'pending', files: ['src/feature.ts'] },
            ],
          },
        ],
      };

      const fromSnapshot = createMockSnapshot({
        phases: [existingPhase],
      });

      const toSnapshot = createMockSnapshot({
        phases: [existingPhase, newPhase],
      });

      const diff = engine.computeDiff(fromSnapshot, toSnapshot);

      assert.equal(diff.summary.phasesAdded, 1);
      assert.equal(diff.summary.phasesModified, 0);
      assert.equal(diff.summary.phasesRemoved, 0);
      assert.equal(diff.summary.changedPlanCount, 1);
      assert.equal(diff.summary.addedTaskCount, 3);
      assert.equal(diff.summary.completedTaskCount, 1);

      // Check phase deltas
      assert.equal(diff.phases.length, 2);

      const p1Delta = diff.phases.find((p) => String(p.phaseNumber) === '1');
      assert.ok(p1Delta);
      assert.equal(p1Delta.status, 'unchanged');

      const p2Delta = diff.phases.find((p) => String(p.phaseNumber) === '2');
      assert.ok(p2Delta);
      assert.equal(p2Delta.status, 'added');
      assert.equal(p2Delta.statusBefore, undefined);
      assert.equal(p2Delta.statusAfter, 'in-progress');
      assert.equal(p2Delta.plans.length, 1);

      const planDelta = p2Delta.plans[0];
      assert.equal(planDelta.status, 'added');
      assert.equal(planDelta.tasksAdded, 3);
      assert.equal(planDelta.tasksCompleted, 1);
    });

    it('detects newly added plan in an existing phase', () => {
      const plan1: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: [],
        files_modified: [],
        status: 'completed',
        tasks: [{ name: 'Task 1', type: 'auto', status: 'completed', files: [] }],
      };

      const plan2: Plan = {
        id: '02',
        phase: '1',
        plan: '02',
        wave: 2,
        depends_on: ['01'],
        requirements: [],
        files_modified: ['src/new.ts'],
        status: 'planned',
        tasks: [
          { name: 'Task 2.1', type: 'auto', status: 'pending', files: [] },
          { name: 'Task 2.2', type: 'auto', status: 'pending', files: [] },
        ],
      };

      const fromPhase: Phase = {
        number: 1,
        name: 'Phase 1',
        slug: '01-p1',
        status: 'in-progress',
        requirements: [],
        plans: [plan1],
      };

      const toPhase: Phase = {
        number: 1,
        name: 'Phase 1',
        slug: '01-p1',
        status: 'in-progress',
        requirements: [],
        plans: [plan1, plan2],
      };

      const diff = engine.computeDiff(
        createMockSnapshot({ phases: [fromPhase] }),
        createMockSnapshot({ phases: [toPhase] })
      );

      assert.equal(diff.summary.phasesModified, 1);
      assert.equal(diff.summary.changedPlanCount, 1);
      assert.equal(diff.summary.addedTaskCount, 2);
      assert.equal(diff.summary.completedTaskCount, 0);

      const pDelta = diff.phases[0];
      assert.equal(pDelta.status, 'modified');
      assert.equal(pDelta.plans.length, 2);

      const p2Delta = pDelta.plans.find((p) => p.planId === '02');
      assert.ok(p2Delta);
      assert.equal(p2Delta.status, 'added');
      assert.equal(p2Delta.tasksAdded, 2);
    });
  });

  describe('Modified Phase & Plan Diffing', () => {
    it('detects status progression from in-progress to completed with completed tasks', () => {
      const planBefore: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: [],
        files_modified: ['src/app.ts'],
        status: 'in-progress',
        tasks: [
          { name: 'Task 1', type: 'auto', status: 'completed', files: ['src/app.ts'] },
          { name: 'Task 2', type: 'auto', status: 'pending', files: ['src/app.ts'] },
        ],
      };

      const planAfter: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: [],
        files_modified: ['src/app.ts'],
        status: 'completed',
        tasks: [
          { name: 'Task 1', type: 'auto', status: 'completed', files: ['src/app.ts'] },
          { name: 'Task 2', type: 'auto', status: 'completed', files: ['src/app.ts'] },
        ],
      };

      const phaseBefore: Phase = {
        number: 1,
        name: 'Phase 1',
        slug: '01-phase',
        status: 'in-progress',
        requirements: [],
        plans: [planBefore],
      };

      const phaseAfter: Phase = {
        number: 1,
        name: 'Phase 1',
        slug: '01-phase',
        status: 'completed',
        requirements: [],
        plans: [planAfter],
      };

      const diff = engine.computeDiff(
        createMockSnapshot({ phases: [phaseBefore] }),
        createMockSnapshot({ phases: [phaseAfter] })
      );

      assert.equal(diff.summary.phasesModified, 1);
      assert.equal(diff.summary.changedPlanCount, 1);
      assert.equal(diff.summary.completedTaskCount, 1);
      assert.equal(diff.summary.addedTaskCount, 0);

      const pDelta = diff.phases[0];
      assert.equal(pDelta.status, 'modified');
      assert.equal(pDelta.statusBefore, 'in-progress');
      assert.equal(pDelta.statusAfter, 'completed');

      const plDelta = pDelta.plans[0];
      assert.equal(plDelta.status, 'modified');
      assert.equal(plDelta.statusBefore, 'in-progress');
      assert.equal(plDelta.statusAfter, 'completed');
      assert.equal(plDelta.tasksCompleted, 1);
    });

    it('detects new tasks added to an existing plan and modifies plan status', () => {
      const planBefore: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: [],
        files_modified: ['src/a.ts'],
        status: 'in-progress',
        tasks: [{ name: 'Task 1', type: 'auto', status: 'completed', files: [] }],
      };

      const planAfter: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: [],
        files_modified: ['src/a.ts', 'src/b.ts'],
        status: 'in-progress',
        tasks: [
          { name: 'Task 1', type: 'auto', status: 'completed', files: [] },
          { name: 'Task 2 (New)', type: 'auto', status: 'completed', files: [] },
        ],
      };

      const phase: Phase = {
        number: 1,
        name: 'P1',
        slug: '01-p1',
        status: 'in-progress',
        requirements: [],
        plans: [planBefore],
      };

      const phaseAfter: Phase = {
        ...phase,
        plans: [planAfter],
      };

      const diff = engine.computeDiff(
        createMockSnapshot({ phases: [phase] }),
        createMockSnapshot({ phases: [phaseAfter] })
      );

      assert.equal(diff.summary.addedTaskCount, 1);
      assert.equal(diff.summary.completedTaskCount, 1);
      assert.equal(diff.summary.changedPlanCount, 1);

      const plDelta = diff.phases[0].plans[0];
      assert.equal(plDelta.status, 'modified');
      assert.equal(plDelta.tasksAdded, 1);
      assert.equal(plDelta.tasksCompleted, 1);
    });
  });

  describe('Requirement Transitions Diffing', () => {
    it('correctly classifies added, completed, regressed, removed, and unchanged requirements', () => {
      const reqCompletedEarlier: Requirement = {
        id: 'REQ-01',
        title: 'Already Completed',
        status: 'completed',
      };

      const reqNowCompleted: Requirement = {
        id: 'REQ-02',
        title: 'Becomes Completed',
        status: 'pending',
      };

      const reqRegressed: Requirement = {
        id: 'REQ-03',
        title: 'Regresses',
        status: 'completed',
      };

      const reqRemoved: Requirement = {
        id: 'REQ-04',
        title: 'Deleted Req',
        status: 'in-progress',
      };

      const fromSnapshot = createMockSnapshot({
        requirements: [reqCompletedEarlier, reqNowCompleted, reqRegressed, reqRemoved],
      });

      const toSnapshot = createMockSnapshot({
        requirements: [
          { ...reqCompletedEarlier },
          { ...reqNowCompleted, status: 'completed' },
          { ...reqRegressed, status: 'blocked' },
          { id: 'REQ-05', title: 'Brand New Req', status: 'pending' },
        ],
      });

      const diff = engine.computeDiff(fromSnapshot, toSnapshot);

      assert.equal(diff.summary.requirementTransitionsCount, 4);

      const r1 = diff.requirements.find((r) => r.id === 'REQ-01');
      assert.ok(r1);
      assert.equal(r1.transition, 'unchanged');

      const r2 = diff.requirements.find((r) => r.id === 'REQ-02');
      assert.ok(r2);
      assert.equal(r2.transition, 'completed');
      assert.equal(r2.statusBefore, 'pending');
      assert.equal(r2.statusAfter, 'completed');

      const r3 = diff.requirements.find((r) => r.id === 'REQ-03');
      assert.ok(r3);
      assert.equal(r3.transition, 'regressed');
      assert.equal(r3.statusBefore, 'completed');
      assert.equal(r3.statusAfter, 'blocked');

      const r4 = diff.requirements.find((r) => r.id === 'REQ-04');
      assert.ok(r4);
      assert.equal(r4.transition, 'removed');
      assert.equal(r4.statusBefore, 'in-progress');
      assert.equal(r4.statusAfter, undefined);

      const r5 = diff.requirements.find((r) => r.id === 'REQ-05');
      assert.ok(r5);
      assert.equal(r5.transition, 'added');
      assert.equal(r5.statusBefore, undefined);
      assert.equal(r5.statusAfter, 'pending');
    });
  });

  describe('Removed Phases & Plans Diffing', () => {
    it('detects removed phases and removed child plans', () => {
      const plan1: Plan = {
        id: '01',
        phase: '1',
        plan: '01',
        wave: 1,
        depends_on: [],
        requirements: [],
        files_modified: [],
        status: 'completed',
        tasks: [],
      };

      const plan2: Plan = {
        id: '02',
        phase: '1',
        plan: '02',
        wave: 2,
        depends_on: [],
        requirements: [],
        files_modified: [],
        status: 'planned',
        tasks: [],
      };

      const phase1Before: Phase = {
        number: 1,
        name: 'Phase 1',
        slug: '01-p1',
        status: 'in-progress',
        requirements: [],
        plans: [plan1, plan2],
      };

      const phase2Before: Phase = {
        number: 2,
        name: 'Phase 2 (Scrapped)',
        slug: '02-scrapped',
        status: 'planned',
        requirements: [],
        plans: [
          {
            id: '01',
            phase: '2',
            plan: '01',
            wave: 1,
            depends_on: [],
            requirements: [],
            files_modified: [],
            status: 'planned',
            tasks: [],
          },
        ],
      };

      const fromSnapshot = createMockSnapshot({
        phases: [phase1Before, phase2Before],
      });

      const toSnapshot = createMockSnapshot({
        phases: [
          {
            ...phase1Before,
            plans: [plan1], // plan2 removed
          },
        ],
      });

      const diff = engine.computeDiff(fromSnapshot, toSnapshot);

      assert.equal(diff.summary.phasesRemoved, 1);
      assert.equal(diff.summary.phasesModified, 1);
      assert.equal(diff.summary.changedPlanCount, 2); // plan2 in p1, and plan1 in p2

      const p1Delta = diff.phases.find((p) => String(p.phaseNumber) === '1');
      assert.ok(p1Delta);
      assert.equal(p1Delta.status, 'modified');
      const removedPlanDelta = p1Delta.plans.find((p) => p.planId === '02');
      assert.ok(removedPlanDelta);
      assert.equal(removedPlanDelta.status, 'removed');

      const p2Delta = diff.phases.find((p) => String(p.phaseNumber) === '2');
      assert.ok(p2Delta);
      assert.equal(p2Delta.status, 'removed');
      assert.equal(p2Delta.plans[0].status, 'removed');
    });
  });
});
