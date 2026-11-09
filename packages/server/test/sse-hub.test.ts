import { describe, it } from 'node:test';
import assert from 'node:assert';
import { SSEHub } from '../src/streaming/sse-hub.js';
import { createServer } from '../src/server.js';

describe('SSEHub and Server endpoints', () => {
  it('assigns monotonic event IDs and respects ring buffer bound', () => {
    const hub = new SSEHub(0); // disable heartbeat for testing
    assert.strictEqual(hub.currentSequence, 0);

    const ev1 = hub.broadcast('STATE_SNAPSHOT', { test: 1 });
    assert.strictEqual(ev1.id, 1);
    assert.strictEqual(hub.currentSequence, 1);

    const ev2 = hub.broadcast('PHASE_UPDATED', { phase: '01' });
    assert.strictEqual(ev2.id, 2);
    assert.strictEqual(hub.currentSequence, 2);

    // Broadcast more than 100 events to verify ring buffer eviction
    for (let i = 3; i <= 105; i++) {
      hub.broadcast('HEARTBEAT', { i });
    }

    assert.strictEqual(hub.currentSequence, 105);
    const buffer = hub.getBufferedEvents();
    assert.strictEqual(buffer.length, 100);
    // Buffer should contain events 6 through 105
    assert.strictEqual(buffer[0].id, 6);
    assert.strictEqual(buffer[buffer.length - 1].id, 105);

    hub.close();
  });

  it('replays missed events for reconnecting clients', () => {
    const hub = new SSEHub(0);
    hub.broadcast('PHASE_UPDATED', { phase: '01' }); // id 1
    hub.broadcast('PHASE_UPDATED', { phase: '02' }); // id 2
    hub.broadcast('PHASE_UPDATED', { phase: '03' }); // id 3

    const writtenChunks: string[] = [];
    const mockReply: any = {
      raw: {
        write: (chunk: string) => {
          writtenChunks.push(chunk);
          return true;
        },
      },
    };

    // Replay events after id 1
    hub.replayFrom(1, mockReply);
    assert.strictEqual(writtenChunks.length, 6); // 3 writes per event (id, event, data)
    assert.ok(writtenChunks[0].includes('id: 2'));
    assert.ok(writtenChunks[3].includes('id: 3'));

    hub.close();
  });

  it('Fastify server starts and serves /api/health and /api/workspace', async () => {
    const { server, workspaceRoot } = await createServer({
      heartbeatIntervalMs: 0,
    });

    const healthRes = await server.inject({
      method: 'GET',
      url: '/api/health',
    });

    assert.strictEqual(healthRes.statusCode, 200);
    const healthJson = healthRes.json();
    assert.strictEqual(healthJson.status, 'ok');
    assert.ok(healthJson.timestamp);
    assert.ok(typeof healthJson.uptime === 'number');

    const workspaceRes = await server.inject({
      method: 'GET',
      url: '/api/workspace',
    });

    assert.strictEqual(workspaceRes.statusCode, 200);
    const workspaceJson = workspaceRes.json();
    assert.strictEqual(workspaceJson.workspaceRoot, workspaceRoot);
    assert.strictEqual(workspaceJson.status, 'ready');

    await server.close();
  });
});
