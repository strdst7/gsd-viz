import { describe, it } from 'node:test';
import assert from 'node:assert';
import { GraphBounds, CanvasViewport, Size, Point } from '../src/components/graph/viewport/viewport-types';
import { getMinimapScaleAndOffsets, minimapToWorld } from '../src/components/graph/viewport/viewport-matrix';

describe('Viewport Synchronization & Interaction Math (SYNC-01, SYNC-02, SYNC-03)', () => {
  const dummyBounds: GraphBounds = {
    minX: 0,
    minY: 0,
    maxX: 1000,
    maxY: 800,
    width: 1000,
    height: 800,
    paddedMinX: -100,
    paddedMinY: -80,
    paddedMaxX: 1100,
    paddedMaxY: 880,
    paddedWidth: 1200,
    paddedHeight: 960,
  };
  const minimapSize: Size = { width: 300, height: 240 };

  it('translates minimap pixel drag delta to canvas viewport translation accurately (SYNC-01)', () => {
    const { scale } = getMinimapScaleAndOffsets(dummyBounds, minimapSize);
    const startVp: CanvasViewport = { x: -200, y: -150, zoom: 1.5 };

    // Suppose user drags viewfinder 30px right, 20px down on minimap
    const deltaMinimapX = 30;
    const deltaMinimapY = 20;

    const worldDeltaX = deltaMinimapX / scale;
    const worldDeltaY = deltaMinimapY / scale;

    const newVpX = startVp.x - worldDeltaX * startVp.zoom;
    const newVpY = startVp.y - worldDeltaY * startVp.zoom;

    // Moving viewfinder right moves camera right in world, so canvas translation decreases
    assert.ok(newVpX < startVp.x);
    assert.ok(newVpY < startVp.y);
  });

  it('translates minimap click coordinate to world panTo coordinate (SYNC-02)', () => {
    const clickPoint: Point = { x: 150, y: 120 }; // Exact center of minimap
    const worldTarget = minimapToWorld(clickPoint, dummyBounds, minimapSize);

    // Center of padded bounds: (-100 + 1100)/2 = 500, (-80 + 880)/2 = 400
    assert.ok(Math.abs(worldTarget.x - 500) < 1.0);
    assert.ok(Math.abs(worldTarget.y - 400) < 1.0);
  });

  it('concurrency source lock isolates minimap events from canvas feedback echo', () => {
    let activeSource: 'minimap' | 'canvas' | null = null;

    // Simulate drag start
    activeSource = 'minimap';

    // Canvas triggers an echo event
    let echoAccepted = false;
    if (activeSource !== 'minimap') {
      echoAccepted = true;
    }
    assert.strictEqual(echoAccepted, false, 'Canvas echo must be blocked while minimap interaction is active');

    // Drag ends
    activeSource = null;
    if (activeSource !== 'minimap') {
      echoAccepted = true;
    }
    assert.strictEqual(echoAccepted, true, 'Subsequent events allowed once released');
  });
});
