import {
  ModelPricingRate,
  ModelPricingRateSchema,
  ModelPricingConfig,
  TelemetryPricingResponse,
} from '@gsd-viz/shared';

// 1 USD = 100 cents = 1,000,000 micro-cents (1 micro-cent = $0.000001 USD)
// Per 1M tokens:
// rate in USD * 1,000,000 = micro-cents per 1M tokens

export const DEFAULT_MODEL_PRICING: Record<string, ModelPricingRate> = {
  // Claude 3.5 Sonnet: $3.00 prompt / $0.30 cached / $15.00 output
  'claude-3-5-sonnet': {
    inputMicroCentsPer1M: 3_000_000,
    cachedInputMicroCentsPer1M: 300_000,
    outputMicroCentsPer1M: 15_000_000,
  },
  // Claude 3.7 Sonnet: $3.00 prompt / $0.30 cached / $15.00 output
  'claude-3-7-sonnet': {
    inputMicroCentsPer1M: 3_000_000,
    cachedInputMicroCentsPer1M: 300_000,
    outputMicroCentsPer1M: 15_000_000,
  },
  // Gemini 2.0 Flash: $0.10 prompt / $0.025 cached / $0.40 output
  'gemini-2-0-flash': {
    inputMicroCentsPer1M: 100_000,
    cachedInputMicroCentsPer1M: 25_000,
    outputMicroCentsPer1M: 400_000,
  },
  // Gemini 1.5 Pro / 2.5 Pro / 3.0 Pro: $1.25 prompt / $0.3125 cached / $5.00 output
  'gemini-1-5-pro': {
    inputMicroCentsPer1M: 1_250_000,
    cachedInputMicroCentsPer1M: 312_500,
    outputMicroCentsPer1M: 5_000_000,
  },
  'gemini-2-5-pro': {
    inputMicroCentsPer1M: 1_250_000,
    cachedInputMicroCentsPer1M: 312_500,
    outputMicroCentsPer1M: 5_000_000,
  },
  'gemini-3-0-pro': {
    inputMicroCentsPer1M: 1_250_000,
    cachedInputMicroCentsPer1M: 312_500,
    outputMicroCentsPer1M: 5_000_000,
  },
  // GPT-4o: $2.50 prompt / $1.25 cached / $10.00 output
  'gpt-4o': {
    inputMicroCentsPer1M: 2_500_000,
    cachedInputMicroCentsPer1M: 1_250_000,
    outputMicroCentsPer1M: 10_000_000,
  },
  // Codex / Copilot fallback rates: $2.00 prompt / $0.50 cached / $8.00 output
  'codex': {
    inputMicroCentsPer1M: 2_000_000,
    cachedInputMicroCentsPer1M: 500_000,
    outputMicroCentsPer1M: 8_000_000,
  },
};

export const DEFAULT_FALLBACK_RATE: ModelPricingRate = {
  inputMicroCentsPer1M: 2_000_000,
  cachedInputMicroCentsPer1M: 500_000,
  outputMicroCentsPer1M: 8_000_000,
};

export interface TokenUsage {
  prompt: number;
  cached: number;
  completion: number;
}

export class TelemetryPricingService {
  private customPricing: Map<string, ModelPricingRate> = new Map();

  /**
   * Normalize model names and alias matching
   * e.g. "claude-3-5-sonnet-20241022" -> "claude-3-5-sonnet"
   * e.g. "gemini-2.0-flash-exp" -> "gemini-2-0-flash"
   */
  public resolveModelRate(modelName: string): ModelPricingRate {
    if (!modelName) {
      return DEFAULT_FALLBACK_RATE;
    }

    const normalized = modelName.toLowerCase().trim().replace(/[._]/g, '-');

    // 1. Check exact match in custom pricing
    if (this.customPricing.has(normalized)) {
      return this.customPricing.get(normalized)!;
    }

    // 2. Check exact match in default pricing
    if (DEFAULT_MODEL_PRICING[normalized]) {
      return DEFAULT_MODEL_PRICING[normalized];
    }

    // 3. Check custom pricing prefix matching
    for (const [key, rate] of this.customPricing.entries()) {
      if (normalized.startsWith(key) || normalized.includes(key)) {
        return rate;
      }
    }

    // 4. Check default pricing prefix / substring matching
    const knownKeys = Object.keys(DEFAULT_MODEL_PRICING);
    // Sort longer keys first so "claude-3-5-sonnet" matches before generic prefixes
    knownKeys.sort((a, b) => b.length - a.length);

    for (const key of knownKeys) {
      if (normalized.startsWith(key) || normalized.includes(key)) {
        return DEFAULT_MODEL_PRICING[key];
      }
    }

    // Fallback
    return DEFAULT_FALLBACK_RATE;
  }

  /**
   * Calculate integer micro-cents without float drift
   * Formula:
   * (promptTokens * inputRate + cachedTokens * cachedRate + completionTokens * outputRate) / 1,000,000
   * Rounded to nearest integer micro-cent
   */
  public calculateCostMicroCents(model: string, usage: TokenUsage): number {
    const rate = this.resolveModelRate(model);

    const promptTokens = Math.max(0, Math.floor(usage.prompt || 0));
    const cachedTokens = Math.max(0, Math.floor(usage.cached || 0));
    const completionTokens = Math.max(0, Math.floor(usage.completion || 0));

    // Calculate in integer micro-cents
    // Rate is in micro-cents per 1,000,000 tokens
    // Using BigInt or high-precision integer math to prevent overflow and floating point rounding drift
    const promptCost = (BigInt(promptTokens) * BigInt(rate.inputMicroCentsPer1M) + 500_000n) / 1_000_000n;
    const cachedCost = (BigInt(cachedTokens) * BigInt(rate.cachedInputMicroCentsPer1M) + 500_000n) / 1_000_000n;
    const completionCost = (BigInt(completionTokens) * BigInt(rate.outputMicroCentsPer1M) + 500_000n) / 1_000_000n;

    const totalMicroCents = Number(promptCost + cachedCost + completionCost);
    return Math.max(0, totalMicroCents);
  }

  /**
   * Helper to convert micro-cents to standard USD float for display
   * 1 micro-cent = $0.000001
   */
  public microCentsToUsd(microCents: number): number {
    if (!Number.isFinite(microCents) || microCents <= 0) {
      return 0;
    }
    return microCents / 1_000_000;
  }

  /**
   * Update or set custom model pricing (validated with Zod to enforce positive integers - T-46-03)
   */
  public setCustomPricing(model: string, rate: ModelPricingRate): void {
    const validatedRate = ModelPricingRateSchema.parse(rate);
    const normalizedKey = model.toLowerCase().trim().replace(/[._]/g, '-');
    this.customPricing.set(normalizedKey, validatedRate);
  }

  /**
   * Get complete pricing configuration
   */
  public getPricingConfig(): TelemetryPricingResponse {
    const rates: ModelPricingConfig = { ...DEFAULT_MODEL_PRICING };
    for (const [key, val] of this.customPricing.entries()) {
      rates[key] = val;
    }
    return {
      rates,
      defaultFallback: DEFAULT_FALLBACK_RATE,
    };
  }

  /**
   * Reset any custom overrides (useful for testing)
   */
  public resetCustomPricing(): void {
    this.customPricing.clear();
  }
}

export const telemetryPricingService = new TelemetryPricingService();
