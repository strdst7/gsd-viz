# Phase 13 — Validation Strategy: Wipeout Telemetry Layout Shell & Views

## Overview
Phase 13 delivers the full Wipeout Enterprise telemetry layout shell and views (`LAY-01` through `LAY-06`), assembling Top Bar, Primary/Secondary Menu Bars, Left Sidebar, Middle Telemetry Workspace, Pop-out Right HUD, and Bottom Status Bar. This document defines the automated verification tests and commands.

---

## Requirements to Verification Matrix

| Requirement | Description | Test Type | Automated Verification Command |
|---|---|---|---|
| **LAY-01** | Top Bar: Project title, `://gsd_viz` indicator with brand SVG mark, view title, release badge, SSE latency chip, theme cluster badge, and notifications/sound toggle | Component / DOM | `node --import tsx --test packages/web/test/wipeout-layout.test.ts` |
| **LAY-02** | Primary & Secondary Menu Bars: Navigation items (`FLEET OVERVIEW`, `2D GRAPH`, `3D UNIVERSE`, etc.) and contextual sub-bar | Component / Unit | `node --import tsx --test packages/web/test/wipeout-layout.test.ts` |
| **LAY-03** | Left Sidebar: Enterprise Modules (phases list with status chips), Speed Class (milestone progress & details), and Runtime Health telemetry | Component / State | `node --import tsx --test packages/web/test/wipeout-layout.test.ts` |
| **LAY-04** | Middle Area Telemetry Cluster: Objective Speed (plans with dotted meters), Pass Bonus (tasks checklist), Acceleration Pads (dashed phase meter), and Event Directive feed | Component / Unit | `node --import tsx --test packages/web/test/wipeout-layout.test.ts` |
| **LAY-05** | Pop-out Right Sidebar: Vessel Telemetry HUD (node/plan inspector, plan metadata, AST markdown preview, and sidecar annotations) | Component / Integration | `node --import tsx --test packages/web/test/wipeout-layout.test.ts` |
| **LAY-06** | Bottom Telemetry Status Bar: Industrial telemetry strip with file watcher events counter, latency ping, and hotkey quick-legend | Component / Unit | `node --import tsx --test packages/web/test/wipeout-layout.test.ts` |

---

## Validation Architecture
- Test file: `packages/web/test/wipeout-layout.test.ts`
- Automated pass across workspace: `npm --prefix packages/web test`
- Workspace build: `npm --prefix packages/web run build`
