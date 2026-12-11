import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AlertConsolidator } from '../src/analytics/alert-consolidator.js';
import type { Anomaly } from '@gsd-viz/shared';

describe('AlertConsolidator (Hysteresis & Fingerprinting)', () => {
  const sampleAnomaly1: Anomaly = {
    id: 'cycle-1',
    type: 'circular_dependency',
    severity: 'critical',
    title: 'Circular dependency detected',
    description: 'Circular dependency detected between plans: 06-01 -> 06-02 -> 06-01',
    affectedNodes: ['06-01', '06-02'],
    cyclePath: ['06-01', '06-02', '06-01'],
    timestamp: new Date().toISOString(),
  };

  const sampleAnomaly2: Anomaly = {
    id: 'bottleneck-1',
    type: 'bottleneck',
    severity: 'warning',
    title: 'Critical path bottleneck detected',
    description: 'Plan 06-01 has high betweenness centrality (score: 0.65)',
    affectedNodes: ['06-01'],
    timestamp: new Date().toISOString(),
  };

  it('generates deterministic SHA-256 fingerprint for identical anomaly attributes', () => {
    const consolidator = new AlertConsolidator();

    const fp1 = consolidator.generateFingerprint(sampleAnomaly1);
    const fp2 = consolidator.generateFingerprint({
      ...sampleAnomaly1,
      // reorder affectedNodes
      affectedNodes: ['06-02', '06-01'],
      id: 'cycle-different-random-id',
      timestamp: '2026-11-10T00:00:00.000Z',
    });

    assert.equal(fp1, fp2);
    assert.equal(fp1.length, 64); // sha256 hex length
  });

  it('suppresses transient anomaly resolved within hysteresis window', async () => {
    let emittedAlerts: any[] | null = null;
    const consolidator = new AlertConsolidator({
      hysteresisMs: 80, // use fast timing for unit test
      onEmit: (alerts) => {
        emittedAlerts = alerts;
      },
    });

    // Anomaly appears
    consolidator.updateAnomalies([sampleAnomaly1]);

    // Before hysteresis elapses (e.g. at 30ms), anomaly resolves (empty list provided)
    await new Promise((resolve) => setTimeout(resolve, 30));
    consolidator.updateAnomalies([]);

    // Wait until stabilization window finishes
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Stabilized alerts should be empty because transient anomaly disappeared
    assert.ok(emittedAlerts !== null);
    assert.equal((emittedAlerts as any[]).length, 0);

    consolidator.dispose();
  });

  it('publishes persistent anomaly after hysteresis window elapses', async () => {
    let emittedAlerts: any[] | null = null;
    const consolidator = new AlertConsolidator({
      hysteresisMs: 50,
      onEmit: (alerts) => {
        emittedAlerts = alerts;
      },
    });

    consolidator.updateAnomalies([sampleAnomaly1, sampleAnomaly2]);

    assert.equal(emittedAlerts, null, 'Should not emit immediately');

    // Wait for hysteresis timer to fire
    await new Promise((resolve) => setTimeout(resolve, 80));

    assert.ok(emittedAlerts !== null);
    assert.equal((emittedAlerts as any[]).length, 2);
    const active = consolidator.getActiveAlerts();
    assert.equal(active.length, 2);

    consolidator.dispose();
  });

  it('consolidates multiple related anomalies into a grouped alert count', () => {
    const consolidator = new AlertConsolidator();

    const duplicate1: Anomaly = {
      ...sampleAnomaly1,
      id: 'inst-1',
      description: 'Dependency cycle between plans',
    };
    const duplicate2: Anomaly = {
      ...sampleAnomaly1,
      id: 'inst-2',
      description: 'Dependency cycle between plans',
    };

    const grouped = consolidator.groupAnomalies([duplicate1, duplicate2]);
    assert.equal(grouped.length, 1);
    assert.equal(grouped[0].count, 2);
    assert.match(grouped[0].message, /2 occurrences:/);
  });

  it('bounds maximum pending anomalies to prevent memory leak (Mitigation T-06-05)', () => {
    const consolidator = new AlertConsolidator({ maxPendingCap: 5 });
    const manyAnomalies: Anomaly[] = Array.from({ length: 20 }, (_, i) => ({
      ...sampleAnomaly2,
      title: `Bottleneck ${i}`,
      affectedNodes: [`node-${i}`],
    }));

    consolidator.updateAnomalies(manyAnomalies);
    const stabilized = consolidator.stabilize();
    assert.equal(stabilized.length, 5);

    consolidator.dispose();
  });
});
