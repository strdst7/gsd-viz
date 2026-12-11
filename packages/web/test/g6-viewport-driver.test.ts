import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { G6ViewportDriver } from '../src/components/graph/viewport/g6-driver';
import { computeGraphBounds } from '../src/components/graph/viewport/viewport-matrix';
import type { GraphBounds } from '../src/components/graph/viewport/viewport-types';

describe('G6ViewportDriver (AntV G6 Viewport Driver Adapter)', () => {
  const mockBounds: GraphBounds = computeGraphBounds([
    { position: { x: -100, y: -50 }, width: 100, height: 100 },
    { position: { x: 500, y: 350 }, width: 100, height: 100 },
  ]);

  it('correctly retrieves viewport from mock G6 graph instance', () => {
    let zoomLevel = 1.25;
    let position = [120, 80];

    const mockGraph: any = {
      getZoom: () => zoomLevel,
      getPosition: () => position,
      on: () => {},
      off: () => {},
    };

    const driver = new G6ViewportDriver({
      getGraph: () => mockGraph,
      getBounds: () => mockBounds,
      getContainer: () => ({ clientWidth: 1000, clientHeight: 800 } as any),
    });

    const vp = driver.getViewport();
    assert.equal(vp.zoom, 1.25);
    assert.equal(vp.x, 120);
    assert.equal(vp.y, 80);
    assert.deepEqual(driver.getGraphBounds(), mockBounds);
  });

  it('applies setViewport, panTo, and zoomAt transformations properly', () => {
    let zoomLevel = 1.0;
    let position = [0, 0];
    let translatedBy: any = null;
    let zoomedTo: any = null;

    const mockGraph: any = {
      getZoom: () => zoomLevel,
      getPosition: () => position,
      translateBy: (delta: any) => {
        translatedBy = delta;
        position = [position[0] + delta[0], position[1] + delta[1]];
      },
      zoomTo: (z: number) => {
        zoomedTo = z;
        zoomLevel = z;
      },
      on: () => {},
      off: () => {},
    };

    const driver = new G6ViewportDriver({
      getGraph: () => mockGraph,
      getBounds: () => mockBounds,
      getContainer: () => ({ clientWidth: 1000, clientHeight: 800 } as any),
    });

    // Test panTo center on (200, 100):
    // targetX = 1000 / 2 - 200 * 1.0 = 300
    // targetY = 800 / 2 - 100 * 1.0 = 300
    driver.panTo({ x: 200, y: 100 });
    assert.deepEqual(translatedBy, [300, 300]);

    // Test zoomAt
    driver.zoomAt({ x: 500, y: 400 }, 0.2);
    assert.ok(zoomedTo > 1.0);
  });

  it('subscribes and notifies viewport changes cleanly', () => {
    const mockGraph: any = {
      getZoom: () => 1.5,
      getPosition: () => [50, 60],
      on: () => {},
      off: () => {},
    };

    const driver = new G6ViewportDriver({
      getGraph: () => mockGraph,
      getBounds: () => mockBounds,
      getContainer: () => null,
    });

    let notifiedVp: any = null;
    const unsubscribe = driver.onViewportChange((vp) => {
      notifiedVp = vp;
    });

    driver.notifyViewportChange({ x: 100, y: 200, zoom: 2 });
    assert.deepEqual(notifiedVp, { x: 100, y: 200, zoom: 2 });

    unsubscribe();
    driver.notifyViewportChange({ x: 300, y: 400, zoom: 1 });
    assert.deepEqual(notifiedVp, { x: 100, y: 200, zoom: 2 }); // unchanged after unsubscribe

    driver.destroy();
  });
});
