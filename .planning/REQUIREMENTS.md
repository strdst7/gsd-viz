# Milestone Requirements: v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine

## Overview

Milestone v2.0 elevates `gsd-viz` to a resilient, modular architecture. It decouples graph engines into hot-swappable plugins with isolated lifecycles and error boundaries, overhauls the Macro DAG with synthetic topology and rich phase cards, seals every theme and morphology gap across the application shell with strict invariant enforcement, and adds intuitive multi-touch viewport navigation.

---

## Functional Requirements

### Track 1: Pluggable Graph Micro-Architecture (PLUG)

- **REQ-PLUG-01**: Define an extensible `IGraphPlugin` interface specifying graph metadata (id, label, icon), component renderer, viewport driver factory, layout options, and lifecycle hooks (`mount`, `unmount`).
- **REQ-PLUG-02**: Implement a central `GraphPluginRegistry` allowing dynamic registration, unregistration, and query of graph renderers.
- **REQ-PLUG-03**: Wrap every graph plugin in a dedicated `GraphPluginErrorBoundary` so renderer failures or WebGL context losses in one graph display an in-situ recovery UI without breaking the shell or navigation tabs.
- **REQ-PLUG-04**: Decouple `MasterLayout.tsx` and `ViewModeTabs.tsx` from hardcoded graph imports; tabs and canvas views must render dynamically from the registered graph plugin catalog.
- **REQ-PLUG-05**: Adapt existing 2D Plan Graph (`@xyflow/react`), Macro DAG (`@antv/g6`), and 3D Cosmos (`three`) as isolated plugins complying with `IGraphPlugin`.

### Track 2: Macro DAG Topology & Visual Realization (MDAG)

- **REQ-MDAG-01**: Implement **implicit topological edge synthesis** in `g6-adapter.ts`: when plans lack explicit `depends_on` targets, automatically synthesize phase-to-phase sequence edges and milestone wave dependency corridors so 0-edge graphs form connected hierarchical flows.
- **REQ-MDAG-02**: Redesign G6 node cards from tiny circular dots into high-information, thematic card nodes displaying phase/plan badges, completion percentages, wave identifiers, and status glows.
- **REQ-MDAG-03**: Redesign G6 combo/milestone containers to provide visual boundaries with themed borders and title badges that adapt to active morphology tokens (`data-geometry`).
- **REQ-MDAG-04**: Enhance Macro layout options (`dagre`, `concentric`, `force`) with proper hierarchical rank separation, preventing node overlaps and vertically squished layout columns.

### Track 3: Universal Theme & Morphology Invariant Engine (THEME)

- **REQ-THEME-01**: **Left Sidebar Geometry Purge**: Replace all hardcoded Tailwind radius classes (`rounded-md`, `rounded-lg`, `rounded`, etc.) in `Sidebar.tsx` with `--theme-corner-radius` and morphological primitives (`ChamferCard`, `PolygonTab`) respecting active `data-geometry`.
- **REQ-THEME-02**: **Right Telemetry & Markdown Drawers Theme Purge**: Eliminate all hardcoded blue utility classes (`bg-blue-950`, `border-blue-800`, `text-blue-400`, etc.) in `PlanInspectorDrawer.tsx`, `MarkdownDrawer.tsx`, and `DrawerHeader.tsx`, replacing them with theme tokens (`--accent-primary`, `--bg-surface`, `--border-subtle`).
- **REQ-THEME-03**: **Universal Typography Cascade**: Ensure `--theme-font-headline` and `--theme-font-body` apply across all shell components, sidebar titles, drawer headers, card labels, and status badges, honoring theme fonts (e.g. Space Grotesk, Geist, Cinzel, JetBrains Mono).
- **REQ-THEME-04**: **Theme Invariant Test Scanner**: Implement an automated AST/grep test (`test/theme-invariants.test.ts`) that asserts zero forbidden hardcoded Tailwind rounded or color utilities exist in shell layouts and components.

### Track 4: Multi-Touch & Mobile Viewport Navigation (TOUCH)

- **REQ-TOUCH-01**: Add multi-touch pinch-to-zoom and two-finger pan gesture handling to the universal minimap viewfinder.
- **REQ-TOUCH-02**: Integrate touch gesture events with `IViewportDriver` so mobile/tablet users experience fluid camera navigation across both 2D Plan Graph and Macro DAG.
- **REQ-TOUCH-03**: Implement responsive mobile drawer behavior ensuring telemetry inspectors and sidebars can be smoothly collapsed, expanded, and dragged on touch screens.

---

## Non-Functional Requirements & Performance

- **PERF-01**: Macro DAG rendering with 300+ synthetic nodes must complete initial layout and paint within 350ms.
- **PERF-02**: Adding or unregistering a graph plugin must have zero overhead or memory leaks upon view switching.
- **PERF-03**: Theme switching must maintain 0ms layout shift (CLS < 0.01) across all shell surfaces.
- **TEST-01**: Automated theme invariant test must pass 100% with 0 violations across all components in `packages/web/src/components/layout/` and `packages/web/src/components/drawer/`.
