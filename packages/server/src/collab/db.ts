import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  Comment,
  CreateCommentInput,
  Annotation,
  CreateAnnotationInput,
  Mention,
  MentionWithComment,
  CustomCoordinate,
} from '@gsd-viz/shared';
import { COLLAB_MIGRATION_V1 } from './schema.js';

export interface CollabDbStats {
  commentCount: number;
  annotationCount: number;
  mentionCount: number;
  coordinateCount: number;
  walSizeBytes: number;
}

export function extractMentions(content: string): string[] {
  const mentionRegex = /(?:^|\s)@([a-zA-Z0-9_-]+)/g;
  const mentions = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = mentionRegex.exec(content)) !== null) {
    if (match[1]) {
      mentions.add(match[1]);
    }
  }
  return Array.from(mentions);
}

export class CollabDatabase {
  private db: DatabaseSync;
  private readonly dbPath: string;

  constructor(dbPath?: string) {
    const resolvedPath = dbPath || process.env.COLLAB_DB_PATH || path.resolve(process.cwd(), '.gsd-viz', 'collaboration.sqlite');

    // Strict zero-mutation check: reject any dbPath resolving within .planning/ directory (COLLAB-03, T-07-02)
    if (resolvedPath !== ':memory:') {
      const normalized = path.normalize(path.resolve(resolvedPath));
      const parts = normalized.split(path.sep);
      if (parts.some((part) => part.toLowerCase() === '.planning')) {
        throw new Error(
          `Security / Isolation violation: Collaboration database path cannot be inside .planning/ directory: ${resolvedPath}`
        );
      }

      // Ensure directory exists
      const dir = path.dirname(normalized);
      fs.mkdirSync(dir, { recursive: true });
    }

    this.dbPath = resolvedPath;
    this.db = new DatabaseSync(resolvedPath);

    // Initialize WAL mode, foreign keys, and schema
    this.initSchema();
  }

  private initSchema(): void {
    // Execute pragmas and migration DDL
    this.db.exec(COLLAB_MIGRATION_V1);
  }

  public getPath(): string {
    return this.dbPath;
  }

  public getRawDb(): DatabaseSync {
    return this.db;
  }

  // ==========================================
  // Comments CRUD
  // ==========================================

  public addComment(input: CreateCommentInput): Comment {
    const id = input.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const parentId = input.parent_id ?? null;
    const avatar = input.avatar ?? null;

    const extracted = extractMentions(input.content);

    // Insert comment and parsed mentions in a transaction
    this.db.exec('BEGIN TRANSACTION;');
    try {
      const stmt = this.db.prepare(`
        INSERT INTO comments (id, entity_type, entity_id, author, avatar, content, created_at, updated_at, parent_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
      `);
      stmt.run(
        id,
        input.entity_type,
        input.entity_id,
        input.author,
        avatar,
        input.content,
        now,
        now,
        parentId
      );

      if (extracted.length > 0) {
        const mentionStmt = this.db.prepare(`
          INSERT INTO mentions (id, comment_id, username, acknowledged)
          VALUES (?, ?, ?, 0);
        `);
        for (const username of extracted) {
          mentionStmt.run(crypto.randomUUID(), id, username);
        }
      }

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    return {
      id,
      entity_type: input.entity_type,
      entity_id: input.entity_id,
      author: input.author,
      avatar: input.avatar,
      content: input.content,
      created_at: now,
      updated_at: now,
      parent_id: parentId,
    };
  }

  public getComments(entityType: string, entityId: string): Comment[] {
    const stmt = this.db.prepare(`
      SELECT id, entity_type, entity_id, author, avatar, content, created_at, updated_at, parent_id
      FROM comments
      WHERE entity_type = ? AND entity_id = ?
      ORDER BY created_at ASC;
    `);
    const rows = stmt.all(entityType, entityId) as Array<{
      id: string;
      entity_type: string;
      entity_id: string;
      author: string;
      avatar: string | null;
      content: string;
      created_at: string;
      updated_at: string;
      parent_id: string | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      entity_type: r.entity_type as Comment['entity_type'],
      entity_id: r.entity_id,
      author: r.author,
      avatar: r.avatar ?? undefined,
      content: r.content,
      created_at: r.created_at,
      updated_at: r.updated_at,
      parent_id: r.parent_id,
    }));
  }

  public getCommentById(id: string): Comment | null {
    const stmt = this.db.prepare(`
      SELECT id, entity_type, entity_id, author, avatar, content, created_at, updated_at, parent_id
      FROM comments
      WHERE id = ?;
    `);
    const row = stmt.get(id) as
      | {
          id: string;
          entity_type: string;
          entity_id: string;
          author: string;
          avatar: string | null;
          content: string;
          created_at: string;
          updated_at: string;
          parent_id: string | null;
        }
      | undefined;

    if (!row) return null;

    return {
      id: row.id,
      entity_type: row.entity_type as Comment['entity_type'],
      entity_id: row.entity_id,
      author: row.author,
      avatar: row.avatar ?? undefined,
      content: row.content,
      created_at: row.created_at,
      updated_at: row.updated_at,
      parent_id: row.parent_id,
    };
  }

  public deleteComment(id: string): boolean {
    const stmt = this.db.prepare(`DELETE FROM comments WHERE id = ?;`);
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }

  // ==========================================
  // Annotations CRUD
  // ==========================================

  public addAnnotation(input: CreateAnnotationInput): Annotation {
    const id = input.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const offset = input.anchor_offset !== undefined ? input.anchor_offset : null;

    const stmt = this.db.prepare(`
      INSERT INTO annotations (id, file_path, anchor_type, anchor_target, anchor_offset, text, author, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `);
    stmt.run(
      id,
      input.file_path,
      input.anchor_type,
      input.anchor_target,
      offset,
      input.text,
      input.author,
      now
    );

    return {
      id,
      file_path: input.file_path,
      anchor_type: input.anchor_type,
      anchor_target: input.anchor_target,
      anchor_offset: input.anchor_offset,
      text: input.text,
      author: input.author,
      created_at: now,
    };
  }

  public getAnnotations(filePath: string): Annotation[] {
    const stmt = this.db.prepare(`
      SELECT id, file_path, anchor_type, anchor_target, anchor_offset, text, author, created_at
      FROM annotations
      WHERE file_path = ?
      ORDER BY created_at ASC;
    `);
    const rows = stmt.all(filePath) as Array<{
      id: string;
      file_path: string;
      anchor_type: string;
      anchor_target: string;
      anchor_offset: number | null;
      text: string;
      author: string;
      created_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      file_path: r.file_path,
      anchor_type: r.anchor_type as Annotation['anchor_type'],
      anchor_target: r.anchor_target,
      anchor_offset: r.anchor_offset ?? undefined,
      text: r.text,
      author: r.author,
      created_at: r.created_at,
    }));
  }

  public deleteAnnotation(id: string): boolean {
    const stmt = this.db.prepare(`DELETE FROM annotations WHERE id = ?;`);
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }

  // ==========================================
  // Mentions CRUD
  // ==========================================

  public getMentionsForUser(username: string, unacknowledgedOnly = false): MentionWithComment[] {
    const sql = `
      SELECT m.id AS mention_id, m.comment_id, m.username, m.acknowledged,
             c.id AS c_id, c.entity_type, c.entity_id, c.author, c.avatar, c.content, c.created_at, c.updated_at, c.parent_id
      FROM mentions m
      JOIN comments c ON m.comment_id = c.id
      WHERE m.username = ? ${unacknowledgedOnly ? 'AND m.acknowledged = 0' : ''}
      ORDER BY c.created_at DESC;
    `;
    const stmt = this.db.prepare(sql);
    const rows = stmt.all(username) as Array<{
      mention_id: string;
      comment_id: string;
      username: string;
      acknowledged: number;
      c_id: string;
      entity_type: string;
      entity_id: string;
      author: string;
      avatar: string | null;
      content: string;
      created_at: string;
      updated_at: string;
      parent_id: string | null;
    }>;

    return rows.map((r) => ({
      id: r.mention_id,
      comment_id: r.comment_id,
      username: r.username,
      acknowledged: Boolean(r.acknowledged),
      comment: {
        id: r.c_id,
        entity_type: r.entity_type as Comment['entity_type'],
        entity_id: r.entity_id,
        author: r.author,
        avatar: r.avatar ?? undefined,
        content: r.content,
        created_at: r.created_at,
        updated_at: r.updated_at,
        parent_id: r.parent_id,
      },
    }));
  }

  public acknowledgeMention(mentionId: string): boolean {
    const stmt = this.db.prepare(`UPDATE mentions SET acknowledged = 1 WHERE id = ?;`);
    const result = stmt.run(mentionId);
    return Number(result.changes) > 0;
  }

  // ==========================================
  // Coordinates CRUD
  // ==========================================

  public saveCoordinates(coords: CustomCoordinate): void {
    const stmt = this.db.prepare(`
      INSERT INTO custom_coordinates (node_id, view_type, x, y, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(node_id, view_type) DO UPDATE SET
        x = excluded.x,
        y = excluded.y,
        updated_at = excluded.updated_at;
    `);
    stmt.run(coords.node_id, coords.view_type, coords.x, coords.y, coords.updated_at);
  }

  public getCoordinates(viewType: string): CustomCoordinate[] {
    const stmt = this.db.prepare(`
      SELECT node_id, view_type, x, y, updated_at
      FROM custom_coordinates
      WHERE view_type = ?;
    `);
    const rows = stmt.all(viewType) as Array<{
      node_id: string;
      view_type: string;
      x: number;
      y: number;
      updated_at: string;
    }>;

    return rows.map((r) => ({
      node_id: r.node_id,
      view_type: r.view_type as CustomCoordinate['view_type'],
      x: r.x,
      y: r.y,
      updated_at: r.updated_at,
    }));
  }

  // ==========================================
  // Lifecycle & Stats
  // ==========================================

  public getDbStats(): CollabDbStats {
    const commentCount = Number(
      (this.db.prepare('SELECT COUNT(*) as count FROM comments;').get() as { count: number }).count
    );
    const annotationCount = Number(
      (this.db.prepare('SELECT COUNT(*) as count FROM annotations;').get() as { count: number }).count
    );
    const mentionCount = Number(
      (this.db.prepare('SELECT COUNT(*) as count FROM mentions;').get() as { count: number }).count
    );
    const coordinateCount = Number(
      (this.db.prepare('SELECT COUNT(*) as count FROM custom_coordinates;').get() as { count: number }).count
    );

    let walSizeBytes = 0;
    if (this.dbPath !== ':memory:') {
      const walPath = `${this.dbPath}-wal`;
      if (fs.existsSync(walPath)) {
        walSizeBytes = fs.statSync(walPath).size;
      }
    }

    return {
      commentCount,
      annotationCount,
      mentionCount,
      coordinateCount,
      walSizeBytes,
    };
  }

  public close(): void {
    try {
      this.db.exec('PRAGMA optimize;');
    } catch {
      // Ignore if database is already closed or in-memory
    }
    this.db.close();
  }
}
