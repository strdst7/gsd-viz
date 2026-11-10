import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import fs from 'node:fs/promises';
import { z } from 'zod';
import {
  CreateCommentInputSchema,
  CreateAnnotationInputSchema,
  CustomCoordinateSchema,
  CoordinateViewTypeSchema,
  type Annotation,
} from '@gsd-viz/shared';
import type { CollabDatabase } from '../collab/db.js';
import { resolveAnchor, type ResolvedAnchor } from '../collab/anchor-engine.js';
import type { SSEHub } from '../streaming/sse-hub.js';
import { assertSafeWorkspacePath, PathTraversalError } from '../security/sandbox.js';
import { readFileWithRetry } from '../parser/retry.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface CollabApiOptions {
  workspaceRoot?: string;
  collabDb?: CollabDatabase;
  sseHub: SSEHub;
  workspaceManager?: WorkspaceManager;
}

export interface AnnotationWithResolvedAnchor extends Annotation {
  resolvedAnchor: ResolvedAnchor;
}

const GetCommentsQuerySchema = z.object({
  entityType: z.string().min(1),
  entityId: z.string().min(1),
});

const GetAnnotationsQuerySchema = z.object({
  filePath: z.string().min(1),
});

export const collabApiRoutes: FastifyPluginAsync<CollabApiOptions> = async (
  fastify: FastifyInstance,
  options: CollabApiOptions
) => {
  const { workspaceRoot, collabDb, sseHub, workspaceManager } = options;

  const getActiveRoot = () => workspaceManager ? workspaceManager.getWorkspaceRoot() : (workspaceRoot || process.cwd());
  const getActiveDb = () => {
    if (workspaceManager) return workspaceManager.getCollabDb();
    if (collabDb) return collabDb;
    throw new Error('CollabDatabase not available');
  };

  // ==========================================
  // Comments Endpoints
  // ==========================================

  // GET /api/comments?entityType=...&entityId=...
  fastify.get('/api/comments', async (req, reply) => {
    const parseResult = GetCommentsQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Invalid query parameters',
        issues: parseResult.error.issues,
      });
    }

    const { entityType, entityId } = parseResult.data;
    const db = getActiveDb();
    const comments = db.getComments(entityType, entityId);
    return comments;
  });

  // POST /api/comments
  fastify.post('/api/comments', async (req, reply) => {
    const parseResult = CreateCommentInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Validation failed',
        issues: parseResult.error.issues,
      });
    }

    const db = getActiveDb();
    const created = db.addComment(parseResult.data);

    // Broadcast SSE event
    sseHub.broadcast('comment:added', created);

    // If mentions were extracted, broadcast mention events for them
    const mentions = db.getMentionsForUser(parseResult.data.author);
    // Broadcast mention notifications if applicable
    for (const mention of mentions) {
      if (mention.comment_id === created.id) {
        sseHub.broadcast('mention:created', mention);
      }
    }

    return reply.status(201).send(created);
  });

  // DELETE /api/comments/:id
  fastify.delete('/api/comments/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!id || typeof id !== 'string') {
      return reply.status(400).send({ error: 'Missing comment ID' });
    }

    const db = getActiveDb();
    const existing = db.getCommentById(id);
    const deleted = db.deleteComment(id);
    if (!deleted) {
      return reply.status(404).send({ error: 'Comment not found' });
    }

    // Broadcast SSE event
    sseHub.broadcast('comment:deleted', {
      id,
      entityType: existing?.entity_type,
      entityId: existing?.entity_id,
    });

    return { success: true, deletedId: id };
  });

  // ==========================================
  // Annotations Endpoints
  // ==========================================

  // GET /api/annotations?filePath=...
  fastify.get('/api/annotations', async (req, reply) => {
    const parseResult = GetAnnotationsQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Invalid query parameters. filePath is required.',
        issues: parseResult.error.issues,
      });
    }

    const { filePath } = parseResult.data;
    const currentRoot = getActiveRoot();

    // Validate safe path sandbox (STRIDE T-07-05)
    let safePath: string;
    try {
      safePath = assertSafeWorkspacePath(filePath, currentRoot);
    } catch (err: any) {
      if (err instanceof PathTraversalError || err?.code === 'ERR_PATH_TRAVERSAL') {
        return reply.status(403).send({
          error: 'Access denied: Path outside workspace sandbox',
          message: err.message,
        });
      }
      return reply.status(403).send({
        error: 'Access denied',
        message: err?.message || String(err),
      });
    }

    // Read current file content to resolve AST anchor cascade
    let fileContent = '';
    try {
      const stats = await fs.stat(safePath);
      if (stats.isFile()) {
        fileContent = await readFileWithRetry(safePath);
      }
    } catch {
      // If file does not exist on disk, fileContent remains empty string -> will result in orphan anchor
    }

    const db = getActiveDb();
    const annotations = db.getAnnotations(filePath);

    // Resolve anchors dynamically
    const enriched: AnnotationWithResolvedAnchor[] = annotations.map((ann) => {
      const resolved = resolveAnchor(ann, fileContent);
      return {
        ...ann,
        resolvedAnchor: resolved,
      };
    });

    return enriched;
  });

  // POST /api/annotations
  fastify.post('/api/annotations', async (req, reply) => {
    const parseResult = CreateAnnotationInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Validation failed',
        issues: parseResult.error.issues,
      });
    }

    const { file_path } = parseResult.data;
    const currentRoot = getActiveRoot();

    // Validate safe path sandbox
    try {
      assertSafeWorkspacePath(file_path, currentRoot);
    } catch (err: any) {
      return reply.status(403).send({
        error: 'Access denied: Path outside workspace sandbox',
        message: err.message,
      });
    }

    const db = getActiveDb();
    const created = db.addAnnotation(parseResult.data);

    // Broadcast SSE event
    sseHub.broadcast('annotation:created', created);

    return reply.status(201).send(created);
  });

  // DELETE /api/annotations/:id
  fastify.delete('/api/annotations/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!id || typeof id !== 'string') {
      return reply.status(400).send({ error: 'Missing annotation ID' });
    }

    const db = getActiveDb();
    const deleted = db.deleteAnnotation(id);
    if (!deleted) {
      return reply.status(404).send({ error: 'Annotation not found' });
    }

    // Broadcast SSE event
    const filePath = (req.query as { filePath?: string })?.filePath;
    sseHub.broadcast('annotation:deleted', { id, filePath });

    return { success: true, deletedId: id };
  });

  // ==========================================
  // Mentions Endpoints
  // ==========================================

  // GET /api/mentions/:username
  fastify.get('/api/mentions/:username', async (req, reply) => {
    const { username } = req.params as { username: string };
    const unreadOnly = (req.query as { unacknowledgedOnly?: string })?.unacknowledgedOnly === 'true';

    if (!username) {
      return reply.status(400).send({ error: 'Missing username parameter' });
    }

    const db = getActiveDb();
    const mentions = db.getMentionsForUser(username, unreadOnly);
    return mentions;
  });

  // PATCH /api/mentions/:id/ack & POST /api/mentions/:id/ack
  const handleAckMention = async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    if (!id) {
      return reply.status(400).send({ error: 'Missing mention ID' });
    }

    const db = getActiveDb();
    const updated = db.acknowledgeMention(id);
    if (!updated) {
      return reply.status(404).send({ error: 'Mention not found' });
    }

    return { success: true, mentionId: id, acknowledged: true };
  };

  fastify.patch('/api/mentions/:id/ack', handleAckMention);
  fastify.post('/api/mentions/:id/ack', handleAckMention);

  // ==========================================
  // Custom Coordinates Endpoints
  // ==========================================

  // GET /api/coordinates/:viewType
  fastify.get('/api/coordinates/:viewType', async (req, reply) => {
    const { viewType } = req.params as { viewType: string };
    const viewParse = CoordinateViewTypeSchema.safeParse(viewType);
    if (!viewParse.success) {
      return reply.status(400).send({
        error: 'Invalid viewType. Must be 2d_dag, kanban, or 3d_space',
      });
    }

    const db = getActiveDb();
    const coords = db.getCoordinates(viewParse.data);
    return coords;
  });

  // GET /api/coordinates (all view types if queried with ?viewType=...)
  fastify.get('/api/coordinates', async (req, reply) => {
    const queryView = (req.query as { viewType?: string })?.viewType || '2d_dag';
    const viewParse = CoordinateViewTypeSchema.safeParse(queryView);
    if (!viewParse.success) {
      return reply.status(400).send({
        error: 'Invalid viewType. Must be 2d_dag, kanban, or 3d_space',
      });
    }

    const db = getActiveDb();
    const coords = db.getCoordinates(viewParse.data);
    return coords;
  });

  // POST /api/coordinates & PUT /api/coordinates
  const handleSaveCoordinates = async (req: any, reply: any) => {
    const parseResult = CustomCoordinateSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Validation failed',
        issues: parseResult.error.issues,
      });
    }

    const db = getActiveDb();
    db.saveCoordinates(parseResult.data);
    return reply.status(200).send(parseResult.data);
  };

  fastify.post('/api/coordinates', handleSaveCoordinates);
  fastify.put('/api/coordinates', handleSaveCoordinates);
};
