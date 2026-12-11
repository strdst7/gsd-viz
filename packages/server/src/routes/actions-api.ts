import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ActionService } from '../services/action-service.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface ActionsApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

export const actionsApiRoutes: FastifyPluginAsync<ActionsApiOptions> = async (
  fastify: FastifyInstance,
  options: ActionsApiOptions
) => {
  const { workspaceManager } = options;
  const getActiveRoot = () =>
    workspaceManager ? workspaceManager.getWorkspaceRoot() : (options.workspaceRoot || process.cwd());

  const actionService = new ActionService(getActiveRoot());

  // GET /api/actions/recommendations
  fastify.get('/api/actions/recommendations', async (req, reply) => {
    try {
      actionService.setWorkspaceRoot(getActiveRoot());
      const force = (req.query as any)?.force === 'true';
      const result = await actionService.getRecommendations(force);
      return reply.code(200).send(result);
    } catch (err: any) {
      fastify.log.error({ err }, 'Error calculating action recommendations');
      return reply.code(500).send({
        error: 'Failed to retrieve action recommendations',
        message: err.message,
      });
    }
  });
};
