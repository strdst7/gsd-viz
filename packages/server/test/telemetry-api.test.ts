import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { TelemetryService } from '../src/services/telemetry-service.js';
import { SSEHub } from '../src/streaming/sse-hub.js';

describe('TelemetryService coordinator & live file tailing (D-02, D-03)', () => {
  let tmpDir: string;
  let sseHub: SSEHub;
  let service: TelemetryService;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-telemetry-test-'));
    fs.mkdirSync(path.join(tmpDir, '.planning', 'logs'), { recursive: true });
    sseHub = new SSEHub(0);
    service = new TelemetryService({
      workspaceRoot: tmpDir,
      sseHub,
      debounceMs: 100,
      includeExternalHarnesses: false,
    });
  });

  afterEach(() => {
    service.close();
    sseHub.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  });

  it('discovers execution logs across planning directory and parses summaries', async () => {
    const logFile = path.join(tmpDir, '.planning', 'logs', 'run-46-01.jsonl');
    const line1 = JSON.stringify({
      timestamp: '2026-11-30T01:00:00.000Z',
      model: 'gemini-2-0-flash',
      usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 200, totalTokenCount: 1200 },
      message: 'Executing phase 46 plan 46-01',
    });
    fs.writeFileSync(logFile, line1 + '\n', 'utf8');

    const runs = await service.discoverRuns();
    assert.equal(runs.length, 1);
    assert.equal(runs[0].runId, 'run-46-01');
    assert.equal(runs[0].phaseRef, '46');
    assert.equal(runs[0].planRef, '46-01');
    assert.equal(runs[0].totalTurns, 1);
    assert.equal(runs[0].totalTokens.prompt, 1000);
  });

  it('watches active log file appends and broadcasts TELEMETRY_CHUNK_RECEIVED events over SSE', async () => {
    const logFile = path.join(tmpDir, '.planning', 'logs', 'live-run.jsonl');
    const initialLine = JSON.stringify({
      timestamp: '2026-11-30T01:00:00.000Z',
      model: 'claude-3-5-sonnet',
      status: 'running',
      usage: { input_tokens: 500, output_tokens: 100 },
    });
    fs.writeFileSync(logFile, initialLine + '\n', 'utf8');

    await service.watchRun(logFile, 'live-run');

    // Subscribe to SSE hub buffer
    assert.equal(sseHub.getBufferedEvents().length, 0);

    // Append a second turn to the log file
    const secondLine = JSON.stringify({
      timestamp: '2026-11-30T01:01:00.000Z',
      model: 'claude-3-5-sonnet',
      status: 'completed',
      usage: { input_tokens: 800, output_tokens: 250 },
    });
    fs.appendFileSync(logFile, secondLine + '\n', 'utf8');

    // Manually trigger processNewLogLines or wait for debounce
    await new Promise((resolve) => setTimeout(resolve, 250));

    const events = sseHub.getBufferedEvents();
    assert.ok(events.length >= 1, `Expected at least 1 SSE event, received ${events.length}`);

    const chunkEvent = events.find((e) => e.type === 'TELEMETRY_CHUNK_RECEIVED');
    assert.ok(chunkEvent, 'Expected TELEMETRY_CHUNK_RECEIVED event');
    assert.equal((chunkEvent?.data as any).runId, 'live-run');
    assert.equal((chunkEvent?.data as any).turn.turnIndex, 2);

    const completedEvent = events.find((e) => e.type === 'TELEMETRY_RUN_COMPLETED');
    assert.ok(completedEvent, 'Expected TELEMETRY_RUN_COMPLETED event');
    assert.equal((completedEvent?.data as any).runId, 'live-run');
    assert.equal((completedEvent?.data as any).summary.totalTurns, 2);
  });
});
