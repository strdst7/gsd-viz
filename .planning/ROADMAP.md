# Roadmap: Milestone v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine

**Milestone Goal:** Deliver a multi-project / multi-repository discovery hub with dynamic switching, paired with a full structural geometric theme engine launching with the Wipeout AG-Racing Enterprise Telemetry HUD.

---

## Phases Overview

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 10 | Brand Asset Polish & Geometric Theme Architecture | Clean brand SVG icon and create foundational structural geometry theme tokens | BRD-01, BRD-02, THM-01, THM-02, THM-03 | 3 |
| 11 | Wipeout AG-Racing Component Primitives | Build Wipeout UI primitives (cut-boxes, brackets, ticks, dot-matrix, audio/hover telemetry) | WIP-01, WIP-02, WIP-03 | 3 |
| 12 | Multi-Project Scanner & Dynamic Switching Backend | Create backend root directory discovery, metadata extraction, and hot project switching | HUB-01, HUB-02, HUB-03 | 3 |
| 13 | Wipeout Telemetry Layout Shell & Views | Assemble Top Bar, Menu Bars, Left & Right Sidebars, Telemetry Workspace, and Bottom Bar | LAY-01, LAY-02, LAY-03, LAY-04, LAY-05, LAY-06 | 4 |
| 14 | Fleet Overview Dashboard & Multi-Repo Hub UI | Implement multi-project fleet dashboard, root path selector, and seamless project switcher | HUB-04, HUB-05 | 3 |

---

## Phase Details

### Phase 10: Brand Asset Polish & Geometric Theme Architecture
**Goal:** Optimize `brand/gsd-viz_master_icon.svg` into clean SVGs and expand the styling engine from CSS color variables to structural tokens (clip paths, corner brackets, typography triplets, decorative borders).
**Requirements:** BRD-01, BRD-02, THM-01, THM-02, THM-03
**Plans:** 2/2 plans executed
Plans:
- [x] 10-01-PLAN.md — Brand asset normalization, reusable BrandIcon component & header integration
- [x] 10-02-PLAN.md — Structural geometric theme engine, Wipeout registration & non-regression verification
**Success Criteria:**
1. Cleaned, lightweight SVG brand icon renders crisply across small (16px) and large (64px) viewports with zero transform distortion.
2. Geometric theme architecture supports structural styling attributes (shape polygons, cut-outs, corner decorators) alongside color tokens.
3. Theme switcher enables switching between standard mode and geometric themes with instant DOM class and token reactivity.

### Phase 11: Wipeout AG-Racing Component Primitives
**Goal:** Implement the raw visual building blocks of the Wipeout design system matching `sample_themes/wipeout_enterprise_dashboard.html`.
**Requirements:** WIP-01, WIP-02, WIP-03
**Plans:** 2/2 plans executed

Plans:
- [x] 11-01-PLAN.md — Wipeout Structural Box and Bracket Primitives (WipeoutCutBox, HudBrackets, TechBorderCorners, CSS utilities)
- [x] 11-02-PLAN.md — Telemetry Meters & Web Audio Synthesizer (DottedMeter, DashedProgressBar, telemetry-sound.ts, and test suite)

**Success Criteria:**
1. Font stacks (Rajdhani, Barlow Condensed, Share Tech Mono) and Wipeout color palette properly loaded and configured.
2. `.wo-cut-box` (chamfered polygons), `.hud-brackets`, `.tech-border-corners`, `.tech-grid-bg`, and `.dot-matrix` meters render authentically with sharp borders.
3. Interactive hover transitions, mechanical button clicks, and active red row glows execute smoothly at 60fps.

### Phase 12: Multi-Project Scanner & Dynamic Switching Backend
**Goal:** Equip the Fastify server with recursive workspace scanning to discover `.planning/` repositories and dynamic active-project switching without restarts.
**Requirements:** HUB-01, HUB-02, HUB-03
**Plans:** 2/2 plans executed

Plans:
- [x] 12-01-PLAN.md — Multi-Project Scanner & Metadata Extraction Service (HUB-01, HUB-02)
- [x] 12-02-PLAN.md — WorkspaceManager Hot-Rebinding & Fastify API Routes (HUB-03)

**Success Criteria:**
1. `GET /api/projects/scan?root=<path>` returns discovered projects with metadata (milestone, phases, status, progress).
2. `POST /api/projects/active` rebinds chokidar file watcher to the selected workspace and pushes updated state via SSE.
3. Project switching preserves data integrity and does not leak file handles or listener memory.

### Phase 13: Wipeout Telemetry Layout Shell & Views
**Goal:** Construct the Wipeout Enterprise telemetry layout according to the user specification.
**Requirements:** LAY-01, LAY-02, LAY-03, LAY-04, LAY-05, LAY-06
**Plans:** 2/2 plans executed

Plans:
- [x] 13-01-PLAN.md — Wipeout Shell Frame: Top Bar, Navigation Menu Bars, Left Sidebar, and Bottom Status Bar (LAY-01, LAY-02, LAY-03, LAY-06)
- [x] 13-02-PLAN.md — Telemetry Workspace Cluster, Right HUD Drawer, and App Integration (LAY-04, LAY-05)
**Success Criteria:**
1. Top Bar features project title, protocol indicator with brand icon, view name, release badge, latency chip, cluster theme badge, and notification toggle.
2. Left Sidebar displays Enterprise Modules (phases list with status chips), Speed Class (milestone details), and Runtime Health (execution stream).
3. Middle Workspace presents Objective Speed (plans with dot-matrix bars), Pass Bonus (tasks checklist), Acceleration Pads (dashed phase progress), and Directive feed.
4. Pop-out Right Sidebar renders the Vessel Telemetry HUD (node/plan inspector, markdown preview, annotations) and Bottom Bar provides system metrics and key legend.

### Phase 14: Fleet Overview Dashboard & Multi-Repo Hub UI
**Goal:** Build the Multi-Project Fleet Overview screen and directory selector to manage multiple repositories from one dashboard.
**Requirements:** HUB-04, HUB-05
**Plans:** 2/2 plans executed

Plans:
- [x] 14-01-PLAN.md — Store Actions, Multi-Repo State Management, and Workspace Scanner Modal (HUB-05)
- [x] 14-02-PLAN.md — Fleet Overview Dashboard & Project Card Telemetry Grid (HUB-04)

**Success Criteria:**
1. Fleet Overview dashboard presents high-density status cards for all discovered repositories.
2. Clicking any project seamlessly switches active workspace context and updates the entire UI.
3. Path input modal allows adding custom workspace roots on the fly.

---

## Traceability Matrix

| Requirement | Phase | Status |
|---|---|---|
| BRD-01 | Phase 10 | Complete |
| BRD-02 | Phase 10 | Complete |
| THM-01 | Phase 10 | Ready |
| THM-02 | Phase 10 | Ready |
| THM-03 | Phase 10 | Ready |
| WIP-01 | Phase 11 | Complete |
| WIP-02 | Phase 11 | Complete |
| WIP-03 | Phase 11 | Complete |
| HUB-01 | Phase 12 | Ready |
| HUB-02 | Phase 12 | Ready |
| HUB-03 | Phase 12 | Ready |
| LAY-01 | Phase 13 | Complete |
| LAY-02 | Phase 13 | Complete |
| LAY-03 | Phase 13 | Complete |
| LAY-04 | Phase 13 | Complete |
| LAY-05 | Phase 13 | Complete |
| LAY-06 | Phase 13 | Complete |
| HUB-04 | Phase 14 | Complete |
| HUB-05 | Phase 14 | Complete |
