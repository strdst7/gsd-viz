import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { ProjectSnapshot } from '@gsd-viz/shared';
import { calculateMilestoneDrift } from '../src/analytics/milestone-drift.js';

describe('Milestone Drift Calculation Engine', () => {
  const baseSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test/workspace',
    projectName: 'test-project',
    milestones: [],
    phases: [],
    requirements: [],
    state: {
      activePhase: '1',
      activePlan: '01-01',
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
  };

  it('1. Healthy milestone on schedule produces no drift anomalies', () => {
    const snapshot: ProjectSnapshot = {
      ...baseSnapshot,
      phases: [
        {
          number: 1,
          name: 'Phase 1',
          slug: '01-phase-1',
          status: 'in-progress',
          requirements: [],
          plans: [
            {
              id: '01-01',
              phase: '01',
              plan: 1,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'completed',
            },
            {
              id: '01-02',
              phase: '01',
              plan: 2,
              wave: 2,
              depends_on: ['01-01'],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'in-progress',
            },
          ],
        },
      ],
    };

    const anomalies = calculateMilestoneDrift(snapshot);
    assert.equal(anomalies.length, 0);
  });

  it('2. Plan blocked in wave 1 while wave 2 plans attempt execution triggers milestone drift warning and critical blocker alert', () => {
    const snapshot: ProjectSnapshot = {
      ...baseSnapshot,
      phases: [
        {
          number: 1,
          name: 'Phase 1',
          slug: '01-phase-1',
          status: 'in-progress',
          requirements: [],
          plans: [
            {
              id: '01-01',
              phase: '01',
              plan: 1,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'blocked',
            },
            {
              id: '01-02',
              phase: '01',
              plan: 2,
              wave: 2,
              depends_on: ['01-01'],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'in-progress',
            },
          ],
        },
      ],
    };

    const anomalies = calculateMilestoneDrift(snapshot);
    // Should flag both the blocked plan and the wave drift
    assert.ok(anomalies.length >= 1);
    const blockedAnomaly = anomalies.find((a) => a.id.startsWith('drift-blocked-'));
    assert.ok(blockedAnomaly);
    assert.equal(blockedAnomaly?.severity, 'critical');
    assert.ok(blockedAnomaly?.affectedNodes.includes('01-01'));

    const waveAnomaly = anomalies.find((a) => a.id.startsWith('drift-wave-'));
    assert.ok(waveAnomaly);
    assert.equal(waveAnomaly?.severity, 'warning');
    assert.ok(waveAnomaly?.description.includes('Wave 2'));
  });

  it('3. Completed phases produce no drift anomalies', () => {
    const snapshot: ProjectSnapshot = {
      ...baseSnapshot,
      phases: [
        {
          number: 1,
          name: 'Phase 1',
          slug: '01-phase-1',
          status: 'completed',
          requirements: [],
          plans: [
            {
              id: '01-01',
              phase: '01',
              plan: 1,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'completed',
            },
          ],
        },
      ],
    };

    const anomalies = calculateMilestoneDrift(snapshot);
    assert.equal(anomalies.length, 0);
  });

  it('4. Stalled phase with < 30% progress and downstream phases depending on it triggers warning', () => {
    const snapshot: ProjectSnapshot = {
      ...baseSnapshot,
      phases: [
        {
          number: 1,
          name: 'Foundation',
          slug: '01-foundation',
          status: 'in-progress',
          requirements: [],
          plans: [
            {
              id: '01-01',
              phase: '01',
              plan: 1,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'in-progress',
            },
            {
              id: '01-02',
              phase: '01',
              plan: 2,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'planned',
            },
            {
              id: '01-03',
              phase: '01',
              plan: 3,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'planned',
            },
            {
              id: '01-04',
              phase: '01',
              plan: 4,
              wave: 1,
              depends_on: [],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'planned',
            },
          ],
        },
        {
          number: 2,
          name: 'Feature',
          slug: '02-feature',
          status: 'planned',
          requirements: [],
          plans: [
            {
              id: '02-01',
              phase: '02',
              plan: 1,
              wave: 1,
              depends_on: ['01-01'],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'planned',
            },
          ],
        },
      ],
    };

    const anomalies = calculateMilestoneDrift(snapshot);
    const progressAnomaly = anomalies.find((a) => a.id.startsWith('drift-progress-'));
    assert.ok(progressAnomaly);
    assert.equal(progressAnomaly?.severity, 'warning');
    assert.ok(progressAnomaly?.description.includes('0% plan completion'));
  });
});
