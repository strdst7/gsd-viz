import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WorkbenchService } from '../src/services/workbench-service.js';
import { createServer } from '../src/server.js';

describe('WorkbenchService & Phase Operations API', () => {
  it('validates required phase name', async () => {
    const service = new WorkbenchService(process.cwd());
    const res = await service.mutatePhase('add', '');
    assert.equal(res.success, false);
    assert.ok(res.message.includes('required'));
  });

  it('rejects insert without a valid position number', async () => {
    const service = new WorkbenchService(process.cwd());
    const res = await service.mutatePhase('insert', 'test phase', undefined);
    assert.equal(res.success, false);
    assert.ok(res.message.includes('position'));
  });

  it('registers POST /api/workbench/phase endpoint', async () => {
    const { server } = await createServer({
      workspaceRoot: process.cwd(),
      enableWatcher: false,
    });

    try {
      const res = await server.inject({
        method: 'POST',
        url: '/api/workbench/phase',
        payload: { action: 'add', name: '' },
      });
      assert.equal(res.statusCode, 400);
    } finally {
      await server.close();
    }
  });
});
