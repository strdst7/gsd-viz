import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import { createServer } from '../src/server.js';

describe('Content API route: /api/content and /api/file', () => {
  it('serves file content for valid path within workspace sandbox', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gsd-content-test-'));
    const testFile = path.join(tmpDir, 'test.md');
    await fs.writeFile(testFile, '# Test Markdown\n\nHello world', 'utf-8');

    const { server } = await createServer({ workspaceRoot: tmpDir });

    const response = await server.inject({
      method: 'GET',
      url: '/api/content?path=test.md',
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.path, 'test.md');
    assert.equal(body.content, '# Test Markdown\n\nHello world');
    assert.equal(typeof body.size, 'number');
    assert.ok(body.size > 0);
    assert.ok(body.modifiedTime);

    // Also verify alias /api/file
    const fileResponse = await server.inject({
      method: 'GET',
      url: '/api/file?path=test.md',
    });
    assert.equal(fileResponse.statusCode, 200);

    await server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('rejects relative path traversal with HTTP 403 Forbidden', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gsd-content-test-'));
    const { server } = await createServer({ workspaceRoot: tmpDir });

    const response = await server.inject({
      method: 'GET',
      url: '/api/content?path=../../etc/passwd',
    });

    assert.equal(response.statusCode, 403);
    const body = JSON.parse(response.body);
    assert.ok(body.error.includes('Access denied') || body.error.includes('Path outside workspace'));

    await server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns HTTP 404 for non-existent file within sandbox', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gsd-content-test-'));
    const { server } = await createServer({ workspaceRoot: tmpDir });

    const response = await server.inject({
      method: 'GET',
      url: '/api/content?path=non-existent-doc.md',
    });

    assert.equal(response.statusCode, 404);
    const body = JSON.parse(response.body);
    assert.ok(body.error.includes('not found') || body.error.includes('File not found'));

    await server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns HTTP 400 when path parameter is missing', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gsd-content-test-'));
    const { server } = await createServer({ workspaceRoot: tmpDir });

    const response = await server.inject({
      method: 'GET',
      url: '/api/content',
    });

    assert.equal(response.statusCode, 400);

    await server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });
});
