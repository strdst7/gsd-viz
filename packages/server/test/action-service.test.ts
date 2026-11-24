import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { ActionService } from '../src/services/action-service.js';
import { createServer } from '../src/server.js';

describe('ActionService & Recommendations API', () => {
  it('recommends plan-phase when active phase has no plans', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-action-test-'));
    try {
      const planningDir = path.join(tmpDir, '.planning');
      fs.mkdirSync(planningDir);
      fs.writeFileSync(path.join(planningDir, 'STATE.md'), '---\nPhase: 25\nstatus: planned\n---');
      const phasesDir = path.join(planningDir, 'phases');
      fs.mkdirSync(phasesDir);
      fs.mkdirSync(path.join(phasesDir, '25-new-phase'));

      const service = new ActionService(tmpDir);
      const res = await service.getRecommendations();

      assert.equal(res.currentPhase, '25');
      assert.ok(res.recommended.some((r) => r.command === '/gsd-plan-phase 25'));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serves GET /api/actions/recommendations via fastify server', async () => {
    const { server } = await createServer({
      workspaceRoot: process.cwd(),
      enableWatcher: false,
    });

    try {
      const res = await server.inject({
        method: 'GET',
        url: '/api/actions/recommendations',
      });
      assert.equal(res.statusCode, 200);
      const payload = JSON.parse(res.payload);
      assert.ok(Array.isArray(payload.recommended));
      assert.ok(Array.isArray(payload.available));
      assert.ok(payload.recommended.length > 0);
    } finally {
      await server.close();
    }
  });
});
