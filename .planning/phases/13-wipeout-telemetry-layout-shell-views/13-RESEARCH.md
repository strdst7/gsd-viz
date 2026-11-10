# Phase 13: Wipeout Telemetry Layout Shell & Views - Research
**Researched:** 2026-11-11
**Domain:** Wipeout AG-Racing Telemetry Layout Shell, Multi-View Orchestration, Component Architecture, Web Audio HUD SFX
**Confidence:** HIGH

## Summary

Phase 13 establishes the production Wipeout Enterprise Telemetry layout shell and multi-view orchestration system for `gsd-viz`, directly implementing requirements `LAY-01` through `LAY-06`. In Phases 10 & 11, the core design tokens, vector branding assets (`BrandIcon`), CSS geometry classes (`.wo-cut-box`, `.hud-brackets`, `.tech-border-corners`, `.dot-matrix`), UI primitives (`WipeoutCutBox`, `HudBrackets`, `TechBorderCorners`, `DottedMeter`, `DashedProgressBar`), and procedural Web Audio synthesizer (`telemetry-sound.ts`) were built and verified with 100% test coverage.

This phase bridges these primitives into a cohesive, production-grade layout shell (`WipeoutLayout.tsx`) activated seamlessly when `activeTheme === 'wipeout'` in `packages/web/src/App.tsx`. The shell precisely replicates the structural proportions, chamfered tabs, high-contrast monospace metadata, interactive left sidebar, middle telemetry metrics cluster, collapsible right vessel HUD inspector, and bottom controller status bar from `sample_themes/wipeout_enterprise_dashboard.html`, while faithfully embedding all real-time GSD visualizer data and supporting view switching across 2D Graph, 3D Universe, Macro DAG, Kanban, Gantt, and Analytics.

**Primary recommendation:** Build `WipeoutLayout.tsx` and modular subcomponents in `packages/web/src/components/wipeout/layout/` (`WipeoutTopBar.tsx`, `WipeoutNavBars.tsx`, `WipeoutLeftSidebar.tsx`, `WipeoutMiddleCluster.tsx`, `WipeoutRightHud.tsx`, `WipeoutBottomBar.tsx`). In `App.tsx`, conditionally render `WipeoutLayout` when `activeTheme === 'wipeout'` and the standard layout otherwise, ensuring full state parity (phase selection, drawer state, document paths, command palette, and view mode persistence).

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| **Theme-Conditional Layout Mounting** (`App.tsx`) | Client App Root | Store (`project-store`) | `App.tsx` reads `activeTheme` from `useProjectStore` and renders `WipeoutLayout` or standard layout without remounting stores or SSE listeners. |
| **Top Telemetry Header** (`LAY-01`) | Client Layout Component | `BrandIcon`, `AlertsCenter` | Renders `NEXUS//ENTERPRISE` project label, `://gsd_viz` protocol indicator, active view title, release badge, SSE latency badge, theme cluster indicator, and sound/alert controls. |
| **Primary & Secondary Navigation** (`LAY-02`) | Client Layout Component | `ViewModeTabs`, `telemetry-sound` | Primary bar switches views (`2D GRAPH`, `3D UNIVERSE`, etc.) with `.wo-cut-box` tabs; Secondary bar manages filters (`WAVES`, `STATUS`, `ALL UNITS`). |
| **Left Sidebar Modules & Health** (`LAY-03`) | Client Layout Component | Store (`project-store`) | Displays interactive Enterprise Modules (Phases list with status pills), Speed Class (Milestone progress & plan completion), and Runtime Health (SSE pulse & anomaly count). |
| **Middle Telemetry Cluster** (`LAY-04`) | Client Layout Component | Wipeout Primitives, Views | In default view, renders Objective Speed (`DottedMeter`), Pass Bonus Rating (task status), Acceleration Pads (`DashedProgressBar`), and 2048 Directive. When view mode is graph/kanban/etc., renders active view within Wipeout frame. |
| **Right Vessel Telemetry HUD** (`LAY-05`) | Client Layout Component | `MarkdownDrawer`, Collaboration | Collapsible side HUD displaying vessel telemetry graphic, selected plan/node inspector, AST preview, and team annotations. |
| **Bottom Telemetry Status Strip** (`LAY-06`) | Client Layout Component | Hotkey Engine, SSE metrics | Industrial status bar showing event packet count, SSE latency, auto-sync frequency, and controller shortcut legend (`[ESC] Recenter`, `[/] Search`, `[TAB] HUD`, `[M] Mute`). |
| **Interactive Telemetry SFX** | Web Audio API | `telemetry-sound.ts` | Micro-audio cues triggered on menu clicks, hover, phase selection, and drawer toggle, with zero external asset payload. |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `react` / `react-dom` | `^19.0.0` | UI Component Framework | Core application framework used across `@gsd-viz/web`. |
| `zustand` | `^5.0.3` | Global State Management | Central source of truth for project snapshot, theme, active phase, and drawer state. |
| `tailwindcss` | `^4.0.9` | Utility Styling Engine | Tailwind v4 configured in `packages/web` with Wipeout design tokens. |
| `lucide-react` | `^0.477.0` | Iconography | Standard icon set; complements custom SVG vector assets. |

### Supporting (In-Repo Primitives)
| Component / Utility | Location | Purpose |
|---------------------|----------|---------|
| `BrandIcon` | `packages/web/src/components/brand/BrandIcon.tsx` | Cleaned GSD-Viz brand SVG mark for protocol indicator (`LAY-01`). |
| `WipeoutCutBox` | `packages/web/src/components/wipeout/WipeoutCutBox.tsx` | Chamfered polygon clip-path box for navigation tabs and modules. |
| `HudBrackets` | `packages/web/src/components/wipeout/HudBrackets.tsx` | 8x8px technical corner bracket lines for telemetry cards. |
| `TechBorderCorners` | `packages/web/src/components/wipeout/TechBorderCorners.tsx` | Monospace `┌` and `┘` corner tick characters. |
| `DottedMeter` | `packages/web/src/components/wipeout/DottedMeter.tsx` | Dot-matrix progress indicator for plan speed and completion. |
| `DashedProgressBar` | `packages/web/src/components/wipeout/DashedProgressBar.tsx` | Segmented mechanical dash progress bar for acceleration pads. |
| `telemetry-sound` | `packages/web/src/components/wipeout/telemetry-sound.ts` | Web Audio API synthesizer for zero-latency audio cues. |

---

## Architectural Breakdown & Markup Extraction

Detailed analysis of `sample_themes/wipeout_enterprise_dashboard.html`:

### 1. Top Bar (`LAY-01`)
- **Container**: `<header class="w-full bg-white border-b-2 border-black sticky top-0 z-40">`
- **Inner Flexbox**: `max-w-[1720px] mx-auto px-4 md:px-8 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3`
- **Brand & Screen Breadcrumbs**:
  - Left group: Chamfer tag icon box (`w-7 h-7 bg-black text-white flex items-center justify-center font-bold tracking-tighter text-xs`) or `<BrandIcon variant="mark" size={24} />`.
  - Leading title: `A·G·R·C PROTOCOL` / `://gsd_viz` in `text-[10px] tracking-widest uppercase font-mono-tech text-gray-500 font-bold`.
  - Project Title: `NEXUS//ENTERPRISE` (or project name from snapshot) in `font-condensed font-black text-xl tracking-wider text-black`.
  - Vertical Separator: `h-6 w-[2px] bg-gray-300 hidden sm:block`.
  - Screen Signature:
    - Release sub-label: `SYSTEM CONSOLE • RELEASE v1.1` with `w-2 h-2 bg-black inline-block`.
    - Pill Symbol + Title: `<span class="inline-block w-3.5 h-6 bg-black rounded-r-full mr-1.5"></span>` + `<h1 class="text-2xl md:text-3xl font-extrabold tracking-tight uppercase leading-none font-condensed">GLOBAL FLEET TELEMETRY</h1>`.
- **Right Cluster Telemetry**:
  - Node Latency: `hidden lg:flex items-center space-x-2 bg-gray-100 px-3 py-1 rounded border border-gray-300 font-mono-tech text-xs` with ping circle `<span class="w-2 h-2 rounded-full bg-[#ff001e] animate-ping"></span>` and latency read-out (`12.4 ms`).
  - Cluster Badge: `flex items-center space-x-2 bg-black text-white px-3 py-1 rounded font-mono-tech text-xs` displaying `CLUSTER: WIPEOUT // AG-RACING`.
  - SFX Sound Toggle: `<button onClick={toggleSound} class="p-1.5 border border-black rounded hover:bg-black hover:text-white transition-colors">` with speaker icon reflecting `isSoundEnabled()`.
  - Notification Drawer Icon / Alerts trigger: `<AlertsCenter />` styled with Wipeout high-contrast borders.

### 2. Primary & Secondary Navigation Menu Bars (`LAY-02`)
- **Level 1 Menu Bar (Primary)**:
  - `<nav class="bg-black pt-1 px-4 md:px-8 border-t border-neutral-800">`
  - Inner container: `max-w-[1720px] mx-auto flex flex-wrap items-center gap-2 text-white font-condensed font-black tracking-wider text-base md:text-lg`
  - Navigation buttons: Uses `.wo-cut-box` with active state `.active-cut-box` (`bg-[#ff001e] text-white`):
    - `FLEET OVERVIEW` (or Overview Dashboard)
    - `2D GRAPH` (`graph`)
    - `3D UNIVERSE` (`3d`)
    - `MACRO DAG` (`macro`)
    - `KANBAN` (`kanban`)
    - `GANTT` (`gantt`)
    - `ANALYTICS` / `WORKLOAD` (`workload` or grid)
  - Right status annotation: `ml-auto text-xs font-mono-tech text-gray-400 hidden xl:flex items-center space-x-3 pr-2` with `A.G.S PROTOCOL: ACTIVE` and `SPEEDCLASS: FURY 2048`.
- **Level 2 Sub-Nav / View Selector Bar (Secondary)**:
  - `<div class="bg-[#e4e7eb] border-b-2 border-black py-2 px-4 md:px-8">`
  - View Badge with chamfer: `<div class="wo-cut-box bg-black text-white font-condensed font-extrabold px-3 py-1.5 text-sm tracking-wider flex items-center space-x-2">`
  - Secondary Filter Chips: Quick toggles for `ALL WAVES`, `IN PROGRESS`, `CRITICAL PATH`, and `EXPANDED`.
  - Live data packets counter on right: `1,477,729 DATA PACKETS LOGGED | AUTO-SYNC 100Hz`.

### 3. Left Sidebar (`LAY-03`)
- **Container**: `<aside class="md:col-span-3 lg:col-span-2 flex flex-col space-y-4">`
- **Enterprise Modules Card**:
  - `bg-white border-2 border-black p-3.5 shadow-sm relative tech-border-corners`
  - Header: `text-[10px] font-bold font-mono-tech tracking-widest uppercase text-gray-500 mb-2` (`■ ENTERPRISE MODULES`)
  - List of Phase items: Each button is a `WipeoutCutBox` or `.wo-cut-box` displaying `▶ PHASE {num}` and plan count pill `{count}`. Active phase has `.active-cut-box` with red fill and shadow.
- **Speed Class (Milestone) Card**:
  - `bg-white border-2 border-black p-3.5 relative shadow-sm`
  - Header: `■ SPEED CLASS` / `VENOM 2048` (Active milestone name) + `LIVE` status pill.
  - Metrics rows: `GRID NODES: {plansCompleted} / {totalPlans} ONLINE`, `TRANSMISSION: ENCRYPTED`, `WEAPONS: RESTRICTED`.
- **Runtime Health Card**:
  - `bg-[#0b0c10] text-white p-3.5 border-2 border-black relative`
  - Header: `■ RUNTIME HEALTH`
  - Status indicator: Pulsing emerald dot + `ALL SYSTEMS OPERATIONAL` (or Anomaly alert if activeAlerts > 0).
  - Sync pulse reliability: `SYNC PULSE: 99.98% RELIABILITY`.

### 4. Middle Workspace Telemetry Cluster (`LAY-04`)
- **Container**: `<section class="md:col-span-9 lg:col-span-6 flex flex-col space-y-5">`
- **KPI Metrics Grid** (Top 3 Cards):
  1. **Objective Speed**: `■ OBJECTIVE SPEED` with `DottedMeter` showing plan completion velocity, active speed in KPH (calculated from completed tasks/plans).
  2. **Pass Bonus Rating**: `■ PASS BONUS RATING` with circular medal badge `#0d8744` and task completion checklist ratio.
  3. **Acceleration Pads**: `■ ACCELERATION PADS` with `DashedProgressBar` showing discrete execution segments.
- **Main Viewport Slot / Telemetry Directive**:
  - When in default dashboard view: Renders the active Phase's Plans table with Wipeout hover rows (`.wo-row`), team livery indicators, and speed pads counter.
  - When switching tabs (2D Graph, 3D Cosmos, Kanban, Gantt): Renders the selected interactive canvas seamlessly inside the Wipeout viewport frame with high-contrast borders and corner brackets.
- **Event Directive Box**:
  - `bg-[#0b1b2d] text-white p-4 border-2 border-black rounded-sm relative overflow-hidden`
  - Displays live running phase execution directive, current wave, and objective (`PASS TOP 4` / `COMPLETE WAVE 1`).

### 5. Pop-out Right Sidebar (`LAY-05`)
- **Container**: `<aside class="md:col-span-12 lg:col-span-4 flex flex-col space-y-4">`
- **Vessel Telemetry HUD Card**:
  - `bg-white border-2 border-black p-4 relative shadow-sm`
  - Header: `■ VESSEL TELEMETRY HUD` + selected plan/phase title + hex badge number.
  - Craft Graphic / Vector Wireframe: Interactive HUD display with `hud-brackets`, `tech-grid-bg`, target crosshairs, and dynamic SVG craft vector wireframe.
  - Team / Subagent Livery: Displays assigned team/subagent role (e.g. `FEISAR AERO-SPACE`, `AG SYSTEMS`).
  - System Specifications & Gauges: Speed Class, Stability & Handling, Node Throughput, Cluster Integrity (using `.stat-bar-container` and `.stat-bar-fill`).
  - Action Command Buttons: Chamfered action buttons (`ENGAGE BOOST` / `OPEN PLAN DOC`, `DIAGNOSTICS` / `VIEW AST`).
  - Sidecar Team Annotations: Integrates comments & annotations for the selected plan.

### 6. Bottom Telemetry Status Bar (`LAY-06`)
- **Container**: `<footer class="w-full bg-white border-t-2 border-black py-2.5 px-4 md:px-8 text-black z-30">`
- **Inner Flexbox**: `max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-4 font-mono-tech text-xs`
- **Left Cluster**: Live file watcher event count, SSE stream state (`CONNECTED`), latency ping (`12.4 ms`).
- **Center Controller Legend**:
  - `[ESC] Recenter`
  - `[/] Search` (triggers Command Palette)
  - `[TAB] HUD` (toggles right sidebar drawer)
  - `[M] Mute` (toggles Web Audio telemetry cues)
- **Right Actions**: Shoulder button navigation simulation (`L1 / R1 CYCLE VIEW`, `L2 JUMP TO TOP`).

---

## Clean Integration with App.tsx

In `packages/web/src/App.tsx`, the current structure is:
```tsx
<div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans transition-colors duration-150">
  <Header onOpenPalette={() => setIsPaletteOpen(true)} />
  <div className="flex flex-1 overflow-hidden relative">
    <Sidebar />
    <main className="flex-1 flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <PhaseDashboard />
    </main>
    <MarkdownDrawer />
  </div>
  <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
</div>
```

### Seamless Switcher Architecture
When `activeTheme === 'wipeout'`:
1. Render `<WipeoutLayout onOpenPalette={() => setIsPaletteOpen(true)} />`.
2. `WipeoutLayout` wraps the entire viewport in the Wipeout AG-Racing styling (`bg-[#f5f6f9] text-black font-['Rajdhani']`), rendering `WipeoutTopBar`, `WipeoutNavBars`, `WipeoutLeftSidebar`, `WipeoutMiddleCluster`, `WipeoutRightHud`, and `WipeoutBottomBar`.
3. The existing view components (`GraphCanvas`, `SpatialUniverseView`, `MacroGraphCanvas`, `KanbanBoard`, `GanttChart`, `WorkloadMatrix`, `ProjectTreeView`, `ProjectListView`) mount directly within `WipeoutMiddleCluster` when their respective tabs are active.
4. Global hotkeys (`Ctrl+K`, `/`, `Escape`, `Tab`, `m`) remain active globally.
5. All actions (`openDocument`, `selectPhase`, `setTheme`) continue to operate through the central `useProjectStore`.

---

## Sound Integration Triggers

The procedural Web Audio synthesizer in `telemetry-sound.ts` provides:
- `playTelemetrySound('nav')`: Triggered when switching primary or secondary tabs.
- `playTelemetrySound('click')`: Triggered when selecting an Enterprise Module (Phase item) in the left sidebar or table row.
- `playTelemetrySound('hover')`: Triggered on tab or row hover (throttled).
- `playTelemetrySound('alert')`: Triggered when an active anomaly or blocker is clicked.
- `playTelemetrySound('pass')`: Triggered when a plan or task is marked completed or milestone achieved.
- `toggleSound()`: Attached to the audio cue icon in `WipeoutTopBar` and keyboard shortcut `[M]`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Custom Polygon Clipping | Ad-hoc inline CSS clip paths | `.wo-cut-box`, `WipeoutCutBox` | Centralized chamfer polygon geometry with verified hover & active states. |
| Audio File Assets | Heavy MP3 / WAV audio files | `telemetry-sound.ts` (Web Audio API) | 0 kB network payload, zero CORS issues, instant synthesis, no audio asset loading lag. |
| Corner Brackets | Manual absolute nested divs | `HudBrackets`, `TechBorderCorners` | Uses lightweight CSS pseudo-elements `::before` and `::after` with zero extra DOM nodes. |
| Progress Indicators | HTML `<progress>` elements | `DottedMeter`, `DashedProgressBar` | Provides authentic Wipeout dot-matrix and segmented mechanical telemetry bars. |

---

## Common Pitfalls

### Pitfall 1: Breaking Global Stores or Document Drawer
- **Risk:** Building a completely isolated Wipeout layout that fails to bind to `useProjectStore` (`selectedPhaseId`, `isDrawerOpen`, `selectedDocumentPath`).
- **Mitigation:** `WipeoutLayout` must directly consume `useProjectStore` selectors and methods (`selectPhase`, `openDocument`, `closeDrawer`), ensuring that clicking any plan, phase, or AST inspection button opens the existing `MarkdownDrawer` or the integrated `WipeoutRightHud`.

### Pitfall 2: High Z-Index Collisions with Command Palette and Modals
- **Risk:** Wipeout headers (`z-40`, `z-50`) occluding `CommandPalette` (`z-[70]`) or markdown drawer.
- **Mitigation:** Standardize header z-index to `z-30` or `z-40`, keeping `CommandPalette` at `z-[70]` and drawers/modals at `z-50+`.

### Pitfall 3: Audio Autoplay Policy Rejection
- **Risk:** Browser throwing `NotAllowedError: AudioContext was not allowed to start` on load.
- **Mitigation:** Already mitigated in `telemetry-sound.ts` where default `soundEnabled = false`, and `AudioContext` is only instantiated or resumed upon an explicit user interaction (click/toggle).

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js built-in test runner (`node --import tsx --test`) |
| Config file | `packages/web/package.json` test script |
| Quick run command | `cd packages/web && npm test` |
| Full suite command | `cd packages/web && npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| LAY-01 | Top Bar renders project title, protocol, view name, release badge, latency, cluster, audio toggle | unit | `cd packages/web && node --import tsx --test "test/wipeout-layout.test.ts"` | ❌ Wave 0 |
| LAY-02 | Primary & Secondary Menu Bars render chamfered tabs, active highlights, and trigger view/filter change | unit | `cd packages/web && node --import tsx --test "test/wipeout-layout.test.ts"` | ❌ Wave 0 |
| LAY-03 | Left Sidebar renders Enterprise Modules, Speed Class, and Runtime Health with active phase selection | unit | `cd packages/web && node --import tsx --test "test/wipeout-layout.test.ts"` | ❌ Wave 0 |
| LAY-04 | Middle Area Telemetry Cluster renders Objective Speed, Pass Bonus, Acceleration Pads, and hosts views | unit | `cd packages/web && node --import tsx --test "test/wipeout-layout.test.ts"` | ❌ Wave 0 |
| LAY-05 | Pop-out Right Sidebar renders Vessel Telemetry HUD, wireframe graphic, metrics, and plan annotations | unit | `cd packages/web && node --import tsx --test "test/wipeout-layout.test.ts"` | ❌ Wave 0 |
| LAY-06 | Bottom Status Bar renders watcher events, SSE latency, and hotkey legend | unit | `cd packages/web && node --import tsx --test "test/wipeout-layout.test.ts"` | ❌ Wave 0 |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `activeTheme === 'wipeout'` in `App.tsx` is the condition to render `WipeoutLayout` | Integration with App | LOW. Themes are already defined and strictly validated in `theme-types.ts`. |
| A2 | Primary navigation tabs map to the existing `ViewMode` union (`graph`, `3d`, `macro`, `kanban`, `gantt`, etc.) | Navigation & Views | LOW. `ViewModeTabs.tsx` already defines this exact union. |

---

## Open Questions (RESOLVED)

1. **How should the right sidebar interact with the existing MarkdownDrawer?**
   - *Resolution:* `WipeoutRightHud` serves as the primary inline/pop-out telemetry HUD panel on desktop (cols 9-12). When a user clicks "DIAGNOSTICS" or "AST PREVIEW", or presses `[TAB]`, it opens the full document in `MarkdownDrawer`, maintaining 100% compatibility with Markdown editing and sidecar annotations.

2. **Should the audio cue be enabled by default?**
   - *Resolution:* No. In accordance with Web Audio autoplay policies and STRIDE T-11-04, audio defaults to muted/disabled until toggled via the Top Bar speaker button or pressing `[M]`.

3. **How does view switching behave inside the Wipeout Layout?**
   - *Resolution:* When in "Overview" view mode, the Middle Cluster displays the Wipeout telemetry cards and interactive plans table. When switching to `2D GRAPH`, `3D UNIVERSE`, `MACRO DAG`, `KANBAN`, or `GANTT`, the active canvas renders inside the middle container with Wipeout high-contrast framing and HUD brackets.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Verified in `packages/web` codebase.
- Architecture & Layout: HIGH - Extracted verbatim from `sample_themes/wipeout_enterprise_dashboard.html`.
- Test infrastructure: HIGH - Verified passing 107/107 tests in `packages/web`.

**Research date:** 2026-11-11
**Valid until:** 2026-12-31
