# Phase 39: Modular Graph Plugin Architecture & Error Boundaries — Context & Decisions

## Overview
Phase 39 decouples graph renderers (React Flow 2D Plan, AntV G6 Macro DAG, Three.js 3D Cosmos) into hot-swappable plugins with isolated lifecycles and dedicated error boundaries. It eliminates monolithic graph couplings from `MasterLayout.tsx` and `ViewModeTabs.tsx`.

## User & Architecture Decisions

### 1. View Registry Architecture
- **Decision:** **Dynamic View Registry**.
- Graph tabs, icons, and canvas components are registered into a central `GraphPluginRegistry`.
- `ViewModeTabs.tsx` dynamically iterates over registered graph plugins. If an active plugin is unmounted or empty, it falls back gracefully to the primary graph view (`graph`).

### 2. Error Boundary Behavior
- **Decision:** **Inline Telemetry Recovery Card**.
- When a graph encounters a WebGL context loss, memory issue, or runtime render exception, `GraphPluginErrorBoundary` catches it locally.
- Renders an authentic themed diagnostic frame with error details, stack trace summary, and a "REINITIALIZE RENDERER" button without crashing the shell, sidebars, or header.

### 3. Interface Contract (`IGraphPlugin`)
- Each plugin provides:
  - `id: string` (e.g. `'graph'`, `'macro'`, `'cosmos'`)
  - `label: string`
  - `icon: LucideIcon`
  - `component: React.ComponentType<GraphPluginProps>`
  - `order?: number`
  - Optional `viewportDriverFactory?: (instance: any) => IViewportDriver`
  - Optional `minimapSupported?: boolean`

## Requirements Mapping
- **REQ-PLUG-01**: Define `IGraphPlugin` interface and supporting types.
- **REQ-PLUG-02**: Implement `GraphPluginRegistry` with registration, discovery, and query methods.
- **REQ-PLUG-03**: Implement `GraphPluginErrorBoundary` with themed recovery HUD.
- **REQ-PLUG-04**: Decouple `MasterLayout.tsx` and `ViewModeTabs.tsx` to source graph tabs dynamically from `GraphPluginRegistry`.
- **REQ-PLUG-05**: Register 2D Plan Graph (`GraphCanvas`), Macro DAG (`MacroGraphCanvas`), and 3D Cosmos (`SpatialUniverseView`) into the registry as decoupled plugins.
