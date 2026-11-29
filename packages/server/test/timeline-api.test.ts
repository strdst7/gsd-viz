import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';

describe('Timeline API Routes (TIME-02, TIME-03, TIME-06, D-01, D-02, D-03)', () => {
  let server: FastifyInstance;
  const workspaceRoot = process.cwd();

  before(async () => {
    const app = await createServer({
      workspaceRoot,
      enableWatcher: false,
    });
    server = app.server;
  });

  after(async () => {
    if (server) {
      await server.close();
    }
  });

  describe('GET /api/timeline/commits', () => {
    it('returns 200 with commits array, totalCommits, and 3-state domain classification', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/commits',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);

      assert.ok(Array.isArray(body.commits), 'commits should be an array');
      assert.ok(body.commits.length > 0, 'should have at least one commit');
      assert.equal(typeof body.hasWorkingTreeDiff, 'boolean');
      assert.equal(typeof body.workingTreeChangesCount, 'number');
      assert.equal(typeof body.totalCommits, 'number');
      assert.ok(body.timestamp);

      const first = body.commits[0];
      assert.ok(first.hash);
      assert.ok(first.shortHash);
      assert.ok(first.author);
      assert.ok(first.subject);
      assert.ok(['COMMITTED_HISTORICAL', 'COMMITTED_HEAD', 'DIRTY_WORKING_TREE'].includes(first.stateType));
    });

    it('supports project alias route /api/v1/projects/:id/timeline/commits', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/v1/projects/current/timeline/commits',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.ok(Array.isArray(body.commits));
    });

    it('rejects malformed project ID with 400', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/v1/projects/invalid$id/timeline/commits',
      });

      assert.equal(res.statusCode, 400);
      const body = JSON.parse(res.body);
      assert.equal(body.error, 'Invalid project ID format');
    });
  });

  describe('GET /api/timeline/snapshot/:hash', () => {
    it('returns 200 with valid snapshot and cached metadata for HEAD', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/snapshot/HEAD',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);

      assert.ok(body.commit);
      assert.ok(body.snapshot);
      assert.equal(typeof body.cached, 'boolean');
      assert.ok(Array.isArray(body.snapshot.phases));
      assert.ok(Array.isArray(body.snapshot.requirements));
      assert.ok(body.snapshot.state);
    });

    it('returns 200 for working-tree snapshot', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/snapshot/working-tree',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.ok(body.snapshot);
      assert.equal(body.commit.hash, 'working-tree');
    });

    it('supports project alias route /api/v1/projects/:id/timeline/snapshot/:hash', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/v1/projects/current/timeline/snapshot/HEAD',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.ok(body.snapshot);
    });

    it('rejects invalid hash parameter with HTTP 400 to prevent tampering (T-44-03)', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/snapshot/HEAD;echo%20pwn',
      });

      assert.equal(res.statusCode, 400);
      const body = JSON.parse(res.body);
      assert.equal(body.error, 'Invalid commit hash format');
    });
  });

  describe('GET /api/timeline/diff', () => {
    it('returns 200 with structural delta metrics comparing HEAD~1 to HEAD', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/diff?from=HEAD~1&to=HEAD',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);

      assert.equal(body.fromCommit, 'HEAD~1');
      assert.equal(body.toCommit, 'HEAD');
      assert.ok(body.fromStateType);
      assert.ok(body.toStateType);
      assert.ok(Array.isArray(body.phases));
      assert.ok(Array.isArray(body.requirements));
      assert.ok(body.summary);
      assert.equal(typeof body.summary.changedPlanCount, 'number');
      assert.equal(typeof body.summary.addedTaskCount, 'number');
      assert.equal(typeof body.summary.completedTaskCount, 'number');
      assert.equal(typeof body.summary.requirementTransitionsCount, 'number');
      assert.equal(typeof body.summary.phasesAdded, 'number');
      assert.equal(typeof body.summary.phasesModified, 'number');
      assert.equal(typeof body.summary.phasesRemoved, 'number');
    });

    it('defaults to=working-tree when omitted in diff query', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/diff?from=HEAD',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.equal(body.fromCommit, 'HEAD');
      assert.equal(body.toCommit, 'working-tree');
    });

    it('supports project alias route /api/v1/projects/:id/timeline/diff', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/v1/projects/current/timeline/diff?from=HEAD~1&to=HEAD',
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.ok(body.summary);
    });

    it('rejects missing "from" query parameter with HTTP 400', async () => {
      const res = await server.inject({
        method: 'GET',
        url: '/api/timeline/diff',
      });

      assert.equal(res.statusCode, 400);
      const body = JSON.parse(res.body);
      assert.equal(body.error, 'Missing required query parameter: from');
    });

    it('rejects malformed "from" or "to" hash parameter with HTTP 400 (T-44-03)', async () => {
      const res1 = await server.inject({
        method: 'GET',
        url: '/api/timeline/diff?from=HEAD&to=HEAD%26%26echo%20pwn',
      });

      assert.equal(res1.statusCode, 400);
      const body1 = JSON.parse(res1.body);
      assert.equal(body1.error, 'Invalid "to" commit hash format');

      const res2 = await server.inject({
        method: 'GET',
        url: '/api/timeline/diff?from=HEAD|cat&to=HEAD',
      });

      assert.equal(res2.statusCode, 400);
      const body2 = JSON.parse(res2.body);
      assert.equal(body2.error, 'Invalid "from" commit hash format');
    });
  });
});
