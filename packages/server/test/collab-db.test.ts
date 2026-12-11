import { describe, it } from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { CollabDatabase, initCollabDatabase, extractMentions } from '../src/collab/index.js';

describe('CollabDatabase and node:sqlite storage engine', () => {
  it('1. Initializes with in-memory (:memory:) and sets WAL/memory pragma', () => {
    const db = new CollabDatabase(':memory:');
    const raw = db.getRawDb();
    const result = raw.prepare('PRAGMA journal_mode;').get() as { journal_mode: string };
    // In-memory databases report "memory", file-based report "wal"
    assert.ok(result.journal_mode === 'memory' || result.journal_mode === 'wal');
    db.close();
  });

  it('2. Initializes file-based database in a sidecar directory with WAL mode', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'collab-db-test-'));
    const dbPath = path.join(tmpDir, '.gsd-viz', 'collaboration.sqlite');

    const db = new CollabDatabase(dbPath);
    const raw = db.getRawDb();
    const result = raw.prepare('PRAGMA journal_mode;').get() as { journal_mode: string };
    assert.strictEqual(result.journal_mode.toLowerCase(), 'wal');

    // Check tables exist
    const tables = raw
      .prepare("SELECT name FROM sqlite_master WHERE type='table';")
      .all() as Array<{ name: string }>;
    const tableNames = tables.map((t) => t.name);
    assert.ok(tableNames.includes('comments'));
    assert.ok(tableNames.includes('annotations'));
    assert.ok(tableNames.includes('mentions'));
    assert.ok(tableNames.includes('custom_coordinates'));

    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('3. Rejects database path inside .planning/ directory (Zero-Mutation Guarantee COLLAB-03)', () => {
    const fakeWorkspace = path.join(os.tmpdir(), 'project-alpha');
    const forbiddenPath = path.join(fakeWorkspace, '.planning', 'collaboration.sqlite');

    assert.throws(
      () => {
        new CollabDatabase(forbiddenPath);
      },
      (err: Error) => {
        return (
          err.message.includes('Security / Isolation violation') &&
          err.message.includes('.planning')
        );
      }
    );
  });

  it('4. Performs comments CRUD, threaded replies, and cascade deletes', () => {
    const db = new CollabDatabase(':memory:');

    // Add top-level comment
    const parent = db.addComment({
      entity_type: 'plan',
      entity_id: '07-01',
      author: 'alice',
      content: 'Starting implementation on sidecar storage',
    });

    assert.ok(parent.id);
    assert.strictEqual(parent.author, 'alice');
    assert.strictEqual(parent.parent_id, null);

    // Add threaded reply
    const reply = db.addComment({
      entity_type: 'plan',
      entity_id: '07-01',
      author: 'bob',
      content: 'Looks great! Make sure WAL is enabled.',
      parent_id: parent.id,
    });

    assert.strictEqual(reply.parent_id, parent.id);

    // Fetch comments
    const comments = db.getComments('plan', '07-01');
    assert.strictEqual(comments.length, 2);
    assert.strictEqual(comments[0].id, parent.id);
    assert.strictEqual(comments[1].id, reply.id);

    // Get single comment
    const fetched = db.getCommentById(parent.id);
    assert.strictEqual(fetched?.id, parent.id);

    // Delete parent comment -> cascade deletes reply
    const deleted = db.deleteComment(parent.id);
    assert.strictEqual(deleted, true);

    const remaining = db.getComments('plan', '07-01');
    assert.strictEqual(remaining.length, 0);

    db.close();
  });

  it('5. Extracts @mentions automatically and manages acknowledgment', () => {
    const db = new CollabDatabase(':memory:');

    // Mentions regex helper test
    const extracted = extractMentions('Hey @alice and @bob-dev, review this with @charlie_1!');
    assert.deepStrictEqual(extracted.sort(), ['alice', 'bob-dev', 'charlie_1'].sort());

    // Add comment with mentions
    const comment = db.addComment({
      entity_type: 'task',
      entity_id: 'task-1',
      author: 'dave',
      content: 'Attention @alice and @bob-dev please check the AST cascade.',
    });

    // Check alice mentions
    const aliceMentions = db.getMentionsForUser('alice');
    assert.strictEqual(aliceMentions.length, 1);
    assert.strictEqual(aliceMentions[0].username, 'alice');
    assert.strictEqual(aliceMentions[0].acknowledged, false);
    assert.strictEqual(aliceMentions[0].comment?.id, comment.id);

    // Check bob mentions
    const bobMentions = db.getMentionsForUser('bob-dev', true);
    assert.strictEqual(bobMentions.length, 1);

    // Acknowledge alice mention
    const acked = db.acknowledgeMention(aliceMentions[0].id);
    assert.strictEqual(acked, true);

    const unackedAlice = db.getMentionsForUser('alice', true);
    assert.strictEqual(unackedAlice.length, 0);

    const allAlice = db.getMentionsForUser('alice', false);
    assert.strictEqual(allAlice.length, 1);
    assert.strictEqual(allAlice[0].acknowledged, true);

    db.close();
  });

  it('6. Performs annotations CRUD', () => {
    const db = new CollabDatabase(':memory:');

    const annotation = db.addAnnotation({
      file_path: '.planning/phases/07-sidecar/07-01-PLAN.md',
      anchor_type: 'heading',
      anchor_target: 'task-1-tracer',
      anchor_offset: 12,
      text: 'Ensure SQLite busy timeout is configured',
      author: 'reviewer',
    });

    assert.ok(annotation.id);
    assert.strictEqual(annotation.anchor_type, 'heading');

    const list = db.getAnnotations('.planning/phases/07-sidecar/07-01-PLAN.md');
    assert.strictEqual(list.length, 1);
    assert.strictEqual(list[0].text, 'Ensure SQLite busy timeout is configured');

    const deleted = db.deleteAnnotation(annotation.id);
    assert.strictEqual(deleted, true);

    const afterDelete = db.getAnnotations('.planning/phases/07-sidecar/07-01-PLAN.md');
    assert.strictEqual(afterDelete.length, 0);

    db.close();
  });

  it('7. Saves and retrieves custom coordinates with upsert behavior', () => {
    const db = new CollabDatabase(':memory:');

    db.saveCoordinates({
      node_id: 'plan-07-01',
      view_type: '2d_dag',
      x: 150.5,
      y: 320.0,
      updated_at: new Date().toISOString(),
    });

    const coords = db.getCoordinates('2d_dag');
    assert.strictEqual(coords.length, 1);
    assert.strictEqual(coords[0].node_id, 'plan-07-01');
    assert.strictEqual(coords[0].x, 150.5);

    // Upsert update
    db.saveCoordinates({
      node_id: 'plan-07-01',
      view_type: '2d_dag',
      x: 200.0,
      y: 450.0,
      updated_at: new Date().toISOString(),
    });

    const updated = db.getCoordinates('2d_dag');
    assert.strictEqual(updated.length, 1);
    assert.strictEqual(updated[0].x, 200.0);
    assert.strictEqual(updated[0].y, 450.0);

    db.close();
  });

  it('8. Reports database statistics and handles clean lifecycle closing', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'collab-stats-test-'));
    const db = initCollabDatabase(tmpDir);

    db.addComment({
      entity_type: 'doc',
      entity_id: 'ROADMAP.md',
      author: 'alice',
      content: 'Hello @team world',
    });

    db.addAnnotation({
      file_path: 'ROADMAP.md',
      anchor_type: 'line',
      anchor_target: 'line-42',
      text: 'Check this line',
      author: 'bob',
    });

    db.saveCoordinates({
      node_id: 'node-x',
      view_type: '3d_space',
      x: 10,
      y: 20,
      updated_at: new Date().toISOString(),
    });

    const stats = db.getDbStats();
    assert.strictEqual(stats.commentCount, 1);
    assert.strictEqual(stats.annotationCount, 1);
    assert.strictEqual(stats.mentionCount, 1);
    assert.strictEqual(stats.coordinateCount, 1);

    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
