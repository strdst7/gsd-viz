import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ReactFlowViewportDriver } from '../src/components/graph/viewport/react-flow-driver';
import { CanvasViewport, GraphBounds, Point } from '../src/components/graph/viewport/viewport-types';

describe('ReactFlowViewportDriver (SYNC-02, SYNC-03, SYNC-04)', () => {
  const dummyBounds: GraphBounds = {
    minX: 0,
    minY: 0,
    maxX: 500,
    maxY: 400,
    width: 500,
    height: 400,
    paddedMinX: -50,
    paddedMinY: -40,
    paddedMaxX: 550,
    paddedMaxY: 440,
    paddedWidth: 600,
    paddedHeight: 480,
  };

  it('implements IViewportDriver lifecycle and subscriber notification', () => {
    let internalVp = { x: 10, y: 20, zoom: 1.5 };
    const mockInstance = {
      getViewport: () => internalVp,
      setViewport: (vp: any) => { internalVp = vp; },
      setCenter: () => {},
    };

    const driver = new ReactFlowViewportDriver({
      getInstance: () => mockInstance as any,
      getBounds: () => dummyBounds,
      getContainer: () => ({ clientWidth: 1024, clientHeight: 768 } as any),
    });

    assert.deepStrictEqual(driver.getViewport(), { x: 10, y: 20, zoom: 1.5 });
    assert.deepStrictEqual(driver.getGraphBounds(), dummyBounds);
    assert.deepStrictEqual(driver.getCanvasSize(), { width: 1024, height: 768 });

    let notifiedVp: CanvasViewport | null = null;
    const unsub = driver.onViewportChange((vp) => {
      notifiedVp = vp;
    });

    driver.notifyViewportChange({ x: 50, y: 60, zoom: 2 });
    assert.deepStrictEqual(notifiedVp, { x: 50, y: 60, zoom: 2 });

    unsub();
    driver.notifyViewportChange({ x: 100, y: 200, zoom: 1 });
    assert.deepStrictEqual(notifiedVp, { x: 50, y: 60, zoom: 2 }, 'Should not notify after unsubscribe');
  });

  it('panTo invokes instance setCenter with specified world coordinates (SYNC-02)', () => {
    let centeredX = 0;
    let centeredY = 0;
    let centerDuration = 0;

    const mockInstance = {
      getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
      setViewport: () => {},
      setCenter: (x: number, y: number, opts: any) => {
        centeredX = x;
        centeredY = y;
        centerDuration = opts?.duration;
      },
    };

    const driver = new ReactFlowViewportDriver({
      getInstance: () => mockInstance as any,
      getBounds: () => dummyBounds,
      getContainer: () => null,
    });

    driver.panTo({ x: 250, y: 180 }, 400);
    assert.strictEqual(centeredX, 250);
    assert.strictEqual(centeredY, 180);
    assert.strictEqual(centerDuration, 400);
  });

  it('zoomAt adjusts zoom and maintains focus coordinate invariant (SYNC-03)', () => {
    let currentVp = { x: -100, y: -50, zoom: 1.0 };
    const mockInstance = {
      getViewport: () => currentVp,
      setViewport: (vp: any) => { currentVp = vp; },
      setCenter: () => {},
    };

    const driver = new ReactFlowViewportDriver({
      getInstance: () => mockInstance as any,
      getBounds: () => dummyBounds,
      getContainer: () => null,
    });

    // Zoom in by +20% at screen center (400, 300)
    driver.zoomAt({ x: 400, y: 300 }, 0.2);

    assert.ok(Math.abs(driver.getViewport().zoom - 1.2) < 0.001);
    assert.ok(driver.getViewport().x !== -100, 'X translation must shift to keep focus stationary');
  });
});
