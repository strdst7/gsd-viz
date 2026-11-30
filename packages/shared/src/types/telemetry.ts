import { z } from 'zod';

// ==========================================
// Model Pricing & Cost Engine Schemas (D-01)
// ==========================================

export const ModelPricingRateSchema = z.object({
  inputMicroCentsPer1M: z.number().int().nonnegative(),
  cachedInputMicroCentsPer1M: z.number().int().nonnegative(),
  outputMicroCentsPer1M: z.number().int().nonnegative(),
});
export type ModelPricingRate = z.infer<typeof ModelPricingRateSchema>;

export const ModelPricingConfigSchema = z.record(z.string(), ModelPricingRateSchema);
export type ModelPricingConfig = z.infer<typeof ModelPricingConfigSchema>;

export const TelemetryPricingResponseSchema = z.object({
  rates: ModelPricingConfigSchema,
  defaultFallback: ModelPricingRateSchema,
});
export type TelemetryPricingResponse = z.infer<typeof TelemetryPricingResponseSchema>;

// ==========================================
// Agent Execution Telemetry Schemas (D-02)
// ==========================================

export const AgentHarnessTypeSchema = z.enum([
  'antigravity',
  'claude',
  'opencode',
  'codex',
  'unknown',
]);
export type AgentHarnessType = z.infer<typeof AgentHarnessTypeSchema>;

export const AgentToolCallSpanSchema = z.object({
  id: z.string(),
  toolName: z.string(),
  startTime: z.string(),
  endTime: z.string().optional(),
  durationMs: z.number().nonnegative(),
  status: z.enum(['success', 'error', 'running']),
  error: z.string().optional(),
});
export type AgentToolCallSpan = z.infer<typeof AgentToolCallSpanSchema>;

export const AgentTurnTelemetrySchema = z.object({
  turnIndex: z.number().int().nonnegative(),
  timestamp: z.string(),
  model: z.string(),
  promptTokens: z.number().int().nonnegative(),
  cachedTokens: z.number().int().nonnegative(),
  completionTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative(),
  costMicroCents: z.number().int().nonnegative(),
  durationMs: z.number().nonnegative(),
  tools: z.array(AgentToolCallSpanSchema),
});
export type AgentTurnTelemetry = z.infer<typeof AgentTurnTelemetrySchema>;

export const AgentRunSummarySchema = z.object({
  runId: z.string(),
  harness: AgentHarnessTypeSchema,
  logPath: z.string(),
  phaseRef: z.string().optional(),
  planRef: z.string().optional(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
  isStreaming: z.boolean(),
  totalTurns: z.number().int().nonnegative(),
  totalTokens: z.object({
    prompt: z.number().int().nonnegative(),
    cached: z.number().int().nonnegative(),
    completion: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
  totalCostMicroCents: z.number().int().nonnegative(),
  totalCostUsd: z.number().nonnegative(),
  modelsUsed: z.array(z.string()),
});
export type AgentRunSummary = z.infer<typeof AgentRunSummarySchema>;

export const AgentRunDetailSchema = AgentRunSummarySchema.extend({
  turns: z.array(AgentTurnTelemetrySchema),
});
export type AgentRunDetail = z.infer<typeof AgentRunDetailSchema>;
