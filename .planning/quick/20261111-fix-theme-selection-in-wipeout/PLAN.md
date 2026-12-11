---
id: fix-theme-selection-in-wipeout
type: quick
title: "Fix Theme Selection Dropdown in Wipeout TopBar and Global Header"
created: 2026-11-11
status: in-progress
---

# Quick Plan: Fix Theme Selection in Wipeout & Global Views

## Problem
In `WipeoutLayout`, `WipeoutTopBar` rendered a static non-interactive badge `<div>` for `THEME: WIPEOUT LIGHT / DARK` instead of mounting `<ThemeSelector />`. As a result, when in Wipeout mode, users clicking the theme badge cannot open or select other themes. Furthermore, ThemeSelector needs to style cleanly within both Wipeout (light and dark) and standard layouts with proper popover positioning and contrast.

## Tasks
1. Import and mount `ThemeSelector` into `WipeoutTopBar.tsx`, replacing or wrapping the static badge with an interactive selector or mounting `ThemeSelector` directly styled for telemetry.
2. Verify `ThemeSelector.tsx` handles click events, popovers, styling, and z-index so clicking any theme calls `setTheme(id)` and updates the store & DOM cleanly.
3. Test with `npm --prefix packages/web run test` and `npm --prefix packages/web run build`.
