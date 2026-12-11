import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  useTelemetryStore,
  computeContextSaturation,
  computeEfficiencyRatio,
  resolveModelContextLimit,
} from '../src/store/telemetry-store.ts';
import { AgentWaterfallSwimlane } from '../src/components/telemetry/AgentWaterfallSwimlane.tsx';
import { SaturationEfficiencyMeter } from '../src/components/telemetry/SaturationEfficiencyMeter.tsx';
import type {
  AgentRunSummary,
  AgentRunDetail,
  AgentTurnTelemetry,
  TelemetryChunkPayload,
} from '@gsd-viz/shared';

describe('Telemetry Zustand Store & Waterfall Calculations', () => {
  beforeEach(() => {
    useTelemetryStore.getState().reset();
  });

  test('resolves model context limit with exact and fallback keywords', () => {
    assert.equal(resolveModelContextLimit('claude-3-5-sonnet-20241022'), 200_000);
    assert.equal(resolveModelContextLimit('gemini-1.5-pro'), 2_000_000);
    assert.equal(resolveModelContextLimit('gemini-2.0-flash'), 1_000_000);
    assert.equal(resolveModelContextLimit('gpt-4o'), 128_000);
    assert.equal(resolveModelContextLimit('custom-claude-agent'), 200_000);
    assert.equal(resolveModelContextLimit('unknown-model'), 128_000);
    assert.equal(resolveModelContextLimit(undefined), 128_000);
  });

  test('computes context saturation accurately and triggers warning above 70%', () => {
    // 60k tokens on a 128k model = ~46.88% (no warning)
    const safeSat = computeContextSaturation(60_000, 'gpt-4o');
    assert.equal(safeSat.isWarning, false);
    assert.ok(safeSat.saturationPercentage < 70);

    // 150k tokens on a 200k model = 75% (>70% warning)
    const warnSat = computeContextSaturation(150_000, 'claude-3-5-sonnet');
    assert.equal(warnSat.isWarning, true);
    assert.equal(warnSat.saturationPercentage, 75);

    // Zero tokens handling
    const zeroSat = computeContextSaturation(0, 'gpt-4o');
    assert.equal(zeroSat.saturationPercentage, 0);
    assert.equal(zeroSat.isWarning, false);
  });

  test('computes efficiency ratio tokens/task safely handling zero or negative tasks', () => {
    assert.equal(computeEfficiencyRatio(10_000, 2), 5_000);
    // 0 tasks defaults to Math.max(1, 0)
    assert.equal(computeEfficiencyRatio(12_500, 0), 12_500);
    // Negative tasks defaults to 1
    assert.equal(computeEfficiencyRatio(8_000, -5), 8_000);
  });

  test('initializes with empty store state and toggles drawer', () => {
    const store = useTelemetryStore.getState();
    assert.deepEqual(store.runs, []);
    assert.equal(store.selectedRunId, null);
    assert.equal(store.activeRunDetail, null);
    assert.equal(store.isDrawerOpen, false);

    store.toggleDrawer(true);
    assert.equal(useTelemetryStore.getState().isDrawerOpen, true);

    store.toggleDrawer();
    assert.equal(useTelemetryStore.getState().isDrawerOpen, false);
  });

  test('handleTelemetryChunk updates and appends turns to activeRunDetail and runs summary', () => {
    const mockSummary: AgentRunSummary = {
      runId: 'run-001',
      harness: 'antigravity',
      logPath: '/path/to/log.json',
      startedAt: '2026-11-30T00:00:00Z',
      isStreaming: true,
      totalTurns: 0,
      totalTokens: { prompt: 0, cached: 0, completion: 0, total: 0 },
      totalCostMicroCents: 0,
      totalCostUsd: 0,
      modelsUsed: [],
    };

    const mockDetail: AgentRunDetail = {
      ...mockSummary,
      turns: [],
    };

    useTelemetryStore.setState({
      runs: [mockSummary],
      selectedRunId: 'run-001',
      activeRunDetail: mockDetail,
    });

    const turn1: AgentTurnTelemetry = {
      turnIndex: 0,
      timestamp: '2026-11-30T00:00:05Z',
      model: 'claude-3-5-sonnet',
      promptTokens: 1000,
      cachedTokens: 200,
      completionTokens: 300,
      totalTokens: 1500,
      costMicroCents: 450,
      durationMs: 1200,
      tools: [
        {
          id: 'tool-1',
          toolName: 'read_file',
          startTime: '2026-11-30T00:00:05Z',
          endTime: '2026-11-30T00:00:06Z',
          durationMs: 400,
          status: 'success',
        },
      ],
    };

    const chunk1: TelemetryChunkPayload = {
      runId: 'run-001',
      turn: turn1,
      isComplete: false,
    };

    useTelemetryStore.getState().handleTelemetryChunk(chunk1);

    const updatedDetail = useTelemetryStore.getState().activeRunDetail!;
    assert.ok(updatedDetail);
    assert.equal(updatedDetail.turns.length, 1);
    assert.equal(updatedDetail.totalTurns, 1);
    assert.equal(updatedDetail.totalTokens.total, 1500);
    assert.equal(updatedDetail.totalCostMicroCents, 450);
    assert.deepEqual(updatedDetail.modelsUsed, ['claude-3-5-sonnet']);

    // Append turn 2 with error tool call
    const turn2: AgentTurnTelemetry = {
      turnIndex: 1,
      timestamp: '2026-11-30T00:00:10Z',
      model: 'claude-3-5-sonnet',
      promptTokens: 2000,
      cachedTokens: 500,
      completionTokens: 400,
      totalTokens: 2900,
      costMicroCents: 900,
      durationMs: 2500,
      tools: [
        {
          id: 'tool-2',
          toolName: 'run_command',
          startTime: '2026-11-30T00:00:10Z',
          durationMs: 1500,
          status: 'error',
          error: 'Process exit 1',
        },
      ],
    };

    const chunk2: TelemetryChunkPayload = {
      runId: 'run-001',
      turn: turn2,
      isComplete: true,
    };

    useTelemetryStore.getState().handleTelemetryChunk(chunk2);

    const finalDetail = useTelemetryStore.getState().activeRunDetail!;
    assert.equal(finalDetail.turns.length, 2);
    assert.equal(finalDetail.isStreaming, false);
    assert.equal(finalDetail.totalTokens.prompt, 3000);
    assert.equal(finalDetail.totalTokens.total, 4400);
    assert.equal(finalDetail.totalCostMicroCents, 1350);
  });
});

describe('Telemetry UI Components (AgentWaterfallSwimlane & SaturationEfficiencyMeter)', () => {
  test('AgentWaterfallSwimlane renders empty state cleanly when zero turns', () => {
    const html = renderToStaticMarkup(
      React.createElement(AgentWaterfallSwimlane, { turns: [] })
    );
    assert.ok(html.includes('No Agent Turns Recorded'));
  });

  test('AgentWaterfallSwimlane renders turns and tool spans with duration and status badges', () => {
    const turns: AgentTurnTelemetry[] = [
      {
        turnIndex: 0,
        timestamp: '2026-11-30T00:00:00Z',
        model: 'claude-3-5-sonnet',
        promptTokens: 5000,
        cachedTokens: 1000,
        completionTokens: 500,
        totalTokens: 6500,
        costMicroCents: 2000,
        durationMs: 3400,
        tools: [
          {
            id: 'tool-abc',
            toolName: 'run_command',
            startTime: '2026-11-30T00:00:00Z',
            durationMs: 1250,
            status: 'success',
          },
          {
            id: 'tool-def',
            toolName: 'edit_file',
            startTime: '2026-11-30T00:00:01Z',
            durationMs: 450,
            status: 'error',
            error: 'Target snippet not found',
          },
        ],
      },
    ];

    const html = renderToStaticMarkup(
      React.createElement(AgentWaterfallSwimlane, { turns })
    );

    assert.ok(html.includes('TURN #1'));
    assert.ok(html.includes('claude-3-5-sonnet'));
    assert.ok(html.includes('3400ms'));
    assert.ok(html.includes('run_command'));
    assert.ok(html.includes('edit_file'));
    assert.ok(html.includes('1250ms'));
    assert.ok(html.includes('450ms'));
    assert.ok(html.includes('var(--theme-corner-radius, 0.25rem)'));
  });

  test('SaturationEfficiencyMeter renders saturation percentage and triggers warning badge at >70%', () => {
    // 160k prompt tokens on claude-3-5-sonnet (200k limit) = 80% saturation (>70%)
    const htmlWarning = renderToStaticMarkup(
      React.createElement(SaturationEfficiencyMeter, {
        promptTokens: 160_000,
        totalTokens: 200_000,
        modelName: 'claude-3-5-sonnet',
        completedTasksCount: 4,
        totalCostMicroCents: 10_000_000, // $0.10
      })
    );

    assert.ok(htmlWarning.includes('80%'));
    assert.ok(htmlWarning.includes('&gt;70% SATURATED') || htmlWarning.includes('>70% SATURATED'));
    assert.ok(htmlWarning.includes('50,000')); // 200,000 / 4 = 50,000 tokens/task
    assert.ok(htmlWarning.includes('4 TASKS'));
    assert.ok(htmlWarning.includes('$0.0250')); // $0.10 / 4 = $0.0250
  });

  test('SaturationEfficiencyMeter renders normal meter without warning below 70%', () => {
    // 40k prompt tokens on gpt-4o (128k limit) = ~31.25% saturation
    const htmlNormal = renderToStaticMarkup(
      React.createElement(SaturationEfficiencyMeter, {
        promptTokens: 40_000,
        totalTokens: 50_000,
        modelName: 'gpt-4o',
        completedTasksCount: 1,
        totalCostMicroCents: 2_000_000,
      })
    );

    assert.ok(htmlNormal.includes('31.25%'));
    assert.ok(!htmlNormal.includes('&gt;70% SATURATED'));
    assert.ok(htmlNormal.includes('50,000'));
    assert.ok(htmlNormal.includes('1 TASK'));
  });
});
