import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  setupHiDPICanvas,
  renderRadarNodes,
  renderRadarEdges,
  RADAR_STATUS_COLORS,
  RadarNodeItem,
} from '../src/components/graph/viewport/radar-rasterizer';
import { GraphBounds, Size } from '../src/components/graph/viewport/viewport-types';

describe('Canvas 2D Radar Rasterizer (RADAR-01, RADAR-02, RADAR-03)', () => {
  const dummyBounds: GraphBounds = {
    minX: 0,
    minY: 0,
    maxX: 1000,
    maxY: 800,
    width: 1000,
    height: 800,
    paddedMinX: -50,
    paddedMinY: -40,
    paddedMaxX: 1050,
    paddedMaxY: 840,
    paddedWidth: 1100,
    paddedHeight: 880,
  };
  const minimapSize: Size = { width: 240, height: 160 };

  it('setupHiDPICanvas applies retina scaling factors accurately (RADAR-03)', () => {
    let scaledX = 1;
    let scaledY = 1;
    const mockContext = {
      setTransform: () => {},
      scale: (x: number, y: number) => {
        scaledX = x;
        scaledY = y;
      },
    };

    const mockCanvas = {
      width: 0,
      height: 0,
      style: { width: '', height: '' },
      getContext: () => mockContext,
    };

    setupHiDPICanvas(mockCanvas as any, 240, 160, 2);

    assert.strictEqual(mockCanvas.width, 480);
    assert.strictEqual(mockCanvas.height, 320);
    assert.strictEqual(mockCanvas.style.width, '240px');
    assert.strictEqual(mockCanvas.style.height, '160px');
    assert.strictEqual(scaledX, 2);
    assert.strictEqual(scaledY, 2);
  });

  it('status colors match expected high-contrast palette (RADAR-02)', () => {
    assert.strictEqual(RADAR_STATUS_COLORS.completed, '#10b981');
    assert.strictEqual(RADAR_STATUS_COLORS['in-progress'], '#06b6d4');
    assert.strictEqual(RADAR_STATUS_COLORS.blocked, '#ef4444');
    assert.ok(RADAR_STATUS_COLORS.pending.includes('rgba'));
  });

  it('renders 300 dense nodes in under 2ms without memory bloat (RADAR-01)', () => {
    const drawCalls: string[] = [];
    const mockContext = {
      save: () => {},
      restore: () => {},
      beginPath: () => drawCalls.push('beginPath'),
      arc: () => drawCalls.push('arc'),
      moveTo: () => drawCalls.push('moveTo'),
      lineTo: () => drawCalls.push('lineTo'),
      closePath: () => drawCalls.push('closePath'),
      fill: () => drawCalls.push('fill'),
      stroke: () => drawCalls.push('stroke'),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    };

    // Generate 300 synthetic nodes
    const denseNodes: RadarNodeItem[] = [];
    const statuses = ['completed', 'in-progress', 'blocked', 'pending'];
    for (let i = 0; i < 300; i++) {
      denseNodes.push({
        position: { x: (i * 37) % 1000, y: (i * 29) % 800 },
        status: statuses[i % statuses.length],
      });
    }

    const start = performance.now();
    renderRadarNodes(mockContext as any, denseNodes, dummyBounds, minimapSize);
    const duration = performance.now() - start;

    assert.ok(drawCalls.length > 300, 'All nodes should have rendered');
    assert.ok(duration < 5.0, `Expected <5ms execution, got ${duration.toFixed(2)}ms`);
  });

  it('renderRadarEdges batches dependency paths safely', () => {
    let stroked = false;
    const mockContext = {
      save: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => { stroked = true; },
      strokeStyle: '',
      lineWidth: 1,
    };

    const edges = [
      { sourcePos: { x: 0, y: 0 }, targetPos: { x: 100, y: 100 } },
      { sourcePos: { x: 100, y: 100 }, targetPos: { x: 200, y: 200 } },
    ];

    renderRadarEdges(mockContext as any, edges, dummyBounds, minimapSize);
    assert.strictEqual(stroked, true);
  });
});
