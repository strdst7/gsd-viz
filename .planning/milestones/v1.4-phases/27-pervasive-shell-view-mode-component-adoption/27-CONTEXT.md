# Phase 27: Pervasive Shell & View-Mode Component Adoption — Context & Decisions

## Architectural Vision
Systematically integrate the morphological primitives developed in Phase 25 across the entire application shell, eliminating legacy theme-specific conditionals (`if (theme.startsWith('wipeout'))`) and implementing the decoupled visual shell pattern across application dialogs.

## Key Decisions & Implementation Boundaries

### 1. ViewModeTabs Refactoring (REQ-SHL-01)
- **Replace Split Renderers**: Remove the dual `if (isGeometric)` vs standard branch.
- **Unified PolygonTab Adoption**: Map all 11 view mode tabs (`fleet`, `graph`, `3d`, `macro`, `flight`, `grid`, `kanban`, `gantt`, `workload`, `tree`, `list`) to `<PolygonTab>`.
- **Theme-Adaptive**: `PolygonTab` automatically queries `getThemeGeometry(activeTheme)` to apply 45° cuts in chamfered themes (`wipeout*`), precision square borders in technical/CAD themes (`blueprint_cad`), and soft rounded corners in standard themes (`classic_dark`, `dracula`, `nord`, etc.).
- **Zero-CLS**: Maintain strict `h-8` bounding height and `min-w-max` scrollable container.

### 2. PlanInspectorDrawer & BottomTelemetryBar Adoption (REQ-SHL-02)
- **PlanInspectorDrawer**:
  - Adopt `<ChamferCard>` for the status & health gauge cluster and task telemetry sections.
  - Adopt `<HudFrame>` corner brackets and monospace telemetry stamps (`VESSEL // TELEMETRY HUD`).
  - Eliminate hardcoded wipeout theme branches in favor of design system CSS custom properties.
- **BottomTelemetryBar**:
  - Adopt `<HudFrame>` corner bracket accents and clean monospace telemetry clusters.
  - Wire audio synthesizer toggle with `<MechanicalToggle size="sm">` or synced tactile feedback.
  - Preserve `h-10 min-h-[40px] max-h-10` invariant spatial layout envelope.

### 3. Decoupled Visual Shell Pattern for Modals (REQ-SHL-03)
- **Problem**: Direct `clip-path` on containers with dropdown menus, tooltips, or popovers clips floating elements that extend beyond the container bounds.
- **Solution**: The Decoupled Visual Shell pattern.
  - Outer container: `relative z-50 flex flex-col` handling modal position, sizing, accessibility (`role="dialog"`), and non-clipping overflow for popovers.
  - Background shell: `<div className="absolute inset-0 pointer-events-none z-0">` with `<ChamferCard>` or polygon cut geometry and border.
  - Inner content: `<div className="relative z-10 flex flex-col flex-1 overflow-hidden">` handling internal scrolling and form interactions.
- **Target Modals**:
  - `HealthStationModal.tsx`
  - `CommandPalette.tsx`
  - `CreatePhaseModal.tsx`
