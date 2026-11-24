import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ProvenanceService } from '../src/services/provenance-service.js';
import { createServer } from '../src/server.js';

describe('ProvenanceService & Git Flight Feed API', () => {
  it('parses git commits and identifies harness signatures', async () => {
    const service = new ProvenanceService(process.cwd());
    const feed = await service.getFeed();

    assert.ok(feed.totalCommits > 0);
    assert.ok(Array.isArray(feed.events));
    assert.ok(feed.harnessStats);
    assert.ok(typeof feed.harnessStats.antigravity === 'number');

    const first = feed.events[0];
    assert.ok(first.hash);
    assert.ok(first.shortHash);
    assert.ok(first.subject);
    assert.ok(first.harness);
  });

  it('serves GET /api/provenance/feed via Fastify', async () => {
    const { server } = await createServer({
      workspaceRoot: process.cwd(),
      enableWatcher: false,
    });

    try {
      const res = await server.inject({
        method: 'GET',
        url: '/api/provenance/feed',
      });
      assert.equal(res.statusCode, 200);
      const payload = JSON.parse(res.payload);
      assert.ok(Array.isArray(payload.events));
      assert.ok(payload.harnessStats);
    } finally {
      await server.close();
    }
  });
});
