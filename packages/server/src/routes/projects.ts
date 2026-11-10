import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import path from 'node:path';
import { z } from 'zod';
import {
  ProjectScanResultSchema,
  ProjectSwitchRequestSchema,
  ProjectSwitchResultSchema,
  DiscoveredProjectSchema,
} from '@gsd-viz/shared';
import { scanWorkspaceRoots } from '../services/project-scanner.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface ProjectsRoutesOptions {
  workspaceManager: WorkspaceManager;
}

const ScanQuerySchema = z.object({
  root: z.string().optional(),
  depth: z.coerce.number().int().min(1).max(5).default(3),
});

/**
 * Fastify plugin implementing multi-project hub endpoints:
 * - GET /api/projects/scan
 * - GET /api/projects/current
 * - POST /api/projects/active
 */
export const projectsRoutes: FastifyPluginAsync<ProjectsRoutesOptions> = async (
  fastify: FastifyInstance,
  options: ProjectsRoutesOptions
) => {
  const { workspaceManager } = options;

  // GET /api/projects/scan?root=<path>&depth=<number>
  fastify.get('/api/projects/scan', async (req, reply) => {
    const parseResult = ScanQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Invalid query parameters',
        issues: parseResult.error.issues,
      });
    }

    const { root: requestedRoot, depth } = parseResult.data;

    // Default root to parent of current workspace or cwd
    let scanRoot = requestedRoot;
    if (!scanRoot) {
      const currentWorkspace = workspaceManager.getWorkspaceRoot();
      const parentDir = path.dirname(currentWorkspace);
      scanRoot = parentDir || process.cwd();
    }

    try {
      const scanResult = await scanWorkspaceRoots(scanRoot, { maxDepth: depth });
      const validated = ProjectScanResultSchema.parse(scanResult);
      return validated;
    } catch (err: any) {
      return reply.status(400).send({
        error: 'Project scan failed',
        message: err?.message || String(err),
      });
    }
  });

  // GET /api/projects/current
  fastify.get('/api/projects/current', async (_req, reply) => {
    const project = workspaceManager.getDiscoveredProject();
    const currentRoot = workspaceManager.getWorkspaceRoot();

    if (!project) {
      return {
        path: currentRoot,
        name: path.basename(currentRoot),
        status: 'active',
      };
    }

    return DiscoveredProjectSchema.parse(project);
  });

  // POST /api/projects/active
  fastify.post('/api/projects/active', async (req, reply) => {
    const bodyResult = ProjectSwitchRequestSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return reply.status(400).send({
        error: 'Invalid request body',
        issues: bodyResult.error.issues,
      });
    }

    const { path: targetPath } = bodyResult.data;

    try {
      const switchedProject = await workspaceManager.switchWorkspace(targetPath);
      const response = {
        success: true,
        project: switchedProject,
      };
      return ProjectSwitchResultSchema.parse(response);
    } catch (err: any) {
      return reply.status(400).send({
        error: 'Failed to switch workspace',
        message: err?.message || String(err),
      });
    }
  });
};
