# gsd-viz

Interactive dependency graph visualizer and real-time dashboard for **Get Shit Done (GSD)** project workflows.

`gsd-viz` visualizes project milestones, phases, and execution plans with topological DAG renderings, 3D cosmic universe exploration, real-time file-watching sync via SSE, non-destructive collaboration annotations (stored in a sidecar SQLite database), and robust security sandboxing.

---

## Architecture & Guarantees

- **Zero-Mutation Source of Truth**: The host `.planning/` directory is treated strictly as an immutable source of truth. Container deployments enforce read-only mounts (`:ro`) to guarantee that your repository and markdown planning files are never modified, overwritten, or deleted.
- **Sidecar SQLite Persistence**: Team annotations, threaded comments, @mentions, and custom 2D canvas coordinates are persisted in an isolated sidecar SQLite database (`gsd_viz_data` volume), completely segregated from your project files.
- **Real-Time State Ratchet & Polling Fallback**: Chokidar file watcher monitors changes in `.planning/` and streams granular SSE updates. Container deployments support polling (`CHOKIDAR_USEPOLLING=true`) and manual reload triggers (`POST /api/refresh`).
- **Production Hardened**: Unified Fastify server serving both the backend API and compiled static web frontend, configured with OWASP security headers, non-root user execution (`USER node`), and `no-new-privileges:true`.

---

## Deployment & Docker

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) (v20.10+)
- [Docker Compose](https://docs.docker.com/compose/) (v2.0+)

### Quickstart with Docker Compose

1. Clone or navigate to the `gsd-viz` repository:
   ```bash
   cd gsd-viz
   ```

2. Start the service using Docker Compose:
   ```bash
   docker compose up -d
   ```

3. Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

To monitor container logs:
```bash
docker compose logs -f gsd-viz
```

To stop the container:
```bash
docker compose down
```

---

### Visualizing External Projects

To visualize a GSD-enabled project located elsewhere on your host filesystem, set the `WORKSPACE_PATH` environment variable:

```bash
WORKSPACE_PATH=/path/to/your/project docker compose up -d
```

On Windows PowerShell:
```powershell
$env:WORKSPACE_PATH="C:\path\to\your\project"; docker compose up -d
```

Alternatively, copy `docker-compose.override.example.yml` to `docker-compose.override.yml` and define your custom host mount:

```yaml
services:
  gsd-viz:
    ports:
      - "8080:3001"
    volumes:
      - /path/to/your/project:/workspace:ro
```

> **Security Guarantee**: Notice the `:ro` flag at the end of the workspace volume. The host filesystem is mounted in strict **read-only** mode. The container cannot tamper with or mutate your planning markdown files.

---

### Sidecar Database Persistence

The named volume `gsd_viz_data` is mounted to `/app/.gsd-viz`:
- Stores `collaboration.sqlite` containing all comments, user mentions, and saved graph layout coordinates.
- Retains all collaboration state across container rebuilds, restarts, or updates (`docker compose restart`, `docker compose down`).
- To completely reset collaboration data:
  ```bash
  docker compose down -v
  ```

---

### Manual Refresh API

When mounting shared network filesystems or virtualized container bind mounts where inotify filesystem events might be delayed or suppressed, you can trigger an immediate workspace rescan and SSE sync:

```bash
curl -X POST http://localhost:3000/api/refresh
```

---

### Healthcheck

The container includes an automated healthcheck testing the `/api/health` endpoint:
```bash
curl -f http://localhost:3000/api/health
```
In Docker Compose:
```bash
docker inspect --format='{{json .State.Health}}' gsd-viz
```

---

## Local Development

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Run development servers
npm run dev
```

## License

MIT
