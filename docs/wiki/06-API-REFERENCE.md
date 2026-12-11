# REST & Streaming SSE API Reference

The `gsd-viz` backend is powered by Fastify, providing high-throughput REST endpoints and real-time Server-Sent Events (SSE).

---

## 1. Streaming Server-Sent Events (`/api/events`)

Connect a persistent HTTP event stream to receive immediate state broadcasts:

```bash
curl -N http://localhost:3001/api/events
```

### Event Catalog

| Event Name | Payload Format | Description |
|------------|----------------|-------------|
| `connected` | `{ clientId: string, timestamp: string }` | Emitted immediately upon initial handshake |
| `ping` | `{ timestamp: string }` | Keepalive heartbeat emitted every 15–30 seconds |
| `project:updated` | `ProjectSnapshot` | Fired when `.planning/` files change and are re-parsed |
| `comment:added` | `Comment` | Emitted when a user posts a new threaded comment |
| `comment:deleted` | `{ id: string }` | Emitted when a comment is removed |
| `mention:created` | `Mention` | Emitted when a user is @mentioned |
| `coordinates:updated` | `CoordinateRecord[]` | Fired when 2D canvas nodes are moved |
| `workspace:switched` | `{ workspaceRoot: string }` | Emitted when the active fleet workspace changes |

---

## 2. Core REST Endpoints

### 2.1 System Health
```http
GET /api/health
```
**Response (200 OK):**
```json
{
  "status": "ok",
  "timestamp": "2026-11-24T14:00:00.000Z",
  "uptime": 1248.5
}
```

### 2.2 Workspace Status
```http
GET /api/workspace
```
**Response (200 OK):**
```json
{
  "workspaceRoot": "/workspace",
  "status": "ready"
}
```

### 2.3 Force Workspace Refresh
Forces an immediate disk scan and AST re-parse (useful when volume mounts experience inotify latency):
```http
POST /api/refresh
```
**Response (200 OK):**
```json
{
  "status": "ok",
  "message": "Workspace refresh triggered successfully",
  "timestamp": "2026-11-24T14:00:01.000Z"
}
```

---

## 3. Planning & Content Endpoints

### 3.1 Get Complete Project Snapshot
Returns the full parsed planning model (milestones, phases, plans, tasks, requirements):
```http
GET /api/project
```

### 3.2 Get Phase Detail
```http
GET /api/phases/:number
```
**Parameters**:
- `number`: Phase number (e.g. `1` or `01`) or phase slug (e.g. `foundation`).

### 3.3 Safe File Content Reader
Reads planning markdown content safely inside the sandbox with secret scrubbing applied:
```http
GET /api/content?path=.planning/phases/01-foundation/01-PLAN.md
```
**Error Responses**:
- `400 Bad Request`: Missing or empty `path` query parameter.
- `403 Forbidden`: `PathTraversalError` — path escapes the workspace root.
- `404 Not Found`: File does not exist.

---

## 4. Collaboration & Annotations Endpoints

Collaboration endpoints read and write to the sidecar SQLite database:

### 4.1 Get Comments
```http
GET /api/comments?entityType=plan&entityId=01-01
```

### 4.2 Post Comment
```http
POST /api/comments
Content-Type: application/json

{
  "entityType": "plan",
  "entityId": "01-01",
  "author": "Alice",
  "content": "Verify that Docker volume mounts are read-only @bob",
  "parentId": null
}
```

### 4.3 Delete Comment
```http
DELETE /api/comments/:id
```

### 4.4 Get/Set Canvas Coordinates
Save custom drag-and-drop 2D node coordinates:
```http
PUT /api/coordinates
Content-Type: application/json

{
  "viewType": "graph",
  "coordinates": [
    { "nodeId": "01-01", "x": 120.5, "y": 240.0 }
  ]
}
```
