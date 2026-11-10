import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import { createServer } from '../src/server.js';
import { CollabDatabase } from '../src/collab/db.js';
import type { StreamEvent } from '@gsd-viz/shared';

describe('Collaboration REST & SSE API routes (collab-routes.test.ts)', () => {
  let tmpDir: string;
  let collabDb: CollabDatabase;
  let serverInstance: any;
  let sseEvents: StreamEvent<any>[] = [];

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'collab-routes-test-'));
    collabDb = new CollabDatabase(':memory:');
    sseEvents = [];

    const { server, sseHub } = await createServer({
      workspaceRoot: tmpDir,
      collabDb,
      enableWatcher: false,
    });
    serverInstance = server;

    // Spy on sseHub.broadcast
    const origBroadcast = sseHub.broadcast.bind(sseHub);
    sseHub.broadcast = (type: any, data: any) => {
      const ev = origBroadcast(type, data);
      sseEvents.push(ev);
      return ev;
    };
  });

  afterEach(async () => {
    if (serverInstance) {
      await serverInstance.close();
    }
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  // ==========================================
  // Comments endpoints & SSE
  // ==========================================

  it('1. GET /api/comments returns threaded comments with validation', async () => {
    // Missing query params
    const errRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/comments',
    });
    assert.equal(errRes.statusCode, 400);

    // Seed a comment
    const seeded = collabDb.addComment({
      entity_type: 'plan',
      entity_id: '07-02',
      author: 'alice',
      content: 'Initial planning review comment',
    });

    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/comments?entityType=plan&entityId=07-02',
    });

    assert.equal(res.statusCode, 200);
    const comments = JSON.parse(res.body);
    assert.equal(comments.length, 1);
    assert.equal(comments[0].id, seeded.id);
    assert.equal(comments[0].content, 'Initial planning review comment');
  });

  it('2. POST /api/comments creates comment, extracts @mentions, and broadcasts SSE event', async () => {
    const payload = {
      entity_type: 'task',
      entity_id: 'task-1',
      author: 'bob',
      content: 'Please verify @alice and @carol on this task',
    };

    const res = await serverInstance.inject({
      method: 'POST',
      url: '/api/comments',
      payload,
    });

    assert.equal(res.statusCode, 201);
    const body = JSON.parse(res.body);
    assert.equal(body.author, 'bob');
    assert.equal(body.entity_id, 'task-1');
    assert.ok(body.id);

    // Verify SSE broadcast
    const commentAdded = sseEvents.find((e) => e.type === 'comment:added');
    assert.ok(commentAdded, 'Expected comment:added SSE broadcast');
    assert.equal(commentAdded.data.id, body.id);

    // Verify mentions stored in db
    const mentionsAlice = collabDb.getMentionsForUser('alice');
    assert.equal(mentionsAlice.length, 1);
    assert.equal(mentionsAlice[0].comment_id, body.id);
  });

  it('3. DELETE /api/comments/:id deletes comment and broadcasts SSE event', async () => {
    const seeded = collabDb.addComment({
      entity_type: 'plan',
      entity_id: '07-02',
      author: 'alice',
      content: 'To be deleted',
    });

    const res = await serverInstance.inject({
      method: 'DELETE',
      url: `/api/comments/${seeded.id}`,
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.success, true);
    assert.equal(body.deletedId, seeded.id);

    // Verify deletion in DB
    const fetched = collabDb.getCommentById(seeded.id);
    assert.equal(fetched, null);

    // Verify SSE broadcast
    const commentDeleted = sseEvents.find((e) => e.type === 'comment:deleted');
    assert.ok(commentDeleted, 'Expected comment:deleted SSE broadcast');
    assert.equal(commentDeleted.data.id, seeded.id);
  });

  // ==========================================
  // Annotations endpoints & SSE
  // ==========================================

  it('4. POST /api/annotations creates annotation and broadcasts SSE event', async () => {
    const payload = {
      file_path: 'plans/07-02.md',
      anchor_type: 'heading',
      anchor_target: 'decisions-locked',
      text: 'Clarify WAL mode configuration',
      author: 'carol',
    };

    const res = await serverInstance.inject({
      method: 'POST',
      url: '/api/annotations',
      payload,
    });

    assert.equal(res.statusCode, 201);
    const body = JSON.parse(res.body);
    assert.equal(body.anchor_target, 'decisions-locked');
    assert.ok(body.id);

    // Verify SSE broadcast
    const annCreated = sseEvents.find((e) => e.type === 'annotation:created');
    assert.ok(annCreated, 'Expected annotation:created SSE broadcast');
    assert.equal(annCreated.data.id, body.id);
  });

  it('5. GET /api/annotations dynamically resolves AST anchors against current markdown file on disk', async () => {
    // Write markdown file to workspace
    const markdownPath = path.join(tmpDir, 'sample-plan.md');
    await fs.writeFile(
      markdownPath,
      `# Sample Plan\n\n## Decisions Locked\n\nContent here.\n`,
      'utf-8'
    );

    // Seed annotation targeting heading
    collabDb.addAnnotation({
      file_path: 'sample-plan.md',
      anchor_type: 'heading',
      anchor_target: 'decisions-locked',
      text: 'Heading note',
      author: 'dan',
    });

    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/annotations?filePath=sample-plan.md',
    });

    assert.equal(res.statusCode, 200);
    const annotations = JSON.parse(res.body);
    assert.equal(annotations.length, 1);
    assert.ok(annotations[0].resolvedAnchor);
    assert.equal(annotations[0].resolvedAnchor.status, 'resolved');
    assert.equal(annotations[0].resolvedAnchor.tier, 2);
    assert.equal(annotations[0].resolvedAnchor.lineNumber, 3);
  });

  it('6. GET /api/annotations flags orphan status when file or content is missing', async () => {
    collabDb.addAnnotation({
      file_path: 'deleted-plan.md',
      anchor_type: 'node',
      anchor_target: 'task-99',
      text: 'Non-existent task',
      author: 'dan',
    });

    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/annotations?filePath=deleted-plan.md',
    });

    assert.equal(res.statusCode, 200);
    const annotations = JSON.parse(res.body);
    assert.equal(annotations.length, 1);
    assert.equal(annotations[0].resolvedAnchor.status, 'orphaned');
    assert.equal(annotations[0].resolvedAnchor.confidence, 0.0);
  });

  it('7. DELETE /api/annotations/:id deletes annotation and broadcasts SSE event', async () => {
    const seeded = collabDb.addAnnotation({
      file_path: 'test.md',
      anchor_type: 'node',
      anchor_target: 'task-1',
      text: 'To be removed',
      author: 'eve',
    });

    const res = await serverInstance.inject({
      method: 'DELETE',
      url: `/api/annotations/${seeded.id}`,
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.success, true);
    assert.equal(body.deletedId, seeded.id);

    // Verify SSE broadcast
    const annDeleted = sseEvents.find((e) => e.type === 'annotation:deleted');
    assert.ok(annDeleted, 'Expected annotation:deleted SSE broadcast');
    assert.equal(annDeleted.data.id, seeded.id);
  });

  // ==========================================
  // Mentions endpoints
  // ==========================================

  it('8. GET /api/mentions/:username and POST /api/mentions/:id/ack work as expected', async () => {
    const comment = collabDb.addComment({
      entity_type: 'plan',
      entity_id: '07-02',
      author: 'alice',
      content: 'Hey @frank please look at this',
    });

    // Fetch mentions
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/mentions/frank',
    });
    assert.equal(res.statusCode, 200);
    const mentions = JSON.parse(res.body);
    assert.equal(mentions.length, 1);
    assert.equal(mentions[0].acknowledged, false);

    // Acknowledge mention
    const ackRes = await serverInstance.inject({
      method: 'POST',
      url: `/api/mentions/${mentions[0].id}/ack`,
    });
    assert.equal(ackRes.statusCode, 200);
    const ackBody = JSON.parse(ackRes.body);
    assert.equal(ackBody.acknowledged, true);

    // Verify unacknowledged filter
    const unreadRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/mentions/frank?unacknowledgedOnly=true',
    });
    const unread = JSON.parse(unreadRes.body);
    assert.equal(unread.length, 0);
  });

  // ==========================================
  // Coordinates endpoints
  // ==========================================

  it('9. GET and POST/PUT /api/coordinates saves and returns node coordinates', async () => {
    const savePayload = {
      node_id: 'plan-07-02',
      view_type: '2d_dag',
      x: 350.5,
      y: 120.0,
      updated_at: new Date().toISOString(),
    };

    const postRes = await serverInstance.inject({
      method: 'POST',
      url: '/api/coordinates',
      payload: savePayload,
    });
    assert.equal(postRes.statusCode, 200);

    const getRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/coordinates/2d_dag',
    });
    assert.equal(getRes.statusCode, 200);
    const coords = JSON.parse(getRes.body);
    assert.equal(coords.length, 1);
    assert.equal(coords[0].node_id, 'plan-07-02');
    assert.equal(coords[0].x, 350.5);
    assert.equal(coords[0].y, 120.0);
  });

  // ==========================================
  // Security sandbox checks (T-07-05)
  // ==========================================

  it('10. Rejects path traversal attempts in annotations endpoints with HTTP 403', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/annotations?filePath=../../etc/shadow',
    });
    assert.equal(res.statusCode, 403);

    const postRes = await serverInstance.inject({
      method: 'POST',
      url: '/api/annotations',
      payload: {
        file_path: '../../outside.md',
        anchor_type: 'node',
        anchor_target: 'target',
        text: 'Malicious path',
        author: 'hacker',
      },
    });
    assert.equal(postRes.statusCode, 403);
  });
});
