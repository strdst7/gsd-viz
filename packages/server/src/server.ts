import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { apiRoutes } from './routes/api.js';
import { SSEHub } from './streaming/sse-hub.js';
import { assertSafeWorkspacePath } from './security/sandbox.js';

export interface ServerOptions {
  workspaceRoot?: string;
  port?: number;
  host?: string;
  heartbeatIntervalMs?: number;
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

  // Clean up hub on server close
  server.addHook('onClose', async () => {
    sseHub.close();
  });

  return {
    server,
    sseHub,
    workspaceRoot,
  };
}
