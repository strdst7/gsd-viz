---
phase: 15-wipeout-dual-mode-light-dark-theming
plan: 01
status: completed
date: 2026-11-11
requirements:
  - THM-04
  - THM-05
---

# Summary: Phase 15-01 Dual-Mode Wipeout Theme Architecture (Light & Dark)

## 1. Overview
Successfully implemented the dual-mode Wipeout AG-Racing theme architecture:
1. Renamed existing light theme to `wipeout_light` while preserving `wipeout` alias for full backwards compatibility across stored user preferences and tests.
2. Implemented `wipeout_dark`: an inverted, high-contrast stealth theme with pitch-black canvas (`#0b0c10`), dark gunmetal elevated surfaces (`#12141a`), 2px pure white borders (`#ffffff`), pure crisp white text (`#ffffff`), and high-visibility racing red accents (`#ff001e`).
3. Refactored all Wipeout layout shells (`WipeoutLayout`, `WipeoutTopBar`, `WipeoutNavBars`, `WipeoutLeftSidebar`, `WipeoutVesselHud`, `WipeoutBottomBar`, `WipeoutTelemetryCluster`) and specialized view components (`FleetOverview`, `FleetProjectCard`, `ProjectTreeView`, `WorkloadMatrix`, `DrawerHeader`, `MarkdownDrawer`, `MarkdownRenderer`, `TableOfContents`) to adapt seamlessly to both light and dark Wipeout variants.
4. Expanded `THEME_GUIDELINE.md` with Section 6 documenting dual-mode architectural rules, geometric preservation, and color inversion standards.

## 2. Key Changes & Verified Components
- **`theme-types.ts`:**
  - Registered `wipeout_light` and `wipeout_dark` in `AppTheme`, `THEMES` list, and `VALID_THEMES` set.
- **`index.css`:**
  - Added CSS custom property tokens for `[data-theme="wipeout_dark"]`.
  - Scoped `.markdown-body` inverted rules for `[data-theme="wipeout_dark"]`.
- **Layout Shells & Components:**
  - `WipeoutLayout`: Dynamically switches root background, text color, and `data-theme` attribute between `wipeout_light` and `wipeout_dark`.
  - `WipeoutTopBar`: Renders dark header, white borders, inverted sound and theme badges (`WIPEOUT DARK` vs `WIPEOUT LIGHT`).
  - `WipeoutNavBars`: Inverts secondary filter sub-bar, pills container, and telemetry readouts.
  - `WipeoutLeftSidebar`: Inverts milestone switcher, phase list cards, and runtime health card.
  - `WipeoutVesselHud`: Inverts plan telemetry card, HUD vector display, progress gauges, and action buttons.
  - `WipeoutBottomBar`: Inverts controller hotkey strip, keyboard badges, and telemetry indicators.
  - `WipeoutTelemetryCluster`: Inverts 3 KPI cards, phase execution matrix, and table row items.
  - `FleetOverview` & `FleetProjectCard`: Invert workspace KPI cards, filter pills, and sector cards.
  - `ProjectTreeView`: Inverts all 4 levels (milestones, phases, plans, tasks) with high-contrast text and borders.
  - `WorkloadMatrix`: Dual-mode heatmap colors (`getHeatmapBgClass`), table headers, cells, and drill-down detail panel.
  - `MarkdownDrawer`, `DrawerHeader`, `MarkdownRenderer`, `TableOfContents`: Pure white text, dark surfaces, white borders, and high-contrast table/code block styling in dark mode.
- **`THEME_GUIDELINE.md`:**
  - Added Section 6: Dual-Mode Theme Family Specifications detailing token values and master rules.
- **Verification:**
  - Production build compiled cleanly with zero errors (`tsc -b && vite build`).
  - Test suite ran with 100% pass rate (120/120 tests passed across 35 test suites).
