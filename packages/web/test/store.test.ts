import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { useProjectStore } from '../src/store/project-store.ts';
import type { ProjectSnapshot, Phase, Plan } from '@gsd-viz/shared';

const mockSnapshot: ProjectSnapshot = {
  workspaceRoot: '/mock/workspace',
  projectName: 'mock-gsd',
  milestones: [
    {
      id: 'm1',
      name: 'Milestone 1',
      version: 'v0.1.0',
      status: 'in-progress',
      phases: [],
    },
  ],
  phases: [
    {
      number: 1,
      name: 'core-foundation',
      slug: '01-core-foundation',
      status: 'in-progress',
      goal: 'Deliver core foundation',
      requirements: ['REQ-01', 'REQ-02'],
      plans: [
        {
          id: '01-01',
          phase: '01',
          plan: 1,
          wave: 1,
          depends_on: [],
          requirements: ['REQ-01'],
          files_modified: ['file1.ts'],
          tasks: [
            {
              name: 'Task 1',
              type: 'auto',
              files: ['file1.ts'],
              status: 'completed',
            },
          ],
          status: 'completed',
          objective: 'Core plan 1',
        },
      ],
    },
  ],
  requirements: [
    {
      id: 'REQ-01',
      title: 'Foundation requirement',
      status: 'completed',
      phase: '01',
    },
    {
      id: 'REQ-02',
      title: 'Second requirement',
      status: 'pending',
      phase: '01',
    },
  ],
  state: {
    activePhase: '01-core-foundation',
    activePlan: '01-01',
    currentPosition: 'Phase 1 in progress',
    decisions: ['D-01: use fastify'],
    blockers: [],
    metrics: {
      totalPhases: 1,
      completedPhases: 0,
      totalPlans: 1,
      completedPlans: 1,
      totalRequirements: 2,
      completedRequirements: 1,
      percentComplete: 50,
    },
  },
  lastUpdated: '2026-11-10T00:00:00Z',
};

describe('ProjectStore', () => {
  test('initializes with empty state and loads snapshot', () => {
    const store = useProjectStore.getState();
    assert.equal(store.projectSnapshot, null);
    assert.equal(store.connectionState, 'disconnected');

    store.setSnapshot(mockSnapshot);

    const updated = useProjectStore.getState();
    assert.deepEqual(updated.projectSnapshot, mockSnapshot);
    assert.equal(updated.selectedPhaseId, '01-core-foundation');
  });

  test('updates connection state', () => {
    const store = useProjectStore.getState();
    store.setConnectionState('connected');
    assert.equal(useProjectStore.getState().connectionState, 'connected');

    store.setConnectionState('reconnecting');
    assert.equal(useProjectStore.getState().connectionState, 'reconnecting');
  });

  test('incremental phase update updates targeted phase without wiping snapshot', () => {
    const store = useProjectStore.getState();
    store.setSnapshot(mockSnapshot);

    const updatedPhase: Phase = {
      ...mockSnapshot.phases[0],
      status: 'completed',
      goal: 'Updated Goal',
    };

    store.updatePhase(updatedPhase);

    const current = useProjectStore.getState();
    assert.ok(current.projectSnapshot);
    assert.equal(current.projectSnapshot.phases[0].status, 'completed');
    assert.equal(current.projectSnapshot.phases[0].goal, 'Updated Goal');
    assert.equal(current.projectSnapshot.requirements.length, 2);
  });

  test('incremental plan update updates targeted plan in matching phase', () => {
    const store = useProjectStore.getState();
    store.setSnapshot(mockSnapshot);

    const updatedPlan: Plan = {
      id: '01-01',
      phase: '01',
      plan: 1,
      wave: 1,
      depends_on: [],
      requirements: ['REQ-01'],
      files_modified: ['file1.ts'],
      tasks: [
        {
          name: 'Task 1',
          type: 'auto',
          files: ['file1.ts'],
          status: 'completed',
        },
        {
          name: 'Task 2',
          type: 'auto',
          files: ['file2.ts'],
          status: 'in-progress',
        },
      ],
      status: 'in-progress',
      objective: 'Updated plan',
    };

    store.updatePlan(updatedPlan);

    const current = useProjectStore.getState();
    assert.ok(current.projectSnapshot);
    const plan = current.projectSnapshot.phases[0].plans[0];
    assert.equal(plan.tasks.length, 2);
    assert.equal(plan.status, 'in-progress');
  });

  test('simulated plan statuses update in-memory and reset cleanly', () => {
    const store = useProjectStore.getState();
    assert.deepEqual(store.simulatedPlanStatuses, {});

    store.setSimulatedPlanStatus('01-01', 'in-progress');
    store.setSimulatedPlanStatus('01-02', 'blocked');

    const state = useProjectStore.getState();
    assert.equal(state.simulatedPlanStatuses['01-01'], 'in-progress');
    assert.equal(state.simulatedPlanStatuses['01-02'], 'blocked');

    store.resetSimulatedStatuses();
    assert.deepEqual(useProjectStore.getState().simulatedPlanStatuses, {});
  });
});
