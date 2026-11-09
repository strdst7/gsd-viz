import { createServer } from './server.js';

function parseCliArgs() {
  const args = process.argv.slice(2);
  let dir: string | undefined;
  let port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dir' && args[i + 1]) {
      dir = args[i + 1];
      i++;
    } else if (args[i] === '--port' && args[i + 1]) {
      port = parseInt(args[i + 1], 10);
      i++;
    }
  }

  return { dir, port };
}

async function main() {
  const { dir, port } = parseCliArgs();

  try {
    const { server, workspaceRoot } = await createServer({
      workspaceRoot: dir,
      port,
    });

    const host = process.env.HOST || '0.0.0.0';
    await server.listen({ port, host });

    console.log(`[gsd-viz-server] Fastify listening on http://${host}:${port}`);
    console.log(`[gsd-viz-server] Monitoring workspace: ${workspaceRoot}`);
  } catch (err) {
    console.error('[gsd-viz-server] Failed to start server:', err);
    process.exit(1);
  }
}

main();
