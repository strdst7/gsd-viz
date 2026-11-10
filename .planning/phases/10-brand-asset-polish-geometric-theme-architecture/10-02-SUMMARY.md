---
phase: 10-brand-asset-polish-geometric-theme-architecture
plan: 02
subsystem: ui-theming
tags:
  - themes
  - wipeout
  - css-geometry
  - fonts
  - hud-utilities
status: complete
requires:
  - 10-01
provides:
  - geometric-css-tokens
  - hud-utilities
  - wipeout-theme-engine
affects:
  - packages/web/src/index.css
  - packages/web/src/components/theme/theme-types.ts
  - packages/web/index.html
  - packages/web/test/theme-engine.test.ts
tech-stack:
  added:
    - Google Fonts (Barlow Condensed, Rajdhani, Share Tech Mono)
  patterns:
    - Theme-reactive structural CSS tokens (--theme-clip-cut, --theme-corner-radius, --theme-bracket-display)
    - Reusable HUD utility classes (.hud-box, .hud-brackets, .tech-border-corners, .tech-grid-bg, .dot-matrix)
    - Chamfered polygon geometry with zero regression on standard themes
key-files:
  created: []
  modified:
    - packages/web/src/index.css
    - packages/web/src/components/theme/theme-types.ts
    - packages/web/index.html
    - packages/web/test/theme-engine.test.ts
decisions:
  - "Default :root structural properties (--theme-clip-cut: none, --theme-corner-radius: 0.5rem, --theme-bracket-display: none) ensure existing themes maintain standard rounding without regression"
  - "Wipeout theme uses polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%) for authentic AG-racing chamfered corners"
  - "Google Fonts preconnect and stylesheet link injected in index.html with font fallback stacks defined in CSS variables"
metrics:
  duration: 4m
  completed_date: "2026-11-10T18:13:00Z"
actuals:
  tokens: 3427
  tasks: 2
  commits: 2
plan_head_before: 3a2872f972d9b8441486c7bb7a4ab7b999947092
plan_head_after: 601932215818f134f3ddf0aac34c07d6319d3d74
---

# Phase 10 Plan 02: Geometric Theme Architecture & Wipeout Engine Summary

Expanded styling engine from color variables to structural geometric tokens (clip paths, corner brackets, technical patterns, and font stacks), registered the Wipeout theme in the theme engine, injected Google Fonts into index.html, and verified zero regression across existing standard themes.

## Key Changes

1. **Structural Geometric CSS Custom Properties & Fallbacks (`packages/web/src/index.css`)**:
   - Added baseline tokens under `:root`: `--theme-clip-cut: none;`, `--theme-corner-radius: 0.5rem;`, `--theme-bracket-display: none;`, `--theme-border-style: solid;`, `--theme-border-width: 1px;`, `--theme-border-color: var(--border-subtle);` along with default font stacks.
   - Added 5 structural HUD utility classes:
     - `.hud-box`: applies clip path, radius, and border variables.
     - `.hud-brackets`: renders top-left and bottom-right 8x8px technical corner bracket lines via `::before` and `::after` pseudo-elements.
     - `.tech-border-corners`: renders technical corner characters (`┌` and `┘`).
     - `.tech-grid-bg`: 14px subtle dot matrix background pattern using `radial-gradient(var(--border-subtle) 1px, transparent 1px)`.
     - `.dot-matrix`: 5px high-density dot matrix pattern using `radial-gradient(var(--accent-primary) 1.5px, transparent 1.5px)`.
   - Added `[data-theme="wipeout"]` definition with chamfered clip-cut polygon, active corner brackets, high-contrast red/black/light-gray palette (`#ff001e`, `#0b0c10`, `#f5f6f9`), and font stacks.

2. **Theme Engine Registration & Types (`packages/web/src/components/theme/theme-types.ts`)**:
   - Extended `AppTheme` union to include `'wipeout'`.
   - Updated `ThemeDefinition` interface to support optional structural attributes: `geometry?: 'standard' | 'chamfered' | 'technical'`, `fontHeadline`, `fontBody`, `fontMono`.
   - Added Wipeout definition to `THEMES` array with `#f5f6f9` canvas preview, `#ff001e` accent color, `#ffffff` surface, and `geometry: 'chamfered'`.
   - Included `'wipeout'` in `VALID_THEMES` set for strict runtime validation.

3. **Google Fonts Typography (`packages/web/index.html`)**:
   - Injected preconnect links for `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (crossorigin).
   - Injected stylesheet link for `Barlow Condensed:wght@400;600;800;900`, `Rajdhani:wght@500;600;700;800`, and `Share Tech Mono`.

4. **Comprehensive Test Suite & Non-Regression Verification (`packages/web/test/theme-engine.test.ts`)**:
   - Updated theme count assertions from 5 to 6 themes.
   - Added validation and store persistence assertions for `'wipeout'`.
   - Added test assertions verifying baseline geometric custom properties and 5 HUD utility classes in `index.css`.
   - Added test assertions verifying Google Fonts link in `index.html`.
   - All 92 web test suite tests pass cleanly without regression.

## Deviations from Plan

None - plan executed exactly as written.

## Threat Flags

None - all user theme inputs remain strictly whitelisted via `VALID_THEMES` set (T-10-03 mitigation) and external Google Fonts loaded over HTTPS (T-10-04 mitigation).

## Self-Check: PASSED

- Created files: All modified files exist and are verified.
- Commits exist: `eaf8daa` and `6019322` verified in git history.
- Verification tests: `npm --prefix packages/web test` passes (92/92 tests).
