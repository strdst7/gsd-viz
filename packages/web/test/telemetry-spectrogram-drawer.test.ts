import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AgentTurnTelemetry, AgentRunSummary, AgentRunDetail } from '@gsd-viz/shared';
import {
  calculateLODBuckets,
  getThemeRampColor,
  TokenSpectrogramCanvas,
} from '../src/components/telemetry/TokenSpectrogramCanvas.tsx';
import { AgentTelemetryDrawer } from '../src/components/telemetry/AgentTelemetryDrawer.tsx';
import { useTelemetryStore } from '../src/store/telemetry-store.ts';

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

describe('AgentTelemetryDrawer Component', () => {
  beforeEach(() => {
    useTelemetryStore.getState().reset();
  });

  test('AgentTelemetryDrawer returns null when drawer is closed', () => {
    useTelemetryStore.setState({ isDrawerOpen: false });
    const html = renderToStaticMarkup(React.createElement(AgentTelemetryDrawer, {}));
    assert.equal(html, '');
  });

  test('AgentTelemetryDrawer renders header, tabs, and selected run when drawer is open', () => {
    const mockSummary: AgentRunSummary = {
      runId: 'run-drawer-test',
      harness: 'antigravity',
      logPath: '/tmp/test.json',
      startedAt: '2026-11-30T00:00:00Z',
      isStreaming: false,
      totalTurns: 2,
      totalTokens: { prompt: 2000, cached: 500, completion: 500, total: 3000 },
      totalCostMicroCents: 1500,
      totalCostUsd: 0.000015,
      modelsUsed: ['claude-3-5-sonnet'],
    };

    const mockDetail: AgentRunDetail = {
      ...mockSummary,
      turns: [
        {
          turnIndex: 0,
          timestamp: '2026-11-30T00:00:00Z',
          model: 'claude-3-5-sonnet',
          promptTokens: 1000,
          cachedTokens: 250,
          completionTokens: 250,
          totalTokens: 1500,
          costMicroCents: 750,
          durationMs: 1200,
          tools: [],
        },
      ],
    };

    useTelemetryStore.setState({
      isDrawerOpen: true,
      runs: [mockSummary],
      selectedRunId: 'run-drawer-test',
      activeRunDetail: mockDetail,
    });

    const html = renderToStaticMarkup(React.createElement(AgentTelemetryDrawer, {}));

    assert.ok(html.includes('Agent Telemetry Station'));
    assert.ok(html.includes('run-drawer-test'));
    assert.ok(html.includes('antigravity'));
    assert.ok(html.includes('Spectrogram Density'));
    assert.ok(html.includes('Execution Waterfall'));
    assert.ok(html.includes('Saturation &amp; Models') || html.includes('Saturation & Models'));
    assert.ok(html.includes('data-testid="tab-spectrogram"'));
    assert.ok(html.includes('data-testid="tab-waterfall"'));
    assert.ok(html.includes('data-testid="tab-saturation"'));
  });
});
