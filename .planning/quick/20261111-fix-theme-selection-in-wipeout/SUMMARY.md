---
id: fix-theme-selection-in-wipeout
type: quick
title: "Fix Theme Selection Dropdown in Wipeout TopBar and Global Header"
created: 2026-11-11
completed: 2026-11-11
status: complete
---

# Quick Task Summary: Fix Theme Selection Dropdown

## Problem
In the Wipeout AG-racing layout shell, the top bar rendered a static `<div>` displaying `THEME: WIPEOUT LIGHT / DARK` instead of mounting the interactive `ThemeSelector`. Clicking on the theme element did nothing because there was no click handler or interactive selector mounted.

## Solution
1. Enhanced `ThemeSelector.tsx`:
   - Added support for both standard mode and Wipeout telemetry mode (`variant="wipeout"`).
   - In Wipeout mode, rendered an authentic chamfered HUD telemetry trigger with `THEME: <NAME>` in `#ff001e` bold monospace, a dropdown chevron indicator, and click/nav audio telemetry effects.
   - Styled the theme dropdown popover with high contrast (`z-[70]`, solid backgrounds, high-contrast borders: 2px white border on dark, 2px black border on light) and clear item selections.
2. Updated `WipeoutTopBar.tsx`:
   - Replaced static theme `<div>` badge with `<ThemeSelector variant="wipeout" />`.
   - Also hardened alerts bell icon borders for both dark (`border-neutral-600`) and light (`border-black`) modes.
3. Verified:
   - Production Vite build (`npm --prefix packages/web run build`) passed with exit code 0.
   - Test suite (`npm --prefix packages/web run test`) passed 100% (120/120 tests passed, 35/35 suites).
