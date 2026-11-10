# Phase 14: Fleet Overview Dashboard & Multi-Repo Hub UI — Context

## Implementation Decisions

### 1. Purpose and Requirements (HUB-04, HUB-05)
Phase 14 delivers the frontend management interface that connects to the backend Multi-Project scanner and dynamic switcher built in Phase 12:

1. **Fleet Overview Dashboard (`HUB-04`)**:
   - A high-density visual station displaying all discovered GSD repositories across scanned workspaces.
   - Each project is presented as an AG-Racing fleet telemetry card using `<WipeoutCutBox />` with:
     - Project name, root path, and core value tagline.
     - Active milestone badge (`v1.0`, `v1.1`, etc.).
     - Progress meters: phase count, plan count, percentage bar (`<DashedProgressBar />`).
     - Current running phase badge and status chip (`executing`, `planning`, `complete`).
     - Last activity timestamp and relative recency.
     - "DEPLOY / ACTIVATE" button triggering `POST /api/projects/active`.
   - Live synchronization: When an active project changes or updates are received over SSE, cards update reactively.

2. **Workspace Root Selector & Scanner Dialog (`HUB-05`)**:
   - Modal/drawer allowing users to enter a custom workspace root folder path (e.g. `C:\Users\C-Fu\Documents`) and scan depth (1 to 5).
   - "SCAN SECTOR" action invoking `GET /api/projects/scan?root=...&depth=...` with a loading indicator.
   - Lists newly discovered repositories with one-click registration into the active session.
   - Persists recent scanned workspace roots in browser localStorage for quick access.

### 2. Component Organization
- `packages/web/src/components/fleet/`:
  - `FleetOverview.tsx`: Main dashboard view rendering project fleet grid, sector metrics, and quick filter by status/milestone.
  - `FleetProjectCard.tsx`: Individual project card with telemetry metrics and active switch button.
  - `WorkspaceScanModal.tsx`: Root path input dialog with depth slider and recent root history.
  - `index.ts`: Barrel export.
- State management:
  - Add multi-project hub state to `packages/web/src/store/project-store.ts`:
    - `discoveredProjects: DiscoveredProject[]`
    - `activeProjectRoot: string | null`
    - `isScanning: boolean`
    - `scanWorkspace(root?: string, depth?: number): Promise<void>`
    - `switchActiveProject(path: string): Promise<void>`
- Unit test suite: `packages/web/test/fleet-overview.test.ts`.
