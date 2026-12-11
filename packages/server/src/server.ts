import path from 'node:path';
import fs from 'node:fs';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyStatic from '@fastify/static';
import { apiRoutes } from './routes/api.js';
import { SSEHub } from './streaming/sse-hub.js';
import { assertSafeWorkspacePath } from './security/sandbox.js';
import { PRODUCTION_CSP_DIRECTIVES } from './security/csp.js';

import { PlanningWatcher } from './watcher/planning-watcher.js';
import { CollabDatabase, initCollabDatabase } from './collab/index.js';
import { WorkspaceManager } from './services/workspace-manager.js';
import { projectsRoutes } from './routes/projects.js';

export interface ServerOptions {
  workspaceRoot?: string;
  port?: number;
  host?: string;
  heartbeatIntervalMs?: number;
  enableWatcher?: boolean;
  collabDb?: CollabDatabase;
  staticClientPath?: string;
  enableStaticServe?: boolean;
}

function resolveDefaultWorkspaceRoot(): string {
  if (process.env.GSD_PROJECT_DIR) {
    return process.env.GSD_PROJECT_DIR;
  }
  const cwd = process.cwd();
  // If started from inside packages/server (e.g. via npm --prefix packages/server run dev),
  // check if parent directory has .planning or package.json monorepo root.
  if (path.basename(cwd) === 'server' && path.basename(path.dirname(cwd)) === 'packages') {
    const parentRoot = path.resolve(cwd, '../..');
    if (fs.existsSync(path.join(parentRoot, '.planning')) || fs.existsSync(path.join(parentRoot, 'package.json'))) {
      return parentRoot;
    }
  }
  return cwd;
}

export async function createServer(options: ServerOptions = {}) {
  const rawWorkspaceRoot =
    options.workspaceRoot ||
    resolveDefaultWorkspaceRoot();

  // Validate canonical workspace path
  const workspaceRoot = assertSafeWorkspacePath(rawWorkspaceRoot, rawWorkspaceRoot);

  const isProduction = process.env.NODE_ENV === 'production';
  const shouldServeStatic =
    options.enableStaticServe ??
    (isProduction || Boolean(options.staticClientPath));

  const server = Fastify({
    logger: process.env.NODE_ENV === 'test' ? false : true,
  });

  // CORS support
  await server.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Security headers & CSP
  if (isProduction || options.enableStaticServe) {
    await server.register(helmet, {
      contentSecurityPolicy: {
        directives: PRODUCTION_CSP_DIRECTIVES,
      },
      frameguard: { action: 'deny' },
      noSniff: true,
    });
  } else {
    await server.register(helmet, {
      contentSecurityPolicy: false, // Allow flex for dev/dashboard preview
    });
  }

  // Initialize SSE Hub
  const sseHub = new SSEHub(options.heartbeatIntervalMs ?? 15000);

  // Initialize WorkspaceManager to manage dynamic project switching,
  // watcher hot-rebinding, and SQLite sidecar isolation
  const workspaceManager = new WorkspaceManager({
    initialWorkspaceRoot: workspaceRoot,
    sseHub,
    enableWatcher: options.enableWatcher,
    collabDb: options.collabDb,
  });
  await workspaceManager.initialize();

  const planningWatcher = workspaceManager.getPlanningWatcher();
  const collabDb = workspaceManager.getCollabDb();

  // Register Projects API routes (HUB-01, HUB-02, HUB-03)
  await server.register(projectsRoutes, {
    workspaceManager,
  });

  // Register API routes
  await server.register(apiRoutes, {
    workspaceRoot,
    sseHub,
    planningWatcher,
    workspaceManager,
  });

  // Register Parser API routes
  const { parserApiRoutes } = await import('./routes/parser-api.js');
  await server.register(parserApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Content API routes
  const { contentApiRoutes } = await import('./routes/content-api.js');
  await server.register(contentApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Analytics API routes
  const { analyticsApiRoutes } = await import('./routes/analytics-api.js');
  await server.register(analyticsApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Collab API routes (COLLAB-02)
  const { collabApiRoutes } = await import('./routes/collab-api.js');
  await server.register(collabApiRoutes, {
    workspaceRoot,
    collabDb,
    sseHub,
    workspaceManager,
  });

  // Register Health & Diagnostics API routes (REQ-HLTH-01, REQ-HLTH-03)
  const { healthApiRoutes } = await import('./routes/health-api.js');
  await server.register(healthApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Contextual Actions API routes (REQ-ACT-01)
  const { actionsApiRoutes } = await import('./routes/actions-api.js');
  await server.register(actionsApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Provenance & Flight Recorder API routes (REQ-PROV-01)
  const { provenanceApiRoutes } = await import('./routes/provenance-api.js');
  await server.register(provenanceApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Deterministic Workbench API routes (REQ-WKB-01)
  const { workbenchApiRoutes } = await import('./routes/workbench-api.js');
  await server.register(workbenchApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Timeline API routes (Phase 44 / TIME-02, TIME-03, TIME-06)
  const { timelineApiRoutes } = await import('./routes/timeline-api.js');
  await server.register(timelineApiRoutes, {
    workspaceRoot,
    workspaceManager,
  });

  // Register Telemetry & Cost Engine API routes (Phase 46 / TELEM-03, D-02, D-03)
  const { telemetryApiRoutes } = await import('./routes/telemetry-api.js');
  await server.register(telemetryApiRoutes, {
    workspaceRoot,
    workspaceManager,
    sseHub,
  });

  // Static asset serving and SPA fallback for production / unified deployment
  if (shouldServeStatic) {
    let clientDistPath = options.staticClientPath;
    if (!clientDistPath) {
      // Default to packages/web/dist relative to workspace root or current package
      const candidatePaths = [
        path.resolve(workspaceRoot, 'packages/web/dist'),
        path.resolve(process.cwd(), 'packages/web/dist'),
        path.resolve(process.cwd(), '../web/dist'),
      ];
      clientDistPath = candidatePaths.find((p) => fs.existsSync(p)) || candidatePaths[0];
    }

    if (fs.existsSync(clientDistPath)) {
      await server.register(fastifyStatic, {
        root: clientDistPath,
        prefix: '/',
        wildcard: false,
        dotfiles: 'ignore',
      });

      // SPA fallback routing: rewrite non-API and non-SSE GET requests to index.html
      server.setNotFoundHandler((req, reply) => {
        const url = req.raw.url || req.url || '';
        // If route targets /api or /events, respond with standard 404 JSON
        if (url.startsWith('/api') || url.startsWith('/events')) {
          return reply.status(404).send({
            error: 'Not Found',
            message: `Route ${req.method}:${url} not found`,
            statusCode: 404,
          });
        }

        // Only fallback to index.html for GET / HEAD requests
        if (req.method === 'GET' || req.method === 'HEAD') {
          return reply.sendFile('index.html');
        }

        return reply.status(404).send({
          error: 'Not Found',
          statusCode: 404,
        });
      });
    }
  }

  // Clean up resources on server close
  server.addHook('onClose', async () => {
    await workspaceManager.close();
    sseHub.close();
  });

  return {
    server,
    sseHub,
    planningWatcher,
    collabDb,
    workspaceManager,
    workspaceRoot,
  };
}
