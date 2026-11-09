import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { SSEHub } from '../streaming/sse-hub.js';

export interface ApiRoutesOptions {
  workspaceRoot: string;
  sseHub: SSEHub;
}

export const apiRoutes: FastifyPluginAsync<ApiRoutesOptions> = async (
  fastify: FastifyInstance,
  options: ApiRoutesOptions
) => {
  const { workspaceRoot, sseHub } = options;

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
      workspaceRoot,
      status: 'ready',
    };
  });

  // SSE streaming endpoint
  fastify.get('/api/events', async (req, reply) => {
    // Prevent Fastify from automatically ending the response
    reply.hijack();
    sseHub.addClient(req, reply);
  });
};
