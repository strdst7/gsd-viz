import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { TelemetryService } from '../src/services/telemetry-service.js';
import { SSEHub } from '../src/streaming/sse-hub.js';
import { createServer } from '../src/server.js';
import { telemetryPricingService } from '../src/services/telemetry-pricing.js';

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

    // Wait for debounce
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

describe('Fastify REST endpoints for telemetry & pricing (D-03, TELEM-03)', () => {
  let tmpDir: string;
  let serverInstance: any;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-server-telemetry-test-'));
    fs.mkdirSync(path.join(tmpDir, '.planning', 'logs'), { recursive: true });

    const logFile = path.join(tmpDir, '.planning', 'logs', 'run-rest-01.jsonl');
    const logContent = [
      JSON.stringify({
        timestamp: '2026-11-30T02:00:00.000Z',
        model: 'gemini-2-0-flash',
        usageMetadata: { promptTokenCount: 1500, candidatesTokenCount: 300 },
        message: 'Phase 46 plan 46-02 testing',
      }),
      JSON.stringify({
        timestamp: '2026-11-30T02:01:00.000Z',
        model: 'gemini-2-0-flash',
        usageMetadata: { promptTokenCount: 2000, candidatesTokenCount: 400 },
      }),
    ].join('\n') + '\n';
    fs.writeFileSync(logFile, logContent, 'utf8');

    const app = await createServer({
      workspaceRoot: tmpDir,
      enableWatcher: false,
    });
    serverInstance = app.server;
  });

  afterEach(async () => {
    if (serverInstance) {
      await serverInstance.close();
    }
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  });

  it('GET /api/telemetry/runs returns 200 with runs array', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/telemetry/runs',
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(Array.isArray(body));
    const target = body.find((r: any) => r.runId === 'run-rest-01');
    assert.ok(target, 'Expected run-rest-01 in runs list');
    assert.equal(target.phaseRef, '46');
    assert.equal(target.totalTurns, 2);
  });

  it('GET /api/telemetry/runs/:id returns 200 with turns and tool spans', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/telemetry/runs/run-rest-01',
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.runId, 'run-rest-01');
    assert.equal(body.totalTurns, 2);
    assert.equal(body.turns.length, 2);
    assert.equal(body.turns[0].promptTokens, 1500);
  });

  it('GET /api/telemetry/runs/:id returns 404 for unknown run', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/telemetry/runs/non-existent-run',
    });

    assert.equal(res.statusCode, 404);
  });

  it('GET /api/telemetry/pricing and PUT /api/telemetry/pricing updates rates dynamically', async () => {
    const getRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/telemetry/pricing',
    });
    assert.equal(getRes.statusCode, 200);
    const getBody = JSON.parse(getRes.body);
    assert.ok(getBody.rates['gemini-2-0-flash']);
    assert.ok(getBody.defaultFallback);

    // Update custom pricing
    const putRes = await serverInstance.inject({
      method: 'PUT',
      url: '/api/telemetry/pricing',
      payload: {
        rates: {
          'custom-telemetry-model': {
            inputMicroCentsPer1M: 50000,
            cachedInputMicroCentsPer1M: 10000,
            outputMicroCentsPer1M: 200000,
          },
        },
      },
    });

    assert.equal(putRes.statusCode, 200);
    const putBody = JSON.parse(putRes.body);
    assert.equal(putBody.rates['custom-telemetry-model'].inputMicroCentsPer1M, 50000);
    assert.equal(putBody.rates['custom-telemetry-model'].outputMicroCentsPer1M, 200000);
  });

  it('supports project-scoped route aliases (/api/v1/projects/:id/telemetry/runs)', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/v1/projects/default/telemetry/runs',
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(Array.isArray(body));
    const target = body.find((r: any) => r.runId === 'run-rest-01');
    assert.ok(target);

    const detailRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/v1/projects/default/telemetry/runs/run-rest-01',
    });
    assert.equal(detailRes.statusCode, 200);
    const detailBody = JSON.parse(detailRes.body);
    assert.equal(detailBody.runId, 'run-rest-01');
  });

  it('PUT /api/telemetry/pricing enforces 400 validation on invalid or negative pricing (T-46-03)', async () => {
    const putRes = await serverInstance.inject({
      method: 'PUT',
      url: '/api/telemetry/pricing',
      payload: {
        rates: {
          'invalid-model': {
            inputMicroCentsPer1M: -50,
            cachedInputMicroCentsPer1M: 0,
            outputMicroCentsPer1M: 100,
          },
        },
      },
    });

    assert.equal(putRes.statusCode, 400);
    const body = JSON.parse(putRes.body);
    assert.equal(body.error, 'Bad Request');
  });
});
