# Phase 10 — Validation Strategy

## Overview

Phase 10 delivers brand asset normalization (SVG marks, `<BrandIcon />`, header integration, favicon) and the foundational geometric theme engine tokens with Wipeout registration. This document maps every phase requirement to automated commands and automated test suites ensuring zero regressions across all 5 existing themes and proper verification of new capabilities.

---

## Requirements to Verification Matrix

| Requirement | Description | Test Type | Automated Verification Command |
|-------------|-------------|-----------|--------------------------------|
| **BRD-01** | Clean and optimize SVG brand assets (`gsd-viz_icon_mark.svg` 512x512, `gsd-viz_lockup.svg` 280x48, 0 transform matrices) | Unit / Snapshot | `node --import tsx --test packages/web/test/brand-icon.test.ts` |
| **BRD-02** | Embed brand mark into Header, configure `/favicon.svg`, render `<BrandIcon />` | Component / Unit | `node --import tsx --test packages/web/test/brand-icon.test.ts` |
| **THM-01** | Structural geometric CSS tokens & HUD utility classes (`--theme-clip-cut`, `.hud-box`, `.hud-brackets`, `.tech-border-corners`, `.tech-grid-bg`, `.dot-matrix`) | CSS / DOM Unit | `node --import tsx --test packages/web/test/theme-engine.test.ts` |
| **THM-02** | Theme registry support for pluggable geometric definitions and cut-boxes | Unit / Typecheck | `node --import tsx --test packages/web/test/theme-engine.test.ts` |
| **THM-03** | Dynamic theme switching with instant CSS re-binding & non-regression | Integration / Unit | `node --import tsx --test packages/web/test/theme-engine.test.ts` |

---

## Validation Architecture

### 1. Test Harness Setup
- Uses native Node.js test runner with `tsx` TypeScript execution:
  `node --import tsx --test <test-file>`
- Full test pass across the workspace:
  `npm --prefix packages/web test`

### 2. Test Specifications

#### A. Brand Icon Suite (`packages/web/test/brand-icon.test.ts`)
- Asserts `brand/gsd-viz_icon_mark.svg` exists, has `viewBox="0 0 512 512"`, contains no `matrix(` transforms, and contains all 7 color polygon facets.
- Asserts `brand/gsd-viz_lockup.svg` exists, has `viewBox="0 0 280 48"`, contains `://GSD-VIZ`, and uses `currentColor`.
- Asserts `packages/web/public/favicon.svg` exists and matches normalized mark.
- Asserts `<BrandIcon variant="mark" size={32} />` renders valid SVG markup with correct width/height.
- Asserts `Header.tsx` imports `<BrandIcon />` and replaces raw text placeholder.

#### B. Theme Engine Suite (`packages/web/test/theme-engine.test.ts`)
- Asserts `THEMES` array contains 6 themes including `wipeout`.
- Asserts `isValidTheme('wipeout')` returns true.
- Asserts all 5 existing themes (`obsidian`, `cyberpunk`, `blueprint`, `paper`, `terminal`) retain their default properties with zero regressions.
- Asserts `wipeout` definition carries correct preview colors (`#ff001e`, `#0b0c10`, `#e6e9ed`).
- Asserts `index.css` defines baseline structural variables on `:root` and overrides on `[data-theme="wipeout"]`.

---

## Manual Verification Sanity Check
- Run `npm --prefix packages/web dev` and open in browser:
  1. Inspect header: verify crisp GSD-VIZ SVG mark renders without pixelation or distortion.
  2. Inspect favicon: verify browser tab displays the custom GSD-VIZ emblem.
  3. Open Theme Selector: select `Wipeout` — verify background switches to light-gray `#f7f9fb`, primary accents to vibrant red `#ff001e`, and fonts render using Rajdhani.
  4. Select `Cyberpunk`, `Blueprint`, `Obsidian`, `Paper`, and `Terminal`: verify each displays without broken layout or unstyled elements.
