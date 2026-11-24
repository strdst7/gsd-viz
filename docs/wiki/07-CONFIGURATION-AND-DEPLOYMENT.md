# Configuration & Deployment Guide

This guide details environment variables, Docker options, and security settings for deploying `gsd-viz` in production environments.

---

## 1. Environment Variables

The server configuration can be customized via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | HTTP port the Fastify server listens on |
| `HOST` | `0.0.0.0` | Network binding interface |
| `NODE_ENV` | `development` | Set to `production` to enforce strict CSP headers and static serving |
| `GSD_PROJECT_DIR` | Current working directory | Root workspace folder containing the `.planning/` directory |
| `GSD_DATA_DIR` | `./.gsd-viz` | Directory where the sidecar SQLite database (`gsd-viz.db`) is stored |
| `CHOKIDAR_USEPOLLING` | `false` | Enable polling-based file watching (recommended for Docker mounts) |
| `CHOKIDAR_INTERVAL` | `1000` | Polling interval in milliseconds when polling is active |

---

## 2. Docker Compose Hardening

Here is the reference `docker-compose.yml` for hardened production execution:

```yaml
services:
  gsd-viz:
    build: .
    image: gsd-viz:latest
    container_name: gsd-viz
    restart: unless-stopped
    ports:
      - "3000:3001"
    environment:
      - NODE_ENV=production
      - PORT=3001
      - WORKSPACE_ROOT=/workspace
      - GSD_DATA_DIR=/app/.gsd-viz
      - CHOKIDAR_USEPOLLING=true
      - CHOKIDAR_INTERVAL=1000
    volumes:
      # Read-only mount guarantees zero mutation to planning files
      - ${WORKSPACE_PATH:-.}:/workspace:ro
      # Isolated volume for collaboration database and annotations
      - gsd_viz_data:/app/.gsd-viz
    security_opt:
      - no-new-privileges:true
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/api/health"]
      interval: 30s
      timeout: 5s
      retries: 3

volumes:
  gsd_viz_data:
```

### Security Measures Implemented
- **Read-Only Root Mount (`:ro`)**: The container cannot modify host planning files.
- **`no-new-privileges:true`**: Prevents container processes from gaining elevated root privileges.
- **Dedicated Volume (`gsd_viz_data`)**: Keeps annotations separate from codebases.
- **Healthcheck Probe**: Probes `/api/health` every 30 seconds for automated recovery.

---

## 3. Reverse Proxy Configuration (Nginx Example)

If placing `gsd-viz` behind an Nginx reverse proxy, ensure Server-Sent Events (SSE) buffering is disabled:

```nginx
server {
    listen 80;
    server_name gsd-viz.internal;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # Crucial for live SSE streaming:
        proxy_buffering off;
        proxy_read_timeout 86400s;
    }
}
```
