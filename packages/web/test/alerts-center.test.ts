import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { useProjectStore } from '../src/store/project-store.ts';
import type { ConsolidatedAlert } from '@gsd-viz/shared';

describe('AlertsCenter and Alert Store Management (ALERT-04)', () => {
  const alert1: ConsolidatedAlert = {
    fingerprint: 'fp-cycle-06',
    type: 'circular_dependency',
    severity: 'critical',
    title: 'Circular dependency detected',
    message: 'Cycle between plans 06-01 -> 06-02 -> 06-01',
    count: 1,
    affectedNodes: ['06-01', '06-02'],
    firstSeen: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
  };

  const alert2: ConsolidatedAlert = {
    fingerprint: 'fp-bottle-06',
    type: 'bottleneck',
    severity: 'warning',
    title: 'Execution bottleneck flagged',
    message: 'Plan 06-01 has high betweenness centrality',
    count: 1,
    affectedNodes: ['06-01'],
    firstSeen: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
  };

  test('setAlerts sets active alerts in project store', () => {
    const store = useProjectStore.getState();
    assert.deepEqual(store.activeAlerts, []);

    store.setAlerts([alert1, alert2]);
    const updated = useProjectStore.getState();
    assert.equal(updated.activeAlerts.length, 2);
    assert.equal(updated.activeAlerts[0].fingerprint, 'fp-cycle-06');
  });

  test('dismissAlert removes a specific alert by fingerprint', () => {
    const store = useProjectStore.getState();
    store.setAlerts([alert1, alert2]);

    store.dismissAlert('fp-cycle-06');
    const updated = useProjectStore.getState();
    assert.equal(updated.activeAlerts.length, 1);
    assert.equal(updated.activeAlerts[0].fingerprint, 'fp-bottle-06');
  });

  test('clearAlerts empties all active alerts', () => {
    const store = useProjectStore.getState();
    store.setAlerts([alert1, alert2]);
    assert.equal(useProjectStore.getState().activeAlerts.length, 2);

    store.clearAlerts();
    assert.equal(useProjectStore.getState().activeAlerts.length, 0);
  });
});
