import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { PlanningParserEngine } from '../parser/engine.js';
import { ProjectSnapshotSchema } from '@gsd-viz/shared';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface ParserApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

export const parserApiRoutes: FastifyPluginAsync<ParserApiOptions> = async (
  fastify: FastifyInstance,
  options: ParserApiOptions
) => {
  const { workspaceRoot, workspaceManager } = options;

  const getEngine = () => {
    const root = workspaceManager ? workspaceManager.getWorkspaceRoot() : (workspaceRoot || process.cwd());
    return new PlanningParserEngine(root);
  };

  // Full project snapshot
  fastify.get('/api/project', async (_req, reply) => {
    try {
      const engine = getEngine();
      const snapshot = await engine.parseWorkspace();
      const validated = ProjectSnapshotSchema.parse(snapshot);
      return validated;
    } catch (err: any) {
      reply.status(500).send({
        error: 'Failed to parse project planning workspace',
        message: err?.message || String(err),
      });
    }
  });

  // Project summary (state metrics + counts)
  fastify.get('/api/project/summary', async (_req, reply) => {
    try {
      const engine = getEngine();
      const snapshot = await engine.parseWorkspace();
      return {
        projectName: snapshot.projectName,
        workspaceRoot: snapshot.workspaceRoot,
        lastUpdated: snapshot.lastUpdated,
        state: snapshot.state,
        totalPhases: snapshot.phases.length,
        totalRequirements: snapshot.requirements.length,
      };
    } catch (err: any) {
      reply.status(500).send({
        error: 'Failed to get project summary',
        message: err?.message || String(err),
      });
    }
  });

  // Phase detail by number or slug
  fastify.get<{ Params: { number: string } }>('/api/phases/:number', async (req, reply) => {
    try {
      const { number } = req.params;
      const engine = getEngine();
      const snapshot = await engine.parseWorkspace();
      const target = snapshot.phases.find(
        (p) => String(p.number) === number || p.slug === number
      );

      if (!target) {
        return reply.status(404).send({
          error: 'Phase not found',
          phase: number,
        });
      }

      return target;
    } catch (err: any) {
      reply.status(500).send({
        error: 'Failed to get phase details',
        message: err?.message || String(err),
      });
    }
  });
};
