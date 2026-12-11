import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { SSEHub } from '../streaming/sse-hub.js';
import type { PlanningWatcher } from '../watcher/planning-watcher.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface ApiRoutesOptions {
  workspaceRoot?: string;
  sseHub: SSEHub;
  planningWatcher?: PlanningWatcher | null;
  workspaceManager?: WorkspaceManager;
}

export const apiRoutes: FastifyPluginAsync<ApiRoutesOptions> = async (
  fastify: FastifyInstance,
  options: ApiRoutesOptions
) => {
  const { sseHub, workspaceManager } = options;

  const getActiveRoot = () => workspaceManager ? workspaceManager.getWorkspaceRoot() : (options.workspaceRoot || process.cwd());
  const getActiveWatcher = () => workspaceManager ? workspaceManager.getPlanningWatcher() : options.planningWatcher;

  // Health endpoint
  fastify.get('/api/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  });

  // Workspace status endpoint
  fastify.get('/api/workspace', async () => {
    return {
      workspaceRoot: getActiveRoot(),
      status: 'ready',
    };
  });

  // Manual refresh trigger endpoint for container volume synchronization
  fastify.post('/api/refresh', async () => {
    const watcher = getActiveWatcher();
    if (watcher) {
      await watcher.triggerRefresh();
    }
    return {
      status: 'ok',
      message: 'Workspace refresh triggered successfully',
      timestamp: new Date().toISOString(),
    };
  });

  // SSE streaming endpoint
  fastify.get('/api/events', async (req, reply) => {
    // Prevent Fastify from automatically ending the response
    reply.hijack();
    sseHub.addClient(req, reply);
  });
};
