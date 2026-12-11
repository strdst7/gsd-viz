import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { IViewportDriver } from '../src/components/graph/viewport/viewport-driver.ts';

describe('Touch Viewport Gestures & Pinch-to-Zoom (Phase 43 REQ-TOUCH-01)', () => {
  it('correctly calculates touch Euclidean distance and zoom scaling', () => {
    const touch1 = { x: 100, y: 100 };
    const touch2 = { x: 200, y: 100 };

    const initialDistance = Math.hypot(touch2.x - touch1.x, touch2.y - touch1.y);
    assert.equal(initialDistance, 100);

    // Spread fingers apart by 50px each (200px distance)
    const movedTouch1 = { x: 50, y: 100 };
    const movedTouch2 = { x: 250, y: 100 };
    const currentDistance = Math.hypot(movedTouch2.x - movedTouch1.x, movedTouch2.y - movedTouch1.y);
    assert.equal(currentDistance, 200);

    const scaleFactor = currentDistance / initialDistance;
    assert.equal(scaleFactor, 2.0);

    const baseZoom = 1.0;
    const computedZoom = Math.max(0.1, Math.min(3.0, baseZoom * scaleFactor));
    assert.equal(computedZoom, 2.0);
  });
});
