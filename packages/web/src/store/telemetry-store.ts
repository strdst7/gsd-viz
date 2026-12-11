import { create } from 'zustand';
import type {
  AgentRunSummary,
  AgentRunDetail,
  AgentTurnTelemetry,
  TelemetryChunkPayload,
} from '@gsd-viz/shared';
import {
  AgentRunSummarySchema,
  AgentRunDetailSchema,
  AgentTurnTelemetrySchema,
} from '@gsd-viz/shared';

export interface ModelContextWindowConfig {
  [modelKeyword: string]: number;
}

// Known context limits (in tokens) with fallback ceiling
export const MODEL_CONTEXT_LIMITS: ModelContextWindowConfig = {
  'claude-3-5-sonnet': 200_000,
  'claude-3-7-sonnet': 200_000,
  'claude-3-opus': 200_000,
  'claude-3-sonnet': 200_000,
  'claude-3-haiku': 200_000,
  'claude-2': 100_000,
  'gpt-4o': 128_000,
  'gpt-4o-mini': 128_000,
  'gpt-4-turbo': 128_000,
  'gpt-4': 8_192,
  'o1': 200_000,
  'o1-mini': 128_000,
  'o3-mini': 200_000,
  'gemini-1.5-pro': 2_000_000,
  'gemini-1.5-flash': 1_000_000,
  'gemini-2.0-flash': 1_000_000,
  'gemini-2.0-pro': 2_000_000,
  'deepseek': 64_000,
};

export const DEFAULT_CONTEXT_LIMIT = 128_000;

export function resolveModelContextLimit(modelName?: string): number {
  if (!modelName) return DEFAULT_CONTEXT_LIMIT;
  const normalized = modelName.toLowerCase().trim();

  // Try exact or substring matches
  for (const [key, limit] of Object.entries(MODEL_CONTEXT_LIMITS)) {
    if (normalized.includes(key)) {
      return limit;
    }
  }

  // Broad family fallbacks
  if (normalized.includes('claude')) return 200_000;
  if (normalized.includes('gemini')) return 1_000_000;
  if (normalized.includes('gpt-4')) return 128_000;
  if (normalized.includes('o1') || normalized.includes('o3')) return 128_000;

  return DEFAULT_CONTEXT_LIMIT;
}

export function computeContextSaturation(
  promptTokens: number,
  modelName?: string
): {
  saturationPercentage: number;
  modelContextLimit: number;
  isWarning: boolean;
} {
  const modelContextLimit = resolveModelContextLimit(modelName);
  const rawPercentage = (Math.max(0, promptTokens) / modelContextLimit) * 100;
  const saturationPercentage = Number(rawPercentage.toFixed(2));
  const isWarning = saturationPercentage > 70;

  return {
    saturationPercentage,
    modelContextLimit,
    isWarning,
  };
}

export function computeEfficiencyRatio(
  totalTokens: number,
  completedTasksCount: number = 1
): number {
  const safeCount = Math.max(1, completedTasksCount);
  return Math.round(Math.max(0, totalTokens) / safeCount);
}

export interface TelemetryStoreState {
  runs: AgentRunSummary[];
  selectedRunId: string | null;
  activeRunDetail: AgentRunDetail | null;
  isLoadingRuns: boolean;
  isLoadingDetail: boolean;
  error: string | null;
  isDrawerOpen: boolean;

  // Actions
  fetchRuns: () => Promise<void>;
  fetchRunDetail: (runId: string) => Promise<void>;
  handleTelemetryChunk: (chunk: TelemetryChunkPayload) => void;
  selectRun: (runId: string | null) => Promise<void>;
  toggleDrawer: (open?: boolean) => void;
  reset: () => void;
}

export const useTelemetryStore = create<TelemetryStoreState>((set, get) => ({
  runs: [],
  selectedRunId: null,
  activeRunDetail: null,
  isLoadingRuns: false,
  isLoadingDetail: false,
  error: null,
  isDrawerOpen: false,

  fetchRuns: async () => {
    set({ isLoadingRuns: true, error: null });
    try {
      const res = await fetch('/api/telemetry/runs');
      if (!res.ok) {
        throw new Error(`Failed to fetch runs: HTTP ${res.status}`);
      }
      const data = await res.json();
      const rawRuns = Array.isArray(data) ? data : data.runs || [];
      // T-47-01: Validate API payloads against schema
      const validatedRuns: AgentRunSummary[] = [];
      for (const item of rawRuns) {
        const parsed = AgentRunSummarySchema.safeParse(item);
        if (parsed.success) {
          validatedRuns.push(parsed.data);
        } else {
          console.warn('[TelemetryStore] Skipping malformed run summary:', parsed.error);
        }
      }
      set({ runs: validatedRuns, isLoadingRuns: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : String(err),
        isLoadingRuns: false,
      });
    }
  },

  fetchRunDetail: async (runId: string) => {
    if (!runId) return;
    set({ isLoadingDetail: true, error: null });
    try {
      const res = await fetch(`/api/telemetry/runs/${encodeURIComponent(runId)}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch run detail for ${runId}: HTTP ${res.status}`);
      }
      const data = await res.json();
      // T-47-01: Validate API payloads against schema
      const parsed = AgentRunDetailSchema.safeParse(data);
      if (!parsed.success) {
        throw new Error(`Invalid run detail payload format: ${parsed.error.message}`);
      }
      set({ activeRunDetail: parsed.data, isLoadingDetail: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : String(err),
        isLoadingDetail: false,
      });
    }
  },

  handleTelemetryChunk: (chunk: TelemetryChunkPayload) => {
    if (!chunk || !chunk.runId) return;

    // Validate turn telemetry schema (T-47-01)
    const parsedTurn = AgentTurnTelemetrySchema.safeParse(chunk.turn);
    if (!parsedTurn.success) {
      console.warn('[TelemetryStore] Dropping invalid turn telemetry chunk:', parsedTurn.error);
      return;
    }
    const validatedTurn = parsedTurn.data;

    set((state) => {
      // 1. Update activeRunDetail if this chunk belongs to the selected run
      let nextActiveDetail = state.activeRunDetail;
      if (state.selectedRunId === chunk.runId && state.activeRunDetail) {
        const existingTurns = state.activeRunDetail.turns || [];
        const turnIdx = existingTurns.findIndex((t) => t.turnIndex === validatedTurn.turnIndex);

        let nextTurns: AgentTurnTelemetry[];
        if (turnIdx >= 0) {
          nextTurns = existingTurns.map((t, idx) => (idx === turnIdx ? validatedTurn : t));
        } else {
          nextTurns = [...existingTurns, validatedTurn].sort((a, b) => a.turnIndex - b.turnIndex);
        }

        // Recalculate totals
        const prompt = nextTurns.reduce((acc, t) => acc + (t.promptTokens || 0), 0);
        const cached = nextTurns.reduce((acc, t) => acc + (t.cachedTokens || 0), 0);
        const completion = nextTurns.reduce((acc, t) => acc + (t.completionTokens || 0), 0);
        const total = prompt + cached + completion;
        const totalCostMicroCents = nextTurns.reduce((acc, t) => acc + (t.costMicroCents || 0), 0);
        const modelsSet = new Set(nextTurns.map((t) => t.model).filter(Boolean));

        nextActiveDetail = {
          ...state.activeRunDetail,
          isStreaming: !chunk.isComplete,
          totalTurns: nextTurns.length,
          totalTokens: {
            prompt,
            cached,
            completion,
            total,
          },
          totalCostMicroCents,
          totalCostUsd: totalCostMicroCents / 100_000_000,
          modelsUsed: Array.from(modelsSet),
          turns: nextTurns,
        };
      }

      // 2. Update runs summary list if run exists
      const nextRuns = state.runs.map((r) => {
        if (r.runId !== chunk.runId) return r;
        const isStreaming = !chunk.isComplete;
        const nextTotalTurns = Math.max(r.totalTurns, validatedTurn.turnIndex + 1);
        const nextModels = r.modelsUsed.includes(validatedTurn.model)
          ? r.modelsUsed
          : [...r.modelsUsed, validatedTurn.model];

        return {
          ...r,
          isStreaming,
          totalTurns: nextTotalTurns,
          modelsUsed: nextModels,
        };
      });

      return {
        activeRunDetail: nextActiveDetail,
        runs: nextRuns,
      };
    });
  },

  selectRun: async (runId: string | null) => {
    set({ selectedRunId: runId, activeRunDetail: null, error: null });
    if (runId) {
      await get().fetchRunDetail(runId);
    }
  },

  toggleDrawer: (open?: boolean) => {
    set((state) => ({
      isDrawerOpen: typeof open === 'boolean' ? open : !state.isDrawerOpen,
    }));
  },

  reset: () => {
    set({
      runs: [],
      selectedRunId: null,
      activeRunDetail: null,
      isLoadingRuns: false,
      isLoadingDetail: false,
      error: null,
      isDrawerOpen: false,
    });
  },
}));
