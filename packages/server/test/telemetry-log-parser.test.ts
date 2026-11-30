import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { TelemetryPricingService, DEFAULT_MODEL_PRICING, DEFAULT_FALLBACK_RATE } from '../src/services/telemetry-pricing.js';
import { TelemetryLogParser } from '../src/services/telemetry-log-parser.js';

describe('TelemetryPricingService (D-01, TELEM-01)', () => {
  let pricingService: TelemetryPricingService;

  beforeEach(() => {
    pricingService = new TelemetryPricingService();
  });

  it('resolves standard model names and aliases accurately', () => {
    const claudeRate = pricingService.resolveModelRate('claude-3-5-sonnet-20241022');
    assert.deepEqual(claudeRate, DEFAULT_MODEL_PRICING['claude-3-5-sonnet']);

    const geminiFlashRate = pricingService.resolveModelRate('gemini-2.0-flash-exp');
    assert.deepEqual(geminiFlashRate, DEFAULT_MODEL_PRICING['gemini-2-0-flash']);

    const gpt4oRate = pricingService.resolveModelRate('gpt-4o-mini-2024-07-18');
    assert.deepEqual(gpt4oRate, DEFAULT_MODEL_PRICING['gpt-4o']);

    const unknownRate = pricingService.resolveModelRate('custom-llama-3-70b');
    assert.deepEqual(unknownRate, DEFAULT_FALLBACK_RATE);
  });

  it('calculates integer micro-cents without floating point rounding drift', () => {
    const cost = pricingService.calculateCostMicroCents('claude-3-5-sonnet', {
      prompt: 1_000_000,
      cached: 500_000,
      completion: 200_000,
    });
    assert.equal(cost, 6_150_000);
    assert.equal(pricingService.microCentsToUsd(cost), 6.15);
  });

  it('produces zero floating-point drift over 10,000 turn accumulations', () => {
    let accumulatedMicroCents = 0;
    for (let i = 0; i < 10_000; i++) {
      const turnCost = pricingService.calculateCostMicroCents('gemini-2-0-flash', {
        prompt: 157,
        cached: 42,
        completion: 89,
      });
      assert.equal(Number.isInteger(turnCost), true);
      accumulatedMicroCents += turnCost;
    }

    assert.equal(Number.isInteger(accumulatedMicroCents), true);
    assert.ok(accumulatedMicroCents > 0);
  });

  it('validates custom pricing inputs and prevents negative values (Mitigation T-46-03)', () => {
    pricingService.setCustomPricing('custom-claude', {
      inputMicroCentsPer1M: 5_000_000,
      cachedInputMicroCentsPer1M: 1_000_000,
      outputMicroCentsPer1M: 25_000_000,
    });

    const rate = pricingService.resolveModelRate('custom-claude-v1');
    assert.equal(rate.inputMicroCentsPer1M, 5_000_000);

    assert.throws(() => {
      pricingService.setCustomPricing('bad-model', {
        inputMicroCentsPer1M: -100,
        cachedInputMicroCentsPer1M: 0,
        outputMicroCentsPer1M: 100,
      });
    });
  });
});

describe('TelemetryLogParser (D-02, TELEM-02)', () => {
  let tempDir: string;
  let parser: TelemetryLogParser;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-viz-telemetry-test-'));
    parser = new TelemetryLogParser();
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('parses Antigravity / Gemini logs streaming line-by-line with tool spans', async () => {
    const logPath = path.join(tempDir, 'antigravity-session.jsonl');
    const content = [
      JSON.stringify({
        timestamp: '2026-11-30T00:00:00.000Z',
        message: 'Executing Phase 46-01-PLAN.md task 1',
        model: 'gemini-2.0-flash',
      }),
      JSON.stringify({
        timestamp: '2026-11-30T00:00:01.000Z',
        model: 'gemini-2.0-flash',
        functionCalls: [{ id: 'call-1', name: 'read_file' }],
      }),
      JSON.stringify({
        timestamp: '2026-11-30T00:00:01.500Z',
        model: 'gemini-2.0-flash',
        functionResponses: [{ id: 'call-1', name: 'read_file' }],
        usageMetadata: {
          promptTokenCount: 1000,
          cachedContentTokenCount: 500,
          candidatesTokenCount: 200,
          totalTokenCount: 1200,
        },
      }),
    ].join('\n');

    fs.writeFileSync(logPath, content, 'utf8');

    const result = await parser.parseLogStream(logPath);

    assert.equal(result.harness, 'antigravity');
    assert.equal(result.phaseRef, '46-01-PLAN');
    assert.equal(result.planRef, '46-01');
    assert.equal(result.totalTurns, 1);
    assert.equal(result.totalTokens.prompt, 1000);
    assert.equal(result.totalTokens.cached, 500);
    assert.equal(result.totalTokens.completion, 200);
    assert.ok(result.totalCostMicroCents > 0);
    assert.equal(result.turns[0].tools.length, 1);
    assert.equal(result.turns[0].tools[0].toolName, 'read_file');
    assert.equal(result.turns[0].tools[0].status, 'success');
    assert.equal(result.turns[0].tools[0].durationMs, 500);
  });

  it('parses Claude Code execution logs with tool use and results', async () => {
    const logPath = path.join(tempDir, 'claude-session.jsonl');
    const content = [
      JSON.stringify({
        timestamp: '2026-11-30T01:00:00.000Z',
        message: 'Starting task for Phase 46',
        model: 'claude-3-5-sonnet-20241022',
      }),
      JSON.stringify({
        timestamp: '2026-11-30T01:00:02.000Z',
        type: 'tool_use',
        tool_use: { id: 'tool-call-abc', name: 'bash' },
        model: 'claude-3-5-sonnet',
      }),
      JSON.stringify({
        timestamp: '2026-11-30T01:00:03.000Z',
        type: 'tool_result',
        tool_result: { tool_use_id: 'tool-call-abc', is_error: false },
        usage: {
          input_tokens: 2000,
          cache_read_input_tokens: 1000,
          output_tokens: 400,
        },
        model: 'claude-3-5-sonnet',
      }),
    ].join('\n');

    fs.writeFileSync(logPath, content, 'utf8');

    const result = await parser.parseLogStream(logPath);

    assert.equal(result.harness, 'claude');
    assert.equal(result.phaseRef, '46');
    assert.equal(result.totalTurns, 1);
    assert.equal(result.totalTokens.prompt, 2000);
    assert.equal(result.totalTokens.cached, 1000);
    assert.equal(result.totalTokens.completion, 400);
    assert.equal(result.turns[0].tools.length, 1);
    assert.equal(result.turns[0].tools[0].toolName, 'bash');
    assert.equal(result.turns[0].tools[0].durationMs, 1000);
  });

  it('recovers gracefully from truncated or malformed trailing JSONL lines (Mitigation T-46-01, D-02)', async () => {
    const logPath = path.join(tempDir, 'truncated-session.jsonl');
    const content = [
      JSON.stringify({
        timestamp: '2026-11-30T02:00:00.000Z',
        model: 'gpt-4o',
        tokens: { prompt: 500, completion: 100, cached: 50 },
      }),
      // Truncated trailing line written mid-flush
      '{"timestamp":"2026-11-30T02:00:05.000Z","model":"gpt-4o","mess',
    ].join('\n');

    fs.writeFileSync(logPath, content, 'utf8');

    const result = await parser.parseLogStream(logPath);

    assert.equal(result.totalTurns, 1);
    assert.equal(result.totalTokens.prompt, 500);
    assert.equal(result.totalTokens.completion, 100);
  });

  it('aggregates multiple turns and computes accurate total micro-cents cost', async () => {
    const logPath = path.join(tempDir, 'multi-turn-session.jsonl');
    const content = [
      JSON.stringify({
        timestamp: '2026-11-30T03:00:00.000Z',
        model: 'claude-3-5-sonnet',
        usage: { input_tokens: 1_000_000, output_tokens: 0, cache_read_input_tokens: 0 },
      }),
      JSON.stringify({
        timestamp: '2026-11-30T03:01:00.000Z',
        model: 'claude-3-5-sonnet',
        usage: { input_tokens: 0, output_tokens: 100_000, cache_read_input_tokens: 0 },
      }),
    ].join('\n');

    fs.writeFileSync(logPath, content, 'utf8');

    const result = await parser.parseLogStream(logPath);

    // Turn 1: 1M input @ $3.00 = 3,000,000 micro-cents
    // Turn 2: 100k output @ $15.00/1M = 1,500,000 micro-cents
    // Total: 4,500,000 micro-cents = $4.50 USD
    assert.equal(result.totalTurns, 2);
    assert.equal(result.totalCostMicroCents, 4_500_000);
    assert.equal(result.totalCostUsd, 4.5);
  });
});
