import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AgentTurnTelemetry } from '@gsd-viz/shared';
import {
  calculateLODBuckets,
  getThemeRampColor,
  TokenSpectrogramCanvas,
} from '../src/components/telemetry/TokenSpectrogramCanvas.tsx';

describe('TokenSpectrogramCanvas Unit & LOD Calculations', () => {
  const sampleTurns: AgentTurnTelemetry[] = Array.from({ length: 50 }, (_, i) => ({
    turnIndex: i,
    timestamp: new Date(1700000000000 + i * 5000).toISOString(),
    model: i % 2 === 0 ? 'claude-3-5-sonnet' : 'gpt-4o',
    promptTokens: 1000 + i * 50,
    cachedTokens: i * 20,
    completionTokens: 200 + i * 10,
    totalTokens: 1200 + i * 80,
    costMicroCents: 500 + i * 30,
    durationMs: 800 + i * 20,
    tools: [
      {
        id: `t-${i}-1`,
        toolName: 'read_file',
        startTime: new Date().toISOString(),
        durationMs: 150,
        status: 'success',
      },
    ],
  }));

  test('calculateLODBuckets creates 1:1 mapping when turns <= maxVisibleCells', () => {
    const turnsSubset = sampleTurns.slice(0, 5);
    const canvasWidth = 500;
    const minCellWidth = 10; // maxVisibleCells = 50

    const buckets = calculateLODBuckets(turnsSubset, canvasWidth, minCellWidth);
    assert.equal(buckets.length, 5);
    assert.equal(buckets[0].turnsCount, 1);
    assert.equal(buckets[0].startTurn, 0);
    assert.equal(buckets[0].endTurn, 0);
    assert.equal(buckets[0].totalTokens, turnsSubset[0].totalTokens);
    assert.equal(buckets[0].width, 100);
  });

  test('calculateLODBuckets aggregates into LOD buckets when turns > maxVisibleCells', () => {
    const canvasWidth = 200;
    const minCellWidth = 20; // maxVisibleCells = 10 buckets
    const buckets = calculateLODBuckets(sampleTurns, canvasWidth, minCellWidth);

    assert.equal(buckets.length, 10);
    assert.equal(buckets[0].turnsCount, 5); // 50 / 10 = 5 turns per bucket
    assert.equal(buckets[0].startTurn, 0);
    assert.equal(buckets[0].endTurn, 4);

    // Sum verification
    const expectedTokensTurn0to4 = sampleTurns
      .slice(0, 5)
      .reduce((acc, t) => acc + (t.totalTokens || 0), 0);
    assert.equal(buckets[0].totalTokens, expectedTokensTurn0to4);

    const expectedCostTurn0to4 = sampleTurns
      .slice(0, 5)
      .reduce((acc, t) => acc + (t.costMicroCents || 0), 0);
    assert.equal(buckets[0].totalCostMicroCents, expectedCostTurn0to4);
  });

  test('calculateLODBuckets handles empty turns array or 0 width safely', () => {
    assert.deepEqual(calculateLODBuckets([], 500), []);
    assert.deepEqual(calculateLODBuckets(sampleTurns, 0), []);
    assert.deepEqual(calculateLODBuckets(sampleTurns, -50), []);
  });

  test('getThemeRampColor returns fallback RGB in non-browser or missing var context', () => {
    const color = getThemeRampColor(null);
    assert.deepEqual(color, { r: 59, g: 130, b: 246 });
  });

  test('TokenSpectrogramCanvas renders container, header controls, and canvas element', () => {
    const html = renderToStaticMarkup(
      React.createElement(TokenSpectrogramCanvas, {
        turns: sampleTurns.slice(0, 10),
      })
    );

    assert.ok(html.includes('Token / Cost Density Spectrogram'));
    assert.ok(html.includes('10 Turns'));
    assert.ok(html.includes('data-testid="token-spectrogram-canvas"'));
    assert.ok(html.includes('data-testid="toggle-metric-tokens"'));
    assert.ok(html.includes('data-testid="toggle-metric-cost"'));
    assert.ok(html.includes('var(--theme-corner-radius, 0.25rem)'));
  });
});
