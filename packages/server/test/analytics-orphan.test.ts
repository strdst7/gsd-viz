import { describe, it } from 'node:test';
import assert from 'node:assert';
import { auditOrphansAndIntegrity } from '../src/analytics/orphan-audit.js';
import type { ProjectSnapshot } from '@gsd-viz/shared';

describe('Orphan and integrity audit engine', () => {
  const baseValidSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'test-project',
    lastUpdated: new Date().toISOString(),
    milestones: [],
    requirements: [
      { id: 'REQ-01', title: 'User Auth', status: 'completed' },
      { id: 'REQ-02', title: 'Data Export', status: 'pending' },
    ],
    phases: [
      {
        number: 1,
        name: 'Phase 1',
        slug: '01-auth',
        status: 'completed',
        requirements: ['REQ-01'],
        plans: [
          {
            id: '01-01',
            phase: '01',
            plan: '01',
            wave: 1,
            depends_on: [],
            requirements: ['REQ-01'],
            files_modified: [],
            tasks: [],
            status: 'completed',
          },
        ],
      },
      {
        number: 2,
        name: 'Phase 2',
        slug: '02-export',
        status: 'planned',
        requirements: ['REQ-02'],
        plans: [
          {
            id: '02-01',
            phase: '02',
            plan: '01',
            wave: 1,
            depends_on: ['01-01'],
            requirements: ['REQ-02'],
            files_modified: [],
            tasks: [],
            status: 'planned',
          },
        ],
      },
    ],
    state: {
      activePhase: '02',
      activePlan: '01',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 2,
        completedPhases: 1,
        totalPlans: 2,
        completedPlans: 1,
        totalRequirements: 2,
        completedRequirements: 1,
        percentComplete: 50,
      },
    },
  };

  it('yields zero anomalies for a fully connected, valid project snapshot', () => {
    const anomalies = auditOrphansAndIntegrity(baseValidSnapshot);
    assert.strictEqual(anomalies.length, 0);
  });

  it('flags unmapped requirement in snapshot.requirements as warning (ALERT-02)', () => {
    const snapshot: ProjectSnapshot = {
      ...baseValidSnapshot,
      requirements: [
        ...baseValidSnapshot.requirements,
        { id: 'REQ-99', title: 'Forgotten Orphan Requirement', status: 'pending' },
      ],
    };

    const anomalies = auditOrphansAndIntegrity(snapshot);
    assert.strictEqual(anomalies.length, 1);
    const orphan = anomalies[0];
    assert.strictEqual(orphan.type, 'unmapped_requirement');
    assert.strictEqual(orphan.severity, 'warning');
    assert.deepStrictEqual(orphan.affectedNodes, ['REQ-99']);
    assert.ok(orphan.description.includes('REQ-99'));
  });

  it('flags plan referencing non-existent requirement ID as warning (ALERT-02)', () => {
    const snapshot: ProjectSnapshot = JSON.parse(JSON.stringify(baseValidSnapshot));
    snapshot.phases[1].plans[0].requirements.push('REQ-GHOST');

    const anomalies = auditOrphansAndIntegrity(snapshot);
    const ghostReqAnomaly = anomalies.find((a) => a.affectedNodes.includes('REQ-GHOST'));
    assert.ok(ghostReqAnomaly);
    assert.strictEqual(ghostReqAnomaly.type, 'missing_dependency');
    assert.strictEqual(ghostReqAnomaly.severity, 'warning');
    assert.strictEqual(ghostReqAnomaly.title, 'Referenced Requirement Not Found');
  });

  it('flags plan depending on non-existent plan ID as critical missing dependency (ALERT-02)', () => {
    const snapshot: ProjectSnapshot = JSON.parse(JSON.stringify(baseValidSnapshot));
    snapshot.phases[1].plans[0].depends_on.push('99-99');

    const anomalies = auditOrphansAndIntegrity(snapshot);
    const missingDepAnomaly = anomalies.find((a) => a.affectedNodes.includes('99-99'));
    assert.ok(missingDepAnomaly);
    assert.strictEqual(missingDepAnomaly.type, 'missing_dependency');
    assert.strictEqual(missingDepAnomaly.severity, 'critical');
    assert.strictEqual(missingDepAnomaly.title, 'Missing Prerequisite Plan');
  });
});
