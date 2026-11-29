# Phase 42: Theme Invariant Automated Scanner & AST Verification Suite — Context & Decisions

## Overview
Phase 42 establishes an automated regression guard (`packages/web/test/theme-invariants.test.ts`) that scans shell components (`Sidebar.tsx`, `PlanInspectorDrawer.tsx`, `Header.tsx`, `BottomTelemetryBar.tsx`) to guarantee that no un-tokenized Tailwind radius (`rounded-*`) or unthemed color classes leak into the UI.

## Invariant Rules
1. `Sidebar.tsx` and `PlanInspectorDrawer.tsx` must contain 0 occurrences of hardcoded `rounded`, `rounded-md`, `rounded-lg`.
2. All corner radii must derive from `var(--theme-corner-radius)` or `var(--geo-radius)`.
3. All custom geometric angles must derive from `var(--theme-clip-cut)` or polymorphic primitives (`ChamferCard`, `PolygonTab`, `HudFrame`).
