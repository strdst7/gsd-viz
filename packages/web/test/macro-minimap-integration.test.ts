import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { G6ViewportDriver } from '../src/components/graph/viewport/g6-driver';
import { computeGraphBounds } from '../src/components/graph/viewport/viewport-matrix';

describe('Macro DAG AntV G6 Minimap Integration (Phase 38)', () => {
  it('binds and unbinds G6 lifecycle events with zero residual listeners', () => {
    let boundEvents: Record<string, Function[]> = {};

    const mockGraph: any = {
      on: (evt: string, fn: Function) => {
        boundEvents[evt] = boundEvents[evt] || [];
        boundEvents[evt].push(fn);
      },
      off: (evt: string, fn: Function) => {
        if (boundEvents[evt]) {
          boundEvents[evt] = boundEvents[evt].filter((f) => f !== fn);
        }
      },
      getZoom: () => 1.0,
      getPosition: () => [0, 0],
    };

    const driver = new G6ViewportDriver({
      getGraph: () => mockGraph,
      getBounds: () => computeGraphBounds([]),
      getContainer: () => null,
    });

    driver.bindGraphEvents(mockGraph);
    assert.ok(boundEvents['viewportchange'].length > 0);
    assert.ok(boundEvents['afterlayout'].length > 0);
    assert.ok(boundEvents['wheel'].length > 0);

    driver.destroy();
    assert.equal(boundEvents['viewportchange'].length, 0);
    assert.equal(boundEvents['afterlayout'].length, 0);
    assert.equal(boundEvents['wheel'].length, 0);
  });

  it('computes radar bounds across 100+ dense macro nodes accurately without distortion', () => {
    const syntheticMacroNodes = Array.from({ length: 150 }, (_, i) => ({
      position: {
        x: (i % 15) * 120 - 400,
        y: Math.floor(i / 15) * 90 - 250,
      },
      width: 80,
      height: 80,
    }));

    const bounds = computeGraphBounds(syntheticMacroNodes);
    assert.ok(bounds.minX <= -400);
    assert.ok(bounds.minY <= -250);
    assert.ok(bounds.width > 1500);
    assert.ok(bounds.height > 800);
  });
});
