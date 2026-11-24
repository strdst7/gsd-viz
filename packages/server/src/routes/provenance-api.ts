import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ProvenanceService } from '../services/provenance-service.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface ProvenanceApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

export const provenanceApiRoutes: FastifyPluginAsync<ProvenanceApiOptions> = async (
  fastify: FastifyInstance,
  options: ProvenanceApiOptions
) => {
  const { workspaceManager } = options;
  const getActiveRoot = () =>
    workspaceManager ? workspaceManager.getWorkspaceRoot() : (options.workspaceRoot || process.cwd());

  const provenanceService = new ProvenanceService(getActiveRoot());

  // GET /api/provenance/feed
  fastify.get('/api/provenance/feed', async (req, reply) => {
    try {
      provenanceService.setWorkspaceRoot(getActiveRoot());
      const force = (req.query as any)?.force === 'true';
      const result = await provenanceService.getFeed(force);
      return reply.code(200).send(result);
    } catch (err: any) {
      fastify.log.error({ err }, 'Error retrieving provenance feed');
      return reply.code(500).send({
        error: 'Failed to retrieve provenance feed',
        message: err.message,
      });
    }
  });
};
