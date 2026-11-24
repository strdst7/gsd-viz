# Phase 14: Fleet Overview Dashboard & Multi-Repo Hub UI — Research

**Researched:** 2026-11-11  
**Domain:** Multi-Project Fleet Telemetry, AG-Racing HUD UI, Hot Workspace Switching & Scanning  
**Confidence:** HIGH  

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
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

3. **Component Organization**:
   - Directory: `packages/web/src/components/fleet/`
     - `FleetOverview.tsx`: Main dashboard view rendering project fleet grid, sector metrics, and quick filter by status/milestone.
     - `FleetProjectCard.tsx`: Individual project card with telemetry metrics and active switch button.
     - `WorkspaceScanModal.tsx`: Root path input dialog with depth slider and recent root history.
     - `index.ts`: Barrel export.
   - State management:
     - Add multi-project hub state to `packages/web/src/store/project-store.ts`:
       - `discoveredProjects: DiscoveredProject[]`
       - `activeProjectRoot: string | null`
       - `isScanning: boolean`
       - `isSwitching: boolean`
       - `recentWorkspaceRoots: string[]`
       - `scanWorkspace(root?: string, depth?: number): Promise<void>`
       - `switchActiveProject(path: string): Promise<void>`
       - `fetchCurrentProject(): Promise<void>`
   - Unit test suite: `packages/web/test/fleet-overview.test.ts`.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HUB-04 | High-density Fleet Overview Dashboard displaying telemetry cards for all discovered projects | Covered by `<FleetOverview />` & `<FleetProjectCard />` with `<WipeoutCutBox />`, `<DashedProgressBar />`, `<HudBrackets />`, and filter controls |
| HUB-05 | Workspace Scanner Modal with path entry, depth slider (1-5), scan history, and switch action | Covered by `<WorkspaceScanModal />`, `localStorage` persistence, and `scanWorkspace`/`switchActiveProject` store methods |
</phase_requirements>

---

## Summary

Phase 14 completes the frontend client layer for the multi-project discovery and hot-switching system implemented in Phase 12. While Phase 12 built the backend endpoints (`GET /api/projects/scan`, `GET /api/projects/current`, `POST /api/projects/active`) and SSE broadcasts (`project:switched`, `STATE_SNAPSHOT`), Phase 14 creates the visual cockpit: an AG-Racing Wipeout-styled **Fleet Overview Dashboard** (`HUB-04`) and an interactive **Workspace Scan Modal** (`HUB-05`).

The implementation integrates seamlessly into the existing `WipeoutLayout` and standard navigation structures. In `WipeoutNavBars`, the default `grid` tab is labeled `"FLEET OVERVIEW"`. When selected, `WipeoutTelemetryCluster` or the primary view area will render the high-density grid of all discovered repositories. The top bar and navigation headers provide instant access to the "SCAN SECTOR" action, allowing developers to scan workspace directories, view discovered projects, inspect progress metrics (phases, plans, completion percentages, active milestones), and hot-swap the active project with instant zero-reload SSE updates.

**Primary recommendation:** Integrate `discoveredProjects`, `activeProjectRoot`, `isScanning`, `isSwitching`, and `recentWorkspaceRoots` into `project-store.ts`. Update `useSSE` to handle `project:switched` by updating active project states, and build modular, accessible Wipeout-themed components (`FleetOverview`, `FleetProjectCard`, `WorkspaceScanModal`) under `packages/web/src/components/fleet/`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Fleet Project Listing & Telemetry | Client (`packages/web/src/components/fleet/`) | Store (`project-store.ts`) | React components render high-density AG-racing cards with reactive Zustand subscription |
| Workspace Scanning Trigger | Client (`WorkspaceScanModal.tsx`) | Server (`GET /api/projects/scan`) | Client provides folder path & depth UI; server performs recursive filesystem traversal |
| Hot Project Switching | Client (`switchActiveProject`) | Server (`POST /api/projects/active`) | Client dispatches switch request, shows loading HUD overlay, receives `project:switched` + `STATE_SNAPSHOT` via SSE |
| Recents Persistence | Browser `localStorage` (`gsd-workspace-roots`) | In-memory Zustand state | Ensures frequently scanned folders are remembered across browser sessions |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `zustand` | ^5.0.0 | Frontend reactive state store | Existing state store in `project-store.ts` [VERIFIED: packages/web/package.json:28] |
| `@gsd-viz/shared` | workspace:* | Shared schema types (`DiscoveredProject`, `ProjectProgress`) | Sourced from `packages/shared/src/types/project-hub.ts` [VERIFIED: packages/shared/src/types/project-hub.ts:16-28] |
| `lucide-react` | ^1.16.0 | HUD icons (FolderSearch, RefreshCw, Compass, CheckCircle2, AlertTriangle, Layers) | Standard iconography across gsd-viz |

### Supporting Wipeout Primitives (In-Repo)
| Component | Source File | Purpose |
|-----------|-------------|---------|
| `WipeoutCutBox` | `packages/web/src/components/wipeout/WipeoutCutBox.tsx` | Chamfered polygon clipped cards and buttons [VERIFIED: lines 1-81] |
| `DashedProgressBar` | `packages/web/src/components/wipeout/DashedProgressBar.tsx` | Segmented mechanical HUD progress meter [VERIFIED: lines 1-78] |
| `HudBrackets` | `packages/web/src/components/wipeout/HudBrackets.tsx` | Tactical corner targeting bracket accents [VERIFIED: lines 1-61] |
| `TechBorderCorners` | `packages/web/src/components/wipeout/TechBorderCorners.tsx` | Tech monospace corner ticks [VERIFIED] |
| `telemetry-sound.ts` | `packages/web/src/components/wipeout/telemetry-sound.ts` | Synthesized audio chimes for click and navigation [VERIFIED] |

---

## Architecture Patterns

### Component Hierarchy
```text
WipeoutTelemetryCluster (or Main View Area)
 ├── ViewMode: 'grid' -> <FleetOverview />
 │    ├── Sector Header & Metrics (Total Projects, Avg Progress, Active Sector)
 │    ├── Sector Action Bar (Filter pills: ALL, ACTIVE, COMPLETE; "SCAN SECTOR" button)
 │    └── Fleet Grid (Responsive grid of <FleetProjectCard />)
 │         ├── Project Header (Name, Milestone Badge, Status Chip)
 │         ├── Core Value Tagline
 │         ├── Path Breadcrumb (Sanitized/truncated)
 │         ├── Progress Meter (<DashedProgressBar />: Completed/Total Plans, Phases)
 │         ├── Telemetry Footer (Last activity recency, Current phase)
 │         └── Action: "ACTIVE PROTOCOL" (if current) or "DEPLOY / ACTIVATE" (button with WipeoutCutBox)
 └── <WorkspaceScanModal /> (Triggered from TopBar / FleetOverview)
      ├── Directory Path Input (with quick-select pill tags from recent roots)
      ├── Scan Depth Slider (1 to 5, default 2)
      ├── "SCAN SECTOR" Execution button with spinning radar HUD
      └── Discovered Repositories Mini-List with instantaneous "SWITCH NOW" buttons
```

### Store Integration Pattern (`project-store.ts`)
```typescript
// State additions:
discoveredProjects: DiscoveredProject[];
activeProjectRoot: string | null;
isScanning: boolean;
isSwitching: boolean;
recentWorkspaceRoots: string[];

// Actions:
scanWorkspace: (root?: string, depth?: number) => Promise<ProjectScanResult | null>;
switchActiveProject: (path: string) => Promise<boolean>;
fetchCurrentProject: () => Promise<void>;
setDiscoveredProjects: (projects: DiscoveredProject[]) => void;
```

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Custom Chamfered Borders | Complex SVG masks | `<WipeoutCutBox />` | Existing primitive provides pre-tested CSS polygon clip-path geometry |
| Progress Bar | Native HTML `<progress>` | `<DashedProgressBar />` | Provides authentic AG-Racing segmented block visual language |
| Corner Framing Accents | Hand-drawn absolute borders | `<HudBrackets />` & `<TechBorderCorners />` | Pre-built reusable primitives |
| SSE Synchronization | Custom WebSocket connection | `useSSE` hook (`/api/events`) | Already handles monotonic stream ordering and automatic backoff reconnection |

---

## Common Pitfalls

### Pitfall 1: Double-loading or Desynchronization during Project Switch
**What goes wrong:** User clicks "DEPLOY / ACTIVATE", the HTTP request returns `success`, and client immediately fetches snapshot while the server is still rebinding file watchers, resulting in race conditions or outdated project data.  
**How to avoid:** The server in Phase 12 broadcast `project:switched` followed immediately by `STATE_SNAPSHOT` over SSE [VERIFIED: workspace-manager.ts:197-198]. The client store should set `isSwitching = true` when calling `/api/projects/active`, and set `isSwitching = false` when `project:switched` / `STATE_SNAPSHOT` arrives, or upon API response completion.

### Pitfall 2: LocalStorage Access Failures in Sandbox / Restricted Environments
**What goes wrong:** Direct calls to `window.localStorage.setItem()` throw exceptions in private browsing or iframe sandboxes.  
**How to avoid:** Wrap all localStorage reads and writes in `try ... catch` blocks (identical to the pattern already implemented in `getInitialTheme()` and `getInitialUXMode()` in `project-store.ts:22-37`).

### Pitfall 3: Path Normalization Discrepancies (Windows `\` vs POSIX `/`)
**What goes wrong:** Card active indicator compares `project.path === activeProjectRoot`, but one has backslashes (`C:\Users\C-Fu\repo`) and the other has forward slashes (`C:/Users/C-Fu/repo`), causing the active badge to fail.  
**How to avoid:** Normalize all paths using `.replace(/\\/g, '/').toLowerCase()` when doing identity checks.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js Test Runner (`node:test`) + `tsx` [VERIFIED: packages/web/package.json:11] |
| Test suite command | `npm --workspace=@gsd-viz/web test` |
| Focused test command | `npx tsx --test packages/web/test/fleet-overview.test.ts` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| HUB-04 | FleetOverview renders project cards with progress bars and active badge | unit/component | `npx tsx --test packages/web/test/fleet-overview.test.ts` | ❌ Wave 0 Gap |
| HUB-04 | switchActiveProject triggers POST /api/projects/active and sets isSwitching | unit | `npx tsx --test packages/web/test/fleet-overview.test.ts` | ❌ Wave 0 Gap |
| HUB-05 | WorkspaceScanModal renders root input, depth slider, and scans workspace | unit/component | `npx tsx --test packages/web/test/fleet-overview.test.ts` | ❌ Wave 0 Gap |
| HUB-05 | Recent workspace roots persist in localStorage and can be selected | unit | `npx tsx --test packages/web/test/fleet-overview.test.ts` | ❌ Wave 0 Gap |

---

## Security Domain (STRIDE)

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Directory Traversal via Scan Path | Elevation of Privilege | Mitigated in Phase 12 backend (`pathValidator.isPathWithinAllowedRoots`). Frontend must still gracefully handle 400/403 errors and display clean feedback. |
| Sensitive Path Leakage | Information Disclosure | Display paths truncated or sanitized (e.g., `.../repo-name`) when rendered on UI cards, with tooltip showing full path. |
| Injected Project Names/Values | Tampering | React JSX escaping automatically neutralizes XSS; avoid `dangerouslySetInnerHTML`. |

---

## Open Questions (RESOLVED)

1. **Where should the Fleet Overview view be mounted in the navigation?**  
   - *(RESOLVED)*: In `WipeoutNavBars`, tab id `grid` is already titled `"FLEET OVERVIEW"`. In `WipeoutTelemetryCluster`, when `viewMode === 'grid'`, render `<FleetOverview />` by default. Also add a direct "FLEET" quick-toggle button in `WipeoutTopBar` and `Header.tsx` to open the `WorkspaceScanModal`.

2. **Should the scan auto-run on initial dashboard load?**  
   - *(RESOLVED)*: On initial load, fetch the current active project via `GET /api/projects/current` and perform a fast depth-1 scan of the parent directory of the current project or default workspace root. If already scanned, populate `discoveredProjects`.

---

## Metadata

**Research Date:** 2026-11-11  
**Valid Until:** Stable for Phase 14 implementation  
