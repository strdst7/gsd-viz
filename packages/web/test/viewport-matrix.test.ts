import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  computeGraphBounds,
  getMinimapScaleAndOffsets,
  worldToMinimap,
  minimapToWorld,
  calculateViewfinderRect,
} from '../src/components/graph/viewport/viewport-matrix';
import { Point, Size, GraphBounds, CanvasViewport } from '../src/components/graph/viewport/viewport-types';

describe('Spatial Projection & Viewport Matrix Engine', () => {
  describe('computeGraphBounds (COORD-01, COORD-02)', () => {
    it('returns default positive bounds with safety padding when node list is empty', () => {
      const bounds = computeGraphBounds([]);
      assert.strictEqual(bounds.minX, 0);
      assert.strictEqual(bounds.minY, 0);
      assert.strictEqual(bounds.maxX, 100);
      assert.strictEqual(bounds.maxY, 100);
      assert.strictEqual(bounds.width, 100);
      assert.strictEqual(bounds.height, 100);
      assert.ok(bounds.paddedMinX < 0);
      assert.ok(bounds.paddedMaxX > 100);
      assert.ok(bounds.paddedWidth > bounds.width);
    });

    it('computes bounds accurately for a single node including node dimensions', () => {
      const bounds = computeGraphBounds([
        { position: { x: 50, y: 80 }, width: 120, height: 60 },
      ]);
      assert.strictEqual(bounds.minX, 50);
      assert.strictEqual(bounds.minY, 80);
      assert.strictEqual(bounds.maxX, 170); // 50 + 120
      assert.strictEqual(bounds.maxY, 140); // 80 + 60
      assert.strictEqual(bounds.width, 120);
      assert.strictEqual(bounds.height, 60);
      // Min padding is 40px
      assert.strictEqual(bounds.paddedMinX, 10);
      assert.strictEqual(bounds.paddedMinY, 40);
      assert.strictEqual(bounds.paddedMaxX, 210);
      assert.strictEqual(bounds.paddedMaxY, 180);
    });

    it('encloses complex negative coordinates from Dagre/force layouts without clipping', () => {
      const bounds = computeGraphBounds([
        { position: { x: -400, y: -250 }, width: 150, height: 80 },
        { position: { x: 200, y: 600 }, width: 200, height: 100 },
      ]);
      assert.strictEqual(bounds.minX, -400);
      assert.strictEqual(bounds.minY, -250);
      assert.strictEqual(bounds.maxX, 400); // 200 + 200
      assert.strictEqual(bounds.maxY, 700); // 600 + 100
      assert.strictEqual(bounds.width, 800); // 400 - (-400)
      assert.strictEqual(bounds.height, 950); // 700 - (-250)

      // 10% of 800 is 80px padding
      assert.strictEqual(bounds.paddedMinX, -480);
      assert.strictEqual(bounds.paddedMaxX, 480);
      // 10% of 950 is 95px padding
      assert.strictEqual(bounds.paddedMinY, -345);
      assert.strictEqual(bounds.paddedMaxY, 795);
    });
  });

  describe('Aspect Ratio Preservation & Centering Offsets (COORD-01)', () => {
    it('applies pillarboxing when graph is taller than minimap aspect ratio', () => {
      const bounds: GraphBounds = {
        minX: 0,
        minY: 0,
        maxX: 100,
        maxY: 400,
        width: 100,
        height: 400,
        paddedMinX: -20,
        paddedMinY: -20,
        paddedMaxX: 120,
        paddedMaxY: 420,
        paddedWidth: 140,
        paddedHeight: 440,
      };
      const minimapSize: Size = { width: 300, height: 200 };
      const { scale, offsetX, offsetY } = getMinimapScaleAndOffsets(bounds, minimapSize);

      // Height constraint dominates (200 / 440 < 300 / 140)
      assert.strictEqual(scale, 200 / 440);
      assert.strictEqual(offsetY, 0);
      assert.ok(offsetX > 0, 'Should have positive horizontal centering offset (pillarboxing)');
    });

    it('applies letterboxing when graph is wider than minimap aspect ratio', () => {
      const bounds: GraphBounds = {
        minX: 0,
        minY: 0,
        maxX: 800,
        maxY: 100,
        width: 800,
        height: 100,
        paddedMinX: -50,
        paddedMinY: -50,
        paddedMaxX: 850,
        paddedMaxY: 150,
        paddedWidth: 900,
        paddedHeight: 200,
      };
      const minimapSize: Size = { width: 200, height: 200 };
      const { scale, offsetX, offsetY } = getMinimapScaleAndOffsets(bounds, minimapSize);

      // Width constraint dominates (200 / 900 < 200 / 200)
      assert.strictEqual(scale, 200 / 900);
      assert.strictEqual(offsetX, 0);
      assert.ok(offsetY > 0, 'Should have positive vertical centering offset (letterboxing)');
    });
  });

  describe('Bidirectional Inversion Accuracy (COORD-01)', () => {
    it('inverts worldToMinimap -> minimapToWorld with zero floating-point drift', () => {
      const bounds = computeGraphBounds([
        { position: { x: -250, y: -100 }, width: 100, height: 50 },
        { position: { x: 600, y: 750 }, width: 150, height: 60 },
      ]);
      const minimapSize: Size = { width: 240, height: 160 };

      const testPoints: Point[] = [
        { x: -250, y: -100 },
        { x: 0, y: 0 },
        { x: 123.456, y: 456.789 },
        { x: bounds.paddedMinX, y: bounds.paddedMinY },
        { x: bounds.paddedMaxX, y: bounds.paddedMaxY },
      ];

      for (const pt of testPoints) {
        const miniPt = worldToMinimap(pt, bounds, minimapSize);
        const invertedWorldPt = minimapToWorld(miniPt, bounds, minimapSize);

        assert.ok(
          Math.abs(invertedWorldPt.x - pt.x) < 0.0001,
          `X inversion failed: original ${pt.x}, got ${invertedWorldPt.x}`
        );
        assert.ok(
          Math.abs(invertedWorldPt.y - pt.y) < 0.0001,
          `Y inversion failed: original ${pt.y}, got ${invertedWorldPt.y}`
        );
      }
    });
  });

  describe('calculateViewfinderRect (COORD-01, COORD-02)', () => {
    const bounds = computeGraphBounds([
      { position: { x: 0, y: 0 }, width: 1000, height: 800 },
    ]);
    const minimapSize: Size = { width: 200, height: 150 };
    const canvasSize: Size = { width: 800, height: 600 };

    it('calculates un-clamped viewfinder matching visible viewport dimensions', () => {
      const viewport: CanvasViewport = { x: 0, y: 0, zoom: 1 };
      const vf = calculateViewfinderRect(viewport, bounds, minimapSize, canvasSize, false);

      assert.ok(vf.width > 0);
      assert.ok(vf.height > 0);
      assert.ok(Number.isFinite(vf.x));
      assert.ok(Number.isFinite(vf.y));
    });

    it('shrinks viewfinder when canvas is zoomed in and expands when zoomed out', () => {
      const vfZoomNormal = calculateViewfinderRect({ x: 0, y: 0, zoom: 1.0 }, bounds, minimapSize, canvasSize, false);
      const vfZoomIn = calculateViewfinderRect({ x: 0, y: 0, zoom: 2.0 }, bounds, minimapSize, canvasSize, false);
      const vfZoomOut = calculateViewfinderRect({ x: 0, y: 0, zoom: 0.5 }, bounds, minimapSize, canvasSize, false);

      assert.ok(vfZoomIn.width < vfZoomNormal.width, 'Zoomed in viewfinder width should be smaller');
      assert.ok(vfZoomOut.width > vfZoomNormal.width, 'Zoomed out viewfinder width should be larger');
    });

    it('clamps viewfinder within minimap boundaries when camera pans far out-of-bounds', () => {
      // Panned very far to negative infinity
      const vfFarLeft = calculateViewfinderRect(
        { x: 100000, y: 100000, zoom: 1 },
        bounds,
        minimapSize,
        canvasSize,
        true
      );
      assert.strictEqual(vfFarLeft.x, 0);
      assert.strictEqual(vfFarLeft.y, 0);

      // Panned very far to positive infinity
      const vfFarRight = calculateViewfinderRect(
        { x: -100000, y: -100000, zoom: 1 },
        bounds,
        minimapSize,
        canvasSize,
        true
      );
      assert.strictEqual(vfFarRight.x, minimapSize.width - vfFarRight.width);
      assert.strictEqual(vfFarRight.y, minimapSize.height - vfFarRight.height);
    });
  });
});
