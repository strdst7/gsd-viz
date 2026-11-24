import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { WorkbenchService } from '../services/workbench-service.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface WorkbenchApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

export const workbenchApiRoutes: FastifyPluginAsync<WorkbenchApiOptions> = async (
  fastify: FastifyInstance,
  options: WorkbenchApiOptions
) => {
  const { workspaceManager } = options;
  const getActiveRoot = () =>
    workspaceManager ? workspaceManager.getWorkspaceRoot() : (options.workspaceRoot || process.cwd());

  const workbenchService = new WorkbenchService(getActiveRoot());

  // POST /api/workbench/phase
  fastify.post('/api/workbench/phase', async (req, reply) => {
    try {
      workbenchService.setWorkspaceRoot(getActiveRoot());
      const body = req.body as { action: 'add' | 'insert'; name: string; position?: number };

      if (!body || !body.action || !body.name) {
        return reply.code(400).send({ error: 'Missing action or name in request body' });
      }

      const result = await workbenchService.mutatePhase(body.action, body.name, body.position);

      if (!result.success) {
        return reply.code(400).send(result);
      }

      // Trigger watcher refresh if workspaceManager exists
      if (workspaceManager) {
        const watcher = workspaceManager.getPlanningWatcher();
        if (watcher) {
          await watcher.triggerRefresh();
        }
      }

      return reply.code(200).send(result);
    } catch (err: any) {
      fastify.log.error({ err }, 'Error mutating phase');
      return reply.code(500).send({
        error: 'Failed to mutate phase',
        message: err.message,
      });
    }
  });
};
