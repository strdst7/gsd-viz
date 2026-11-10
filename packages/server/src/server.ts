import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { apiRoutes } from './routes/api.js';
import { SSEHub } from './streaming/sse-hub.js';
import { assertSafeWorkspacePath } from './security/sandbox.js';

import { PlanningWatcher } from './watcher/planning-watcher.js';
import { CollabDatabase, initCollabDatabase } from './collab/index.js';

export interface ServerOptions {
  workspaceRoot?: string;
  port?: number;
  host?: string;
  heartbeatIntervalMs?: number;
  enableWatcher?: boolean;
  collabDb?: CollabDatabase;
}

export async function createServer(options: ServerOptions = {}) {
  const rawWorkspaceRoot =
    options.workspaceRoot ||
    process.env.GSD_PROJECT_DIR ||
    process.cwd();

  // Validate canonical workspace path
  const workspaceRoot = assertSafeWorkspacePath(rawWorkspaceRoot, rawWorkspaceRoot);

  const server = Fastify({
    logger: process.env.NODE_ENV === 'test' ? false : true,
  });

  // CORS support
  await server.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Security headers
  await server.register(helmet, {
    contentSecurityPolicy: false, // Allow flex for dev/dashboard preview
  });

  // Initialize SSE Hub
  const sseHub = new SSEHub(options.heartbeatIntervalMs ?? 15000);

  // Initialize Planning Watcher
  let planningWatcher: PlanningWatcher | null = null;
  if (options.enableWatcher !== false) {
    planningWatcher = new PlanningWatcher({
      workspaceRoot,
      sseHub,
    });
    await planningWatcher.start();
  }

  // Register API routes
  await server.register(apiRoutes, {
    workspaceRoot,
    sseHub,
  });

  // Register Parser API routes
  const { parserApiRoutes } = await import('./routes/parser-api.js');
  await server.register(parserApiRoutes, {
    workspaceRoot,
  });

  // Register Content API routes
  const { contentApiRoutes } = await import('./routes/content-api.js');
  await server.register(contentApiRoutes, {
    workspaceRoot,
  });

  // Register Analytics API routes
  const { analyticsApiRoutes } = await import('./routes/analytics-api.js');
  await server.register(analyticsApiRoutes, {
    workspaceRoot,
  });

  // Initialize CollabDatabase (Sidecar SQLite)
  const collabDb = options.collabDb || initCollabDatabase(workspaceRoot);

  // Register Collab API routes (COLLAB-02)
  const { collabApiRoutes } = await import('./routes/collab-api.js');
  await server.register(collabApiRoutes, {
    workspaceRoot,
    collabDb,
    sseHub,
  });

  // Clean up hub, watcher, and collabDb on server close
  server.addHook('onClose', async () => {
    if (planningWatcher) {
      await planningWatcher.close();
    }
    sseHub.close();
    collabDb.close();
  });

  return {
    server,
    sseHub,
    planningWatcher,
    collabDb,
    workspaceRoot,
  };
}
