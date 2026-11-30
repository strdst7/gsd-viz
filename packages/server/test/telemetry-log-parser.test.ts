import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { TelemetryPricingService, DEFAULT_MODEL_PRICING, DEFAULT_FALLBACK_RATE } from '../src/services/telemetry-pricing.js';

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
    // 1,000,000 prompt tokens for Claude 3.5 Sonnet = 3,000,000 micro-cents ($3.00)
    // 500,000 cached tokens = 150,000 micro-cents ($0.15)
    // 200,000 completion tokens = 3,000,000 micro-cents ($3.00)
    // Total = 6,150,000 micro-cents = $6.15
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
    // 10,000 turns of small prompt/completion:
    // e.g. 157 prompt tokens, 42 cached tokens, 89 completion tokens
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

    // Assert negative rate throws validation error
    assert.throws(() => {
      pricingService.setCustomPricing('bad-model', {
        inputMicroCentsPer1M: -100,
        cachedInputMicroCentsPer1M: 0,
        outputMicroCentsPer1M: 100,
      });
    });
  });
});
