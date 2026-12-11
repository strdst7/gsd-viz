import type { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import {
  TimelineCommitsResponseSchema,
  TimelineSnapshotResponseSchema,
  TimelineDiffResultSchema,
} from '@gsd-viz/shared';
import { GitTimelineService } from '../services/git-timeline-service.js';
import { PlanningDiffEngine } from '../services/planning-diff-engine.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface TimelineApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

const VALID_HASH_REGEX = /^[a-zA-Z0-9_.~^-]+$/;
const VALID_PROJECT_ID_REGEX = /^[a-zA-Z0-9_.-]+$/;

function getRequestAbortSignal(req: FastifyRequest): AbortSignal {
  if ((req.raw as any)?.signal instanceof AbortSignal) {
    return (req.raw as any).signal;
  }
  const controller = new AbortController();
  const abortHandler = () => {
    controller.abort();
  };
  req.raw.once('aborted', abortHandler);
  req.raw.once('close', () => {
    if (!req.raw.complete) {
      controller.abort();
    }
  });
  return controller.signal;
}

export const timelineApiRoutes: FastifyPluginAsync<TimelineApiOptions> = async (
  fastify: FastifyInstance,
  options: TimelineApiOptions
) => {
  const { workspaceRoot, workspaceManager } = options;

  const getActiveRoot = () =>
    workspaceManager ? workspaceManager.getWorkspaceRoot() : (workspaceRoot || process.cwd());

  const serviceCache = new Map<string, GitTimelineService>();
  const diffEngine = new PlanningDiffEngine();

  const getTimelineService = () => {
    const root = getActiveRoot();
    let service = serviceCache.get(root);
    if (!service) {
      service = new GitTimelineService(root);
      serviceCache.set(root, service);
    }
    return service;
  };

  // Route 1: Commits
  const handleGetCommits = async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = (req.params as { id?: string }) || {};
    if (id && !VALID_PROJECT_ID_REGEX.test(id)) {
      return reply.status(400).send({
        error: 'Invalid project ID format',
      });
    }

    const signal = getRequestAbortSignal(req);
    try {
      const service = getTimelineService();
      const response = await service.getCommitsResponse({ signal });
      const validated = TimelineCommitsResponseSchema.parse(response);
      return validated;
    } catch (err: any) {
      if (err.name === 'AbortError' || signal.aborted) {
        return reply.status(499).send({ error: 'Request aborted' });
      }
      return reply.status(500).send({
        error: 'Failed to retrieve timeline commits',
        message: err.message || String(err),
      });
    }
  };

  fastify.get('/api/timeline/commits', handleGetCommits);
  fastify.get('/api/v1/projects/:id/timeline/commits', handleGetCommits);

  // Route 2: Snapshot
  const handleGetSnapshot = async (req: FastifyRequest, reply: FastifyReply) => {
    const { hash, id } = (req.params as { hash?: string; id?: string }) || {};

    if (id && !VALID_PROJECT_ID_REGEX.test(id)) {
      return reply.status(400).send({
        error: 'Invalid project ID format',
      });
    }

    if (!hash || typeof hash !== 'string' || !VALID_HASH_REGEX.test(hash)) {
      return reply.status(400).send({
        error: 'Invalid commit hash format',
      });
    }

    const signal = getRequestAbortSignal(req);
    try {
      const service = getTimelineService();
      const response = await service.getSnapshotResponse(hash, { signal });
      const validated = TimelineSnapshotResponseSchema.parse(response);
      return validated;
    } catch (err: any) {
      if (err.name === 'AbortError' || signal.aborted) {
        return reply.status(499).send({ error: 'Request aborted' });
      }
      if (err.message && /not found|failed to resolve/i.test(err.message)) {
        return reply.status(404).send({
          error: 'Commit snapshot not found',
          message: err.message,
        });
      }
      return reply.status(500).send({
        error: 'Failed to retrieve commit snapshot',
        message: err.message || String(err),
      });
    }
  };

  fastify.get('/api/timeline/snapshot/:hash', handleGetSnapshot);
  fastify.get('/api/v1/projects/:id/timeline/snapshot/:hash', handleGetSnapshot);

  // Route 3: Diff
  const handleGetDiff = async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = (req.params as { id?: string }) || {};
    if (id && !VALID_PROJECT_ID_REGEX.test(id)) {
      return reply.status(400).send({
        error: 'Invalid project ID format',
      });
    }

    const query = (req.query as { from?: string; to?: string }) || {};
    const from = query.from;
    let to = query.to;

    if (!from || typeof from !== 'string' || from.trim() === '') {
      return reply.status(400).send({
        error: 'Missing required query parameter: from',
      });
    }

    if (!VALID_HASH_REGEX.test(from)) {
      return reply.status(400).send({
        error: 'Invalid "from" commit hash format',
      });
    }

    if (!to || typeof to !== 'string' || to.trim() === '') {
      to = 'working-tree';
    } else if (!VALID_HASH_REGEX.test(to)) {
      return reply.status(400).send({
        error: 'Invalid "to" commit hash format',
      });
    }

    const signal = getRequestAbortSignal(req);
    try {
      const service = getTimelineService();
      const [fromSnapshot, toSnapshot] = await Promise.all([
        service.getSnapshot(from, { signal }),
        service.getSnapshot(to, { signal }),
      ]);

      const diff = diffEngine.computeDiff(fromSnapshot, toSnapshot, {
        fromCommit: from,
        toCommit: to,
      });
      const validated = TimelineDiffResultSchema.parse(diff);
      return validated;
    } catch (err: any) {
      if (err.name === 'AbortError' || signal.aborted) {
        return reply.status(499).send({ error: 'Request aborted' });
      }
      if (err.message && /not found|failed to resolve/i.test(err.message)) {
        return reply.status(404).send({
          error: 'Commit snapshot not found',
          message: err.message,
        });
      }
      return reply.status(500).send({
        error: 'Failed to compute timeline diff',
        message: err.message || String(err),
      });
    }
  };

  fastify.get('/api/timeline/diff', handleGetDiff);
  fastify.get('/api/v1/projects/:id/timeline/diff', handleGetDiff);
};
