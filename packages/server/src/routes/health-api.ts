import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { HealthService } from '../services/health-service.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface HealthApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

export const healthApiRoutes: FastifyPluginAsync<HealthApiOptions> = async (
  fastify: FastifyInstance,
  options: HealthApiOptions
) => {
  const { workspaceManager } = options;
  const getActiveRoot = () =>
    workspaceManager ? workspaceManager.getWorkspaceRoot() : (options.workspaceRoot || process.cwd());
  
  const healthService = new HealthService(getActiveRoot());

  // GET /api/health/diagnostics
  fastify.get('/api/health/diagnostics', async (req, reply) => {
    try {
      healthService.setWorkspaceRoot(getActiveRoot());
      const force = (req.query as any)?.force === 'true';
      const report = await healthService.getDiagnostics(force);
      return reply.code(200).send(report);
    } catch (err: any) {
      fastify.log.error({ err }, 'Error running health diagnostics');
      return reply.code(500).send({
        error: 'Failed to generate diagnostic report',
        message: err.message,
      });
    }
  });

  // POST /api/health/remediate
  fastify.post('/api/health/remediate', async (req, reply) => {
    try {
      const body = req.body as { action: string; target?: string };
      if (!body || !body.action) {
        return reply.code(400).send({ error: 'Missing remediation action' });
      }

      const result = await healthService.remediate(body.action, body.target);
      if (!result.success) {
        return reply.code(400).send(result);
      }
      return reply.code(200).send(result);
    } catch (err: any) {
      fastify.log.error({ err }, 'Error executing remediation');
      return reply.code(500).send({
        error: 'Remediation action failed',
        message: err.message,
      });
    }
  });
};
