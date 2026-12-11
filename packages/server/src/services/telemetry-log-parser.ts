import fs from 'node:fs';
import readline from 'node:readline';
import path from 'node:path';
import {
  AgentHarnessType,
  AgentRunDetail,
  AgentTurnTelemetry,
  AgentToolCallSpan,
} from '@gsd-viz/shared';
import { telemetryPricingService, TelemetryPricingService } from './telemetry-pricing.js';

export interface ParseLogOptions {
  harnessHint?: AgentHarnessType;
  pricingService?: TelemetryPricingService;
  maxLineLength?: number;
}

const DEFAULT_MAX_LINE_LENGTH = 10 * 1024 * 1024; // 10MB per line safety limit (Mitigation T-46-01)

export class TelemetryLogParser {
  private pricing: TelemetryPricingService;

  constructor(pricing?: TelemetryPricingService) {
    this.pricing = pricing || telemetryPricingService;
  }

  /**
   * Determine the harness type from file path or content indicators
   */
  public detectHarness(filePath: string, sampleLines: string[]): AgentHarnessType {
    const normalizedPath = filePath.toLowerCase().replace(/\\/g, '/');

    if (normalizedPath.includes('antigravity') || normalizedPath.includes('.gemini')) {
      return 'antigravity';
    }
    if (normalizedPath.includes('.claude') || normalizedPath.includes('claude')) {
      return 'claude';
    }
    if (normalizedPath.includes('opencode')) {
      return 'opencode';
    }
    if (normalizedPath.includes('codex')) {
      return 'codex';
    }

    // Inspect content sample
    for (const line of sampleLines) {
      if (!line) continue;
      if (line.includes('usageMetadata') || line.includes('candidatesTokenCount') || line.includes('functionCall')) {
        return 'antigravity';
      }
      if (line.includes('cache_read_input_tokens') || line.includes('tool_use') || line.includes('turn_id')) {
        return 'claude';
      }
      if (line.includes('opencode')) {
        return 'opencode';
      }
      if (line.includes('codex')) {
        return 'codex';
      }
    }

    return 'unknown';
  }

  /**
   * Extract phase and plan references from message content, runId, or text
   */
  public extractPhasePlanRef(text: string): { phaseRef?: string; planRef?: string } {
    if (!text) return {};

    let phaseRef: string | undefined;
    let planRef: string | undefined;

    // Matches e.g. "Phase 44", "phase: 44", "phases/44-xxx", "44-01-PLAN.md"
    const phaseMatch = text.match(/(?:phase|Phase)[:\s/]*([0-9]{1,3}(?:-[a-zA-Z0-9_-]+)?)/);
    if (phaseMatch) {
      phaseRef = phaseMatch[1];
    }

    const planMatch = text.match(/([0-9]{1,3}-[0-9]{1,2})(?:-PLAN\.md)?/);
    if (planMatch) {
      planRef = planMatch[1];
    }

    return { phaseRef, planRef };
  }

  /**
   * Stream parse JSONL log line-by-line (D-02, TELEM-02, T-46-01, T-46-02)
   */
  public async parseLogStream(filePath: string, options: ParseLogOptions = {}): Promise<AgentRunDetail> {
    const pricing = options.pricingService || this.pricing;
    const maxLineLength = options.maxLineLength || DEFAULT_MAX_LINE_LENGTH;

    if (!fs.existsSync(filePath)) {
      throw new Error(`Log file not found: ${filePath}`);
    }

    const runId = path.basename(filePath, path.extname(filePath));
    const fileStream = fs.createReadStream(filePath, { encoding: 'utf8' });
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity,
    });

    let harness: AgentHarnessType = options.harnessHint || 'unknown';
    const sampleLines: string[] = [];
    let lineCount = 0;

    let phaseRef: string | undefined;
    let planRef: string | undefined;
    let startedAt = '';
    let completedAt: string | undefined;
    let isStreaming = false;

    const turns: AgentTurnTelemetry[] = [];
    const modelsUsedSet = new Set<string>();

    let totalPrompt = 0;
    let totalCached = 0;
    let totalCompletion = 0;
    let totalCostMicroCents = 0;

    // Tracking active tool spans per turn or globally
    const pendingToolSpans = new Map<string, {
      toolName: string;
      startTime: string;
      startTimestampMs: number;
    }>();

    try {
      for await (const line of rl) {
        lineCount++;
        if (!line || line.trim().length === 0) {
          continue;
        }

        // Enforce maximum line size to guard against malicious/corrupted giant buffers (T-46-01)
        if (line.length > maxLineLength) {
          continue;
        }

        if (sampleLines.length < 10) {
          sampleLines.push(line);
          if (harness === 'unknown') {
            harness = this.detectHarness(filePath, sampleLines);
          }
        }

        // Resilient line parsing (T-46-01, D-02)
        let record: any;
        try {
          record = JSON.parse(line);
        } catch {
          // Truncated trailing line or malformed JSONL event -> skip gracefully
          continue;
        }

        if (!record || typeof record !== 'object') {
          continue;
        }

        const timestamp: string = record.timestamp || record.time || record.date || new Date().toISOString();
        if (!startedAt) {
          startedAt = timestamp;
        }
        completedAt = timestamp;

        // Extract phase / plan refs from any text properties
        const textPayload = typeof record.message === 'string' ? record.message : JSON.stringify(record);
        const refs = this.extractPhasePlanRef(textPayload);
        if (refs.phaseRef && !phaseRef) phaseRef = refs.phaseRef;
        if (refs.planRef && !planRef) planRef = refs.planRef;

        // Check if event signals active streaming / running status
        if (record.isStreaming === true || record.status === 'running') {
          isStreaming = true;
        } else if (record.status === 'completed' || record.status === 'finished') {
          isStreaming = false;
        }

        // ==========================================
        // Harness 1: Antigravity / Gemini CLI
        // ==========================================
        if (harness === 'antigravity' || record.usageMetadata || record.functionCalls || record.functionResponses) {
          if (harness === 'unknown') harness = 'antigravity';

          const model = record.model || record.modelName || 'gemini-2-0-flash';
          modelsUsedSet.add(model);

          // Tool calls tracking in Antigravity
          const currentTools: AgentToolCallSpan[] = [];
          if (Array.isArray(record.functionCalls)) {
            for (const fc of record.functionCalls) {
              const callId = fc.id || `${fc.name}-${timestamp}`;
              pendingToolSpans.set(callId, {
                toolName: fc.name || 'unknown_tool',
                startTime: timestamp,
                startTimestampMs: Date.parse(timestamp) || Date.now(),
              });
            }
          }

          if (Array.isArray(record.functionResponses)) {
            for (const fr of record.functionResponses) {
              const callId = fr.id || `${fr.name}-${timestamp}`;
              const pending = pendingToolSpans.get(callId);
              const endMs = Date.parse(timestamp) || Date.now();
              const startMs = pending ? pending.startTimestampMs : endMs;
              const durationMs = Math.max(0, endMs - startMs);

              currentTools.push({
                id: callId,
                toolName: pending ? pending.toolName : (fr.name || 'tool'),
                startTime: pending ? pending.startTime : timestamp,
                endTime: timestamp,
                durationMs,
                status: fr.error ? 'error' : 'success',
                error: fr.error,
              });
              pendingToolSpans.delete(callId);
            }
          }

          if (record.usageMetadata) {
            const prompt = record.usageMetadata.promptTokenCount || 0;
            const completion = record.usageMetadata.candidatesTokenCount || 0;
            const cached = record.usageMetadata.cachedContentTokenCount || 0;
            const total = record.usageMetadata.totalTokenCount || (prompt + completion);

            const costMicroCents = pricing.calculateCostMicroCents(model, {
              prompt,
              cached,
              completion,
            });

            totalPrompt += prompt;
            totalCached += cached;
            totalCompletion += completion;
            totalCostMicroCents += costMicroCents;

            turns.push({
              turnIndex: turns.length + 1,
              timestamp,
              model,
              promptTokens: prompt,
              cachedTokens: cached,
              completionTokens: completion,
              totalTokens: total,
              costMicroCents,
              durationMs: record.durationMs || 0,
              tools: currentTools,
            });
          }
        }

        // ==========================================
        // Harness 2: Claude Code / OpenCode
        // ==========================================
        else if (harness === 'claude' || harness === 'opencode' || record.usage || record.type === 'tool_use' || record.type === 'tool_result') {
          if (harness === 'unknown') harness = 'claude';

          const model = record.model || 'claude-3-5-sonnet';
          modelsUsedSet.add(model);

          const currentTools: AgentToolCallSpan[] = [];

          // Tool call starts
          if (record.type === 'tool_use' || record.tool_use) {
            const tu = record.tool_use || record;
            const callId = tu.id || `tool-${Date.now()}`;
            pendingToolSpans.set(callId, {
              toolName: tu.name || 'tool',
              startTime: timestamp,
              startTimestampMs: Date.parse(timestamp) || Date.now(),
            });
          }

          // Tool call results
          if (record.type === 'tool_result' || record.tool_result) {
            const tr = record.tool_result || record;
            const callId = tr.tool_use_id || tr.id;
            const pending = pendingToolSpans.get(callId);
            const endMs = Date.parse(timestamp) || Date.now();
            const startMs = pending ? pending.startTimestampMs : endMs;
            const durationMs = Math.max(0, endMs - startMs);

            currentTools.push({
              id: callId || `call-${turns.length}`,
              toolName: pending ? pending.toolName : (tr.name || 'tool'),
              startTime: pending ? pending.startTime : timestamp,
              endTime: timestamp,
              durationMs,
              status: tr.is_error ? 'error' : 'success',
              error: tr.error || (tr.is_error ? String(tr.content) : undefined),
            });
            if (callId) pendingToolSpans.delete(callId);
          }

          if (record.usage) {
            const prompt = record.usage.input_tokens || 0;
            const completion = record.usage.output_tokens || 0;
            const cached = record.usage.cache_read_input_tokens || 0;
            const total = prompt + completion;

            const costMicroCents = pricing.calculateCostMicroCents(model, {
              prompt,
              cached,
              completion,
            });

            totalPrompt += prompt;
            totalCached += cached;
            totalCompletion += completion;
            totalCostMicroCents += costMicroCents;

            turns.push({
              turnIndex: turns.length + 1,
              timestamp,
              model,
              promptTokens: prompt,
              cachedTokens: cached,
              completionTokens: completion,
              totalTokens: total,
              costMicroCents,
              durationMs: record.durationMs || 0,
              tools: currentTools,
            });
          }
        }

        // ==========================================
        // Harness 3: Codex / Copilot or generic turn
        // ==========================================
        else if (record.tokens || record.prompt_tokens || record.completion_tokens) {
          const model = record.model || 'codex';
          modelsUsedSet.add(model);

          const prompt = record.prompt_tokens || record.tokens?.prompt || 0;
          const cached = record.cached_tokens || record.tokens?.cached || 0;
          const completion = record.completion_tokens || record.tokens?.completion || 0;
          const total = prompt + completion;

          const costMicroCents = pricing.calculateCostMicroCents(model, {
            prompt,
            cached,
            completion,
          });

          totalPrompt += prompt;
          totalCached += cached;
          totalCompletion += completion;
          totalCostMicroCents += costMicroCents;

          turns.push({
            turnIndex: turns.length + 1,
            timestamp,
            model,
            promptTokens: prompt,
            cachedTokens: cached,
            completionTokens: completion,
            totalTokens: total,
            costMicroCents,
            durationMs: record.durationMs || 0,
            tools: [],
          });
        }
      }
    } finally {
      rl.close();
      fileStream.destroy();
    }

    // Flush any pending tool spans that didn't receive an explicit end event
    if (pendingToolSpans.size > 0 && turns.length > 0) {
      const lastTurn = turns[turns.length - 1];
      for (const [id, pending] of pendingToolSpans.entries()) {
        lastTurn.tools.push({
          id,
          toolName: pending.toolName,
          startTime: pending.startTime,
          durationMs: 0,
          status: 'running',
        });
      }
    }

    if (!startedAt) {
      startedAt = new Date().toISOString();
    }

    const totalAllTokens = totalPrompt + totalCompletion;

    return {
      runId,
      harness: harness || 'unknown',
      logPath: filePath,
      phaseRef,
      planRef,
      startedAt,
      completedAt,
      isStreaming,
      totalTurns: turns.length,
      totalTokens: {
        prompt: totalPrompt,
        cached: totalCached,
        completion: totalCompletion,
        total: totalAllTokens,
      },
      totalCostMicroCents,
      totalCostUsd: pricing.microCentsToUsd(totalCostMicroCents),
      modelsUsed: Array.from(modelsUsedSet),
      turns,
    };
  }
}

export const telemetryLogParser = new TelemetryLogParser();
