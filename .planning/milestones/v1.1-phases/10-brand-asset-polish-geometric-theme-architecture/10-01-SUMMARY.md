---
phase: 10-brand-asset-polish-geometric-theme-architecture
plan: 01
subsystem: brand-ui
tags:
  - svg
  - branding
  - brandicon
  - header
  - favicon
status: complete
dependency_graph:
  requires: []
  provides:
    - brand/gsd-viz_icon_mark.svg
    - brand/gsd-viz_lockup.svg
    - packages/web/public/favicon.svg
    - packages/web/src/components/brand/BrandIcon.tsx
  affects:
    - packages/web/src/components/layout/Header.tsx
    - packages/web/index.html
tech_stack:
  added: []
  patterns:
    - Normalized baked coordinates SVG with geometricPrecision
    - Dual variant SVG React component (mark & lockup) with adaptive currentColor
key_files:
  created:
    - brand/gsd-viz_icon_mark.svg
    - brand/gsd-viz_lockup.svg
    - packages/web/public/favicon.svg
    - packages/web/src/components/brand/BrandIcon.tsx
    - packages/web/test/brand-icon.test.ts
  modified:
    - packages/web/src/components/layout/Header.tsx
    - packages/web/index.html
decisions:
  - Normalized master SVG coordinates mathematically into a standard 512x512 grid with 32px safe padding, eliminating 6KB of Affinity transform matrices and designer watermarks
  - Used theme-adaptive currentColor on the GSD-VIZ lockup text while keeping protocol prefix :// in accent olive #75714b
actuals:
  tokens: 6078
  tasks: 2
  commits: 2
  plan_head_before: 9fd33e3e21831c1eba36820ea49bb221cdbaff30
  plan_head_after: a4a37b33ac1fe0b53f6dac1a7732b8d9e1b5beaa
---

# Phase 10 Plan 01: Brand Asset Polish & Favicon Pipeline Summary

**Normalized Affinity Designer master vector icon into clean, zero-matrix 512x512 and 280x48 production SVGs, delivered reusable BrandIcon React component, and integrated into Top Bar Header and favicon pipeline.**

## Executive Summary

Plan 10-01 normalized the bloated master vector graphic `brand/gsd-viz_master_icon.svg` into production-ready standalone SVG assets. All 6KB of Affinity transform matrices, designer watermarks (`C-Fu`, `VIZ`, `-`), and canvas background frames were stripped, leaving crisp mathematical paths centered on a standard 512x512 grid with 32px safe margins. A horizontal lockup (`brand/gsd-viz_lockup.svg`) was constructed at 280x48 with dynamic `currentColor` typography. The reusable `<BrandIcon />` component was built, tested, and integrated into the application's Top Bar Header, replacing the generic placeholder square, while `packages/web/index.html` was updated to serve the cleaned `/favicon.svg`.

## Tasks Completed

| Task | Name | Commit | Key Files Created / Modified |
|------|------|--------|------------------------------|
| 1 (tracer) | Clean normalized SVG brand assets and favicon pipeline | `58c3aef` | `brand/gsd-viz_icon_mark.svg`, `brand/gsd-viz_lockup.svg`, `packages/web/public/favicon.svg`, `packages/web/test/brand-icon.test.ts` |
| 2 (auto) | Build BrandIcon React component and wire Header and favicon | `a4a37b3` | `packages/web/src/components/brand/BrandIcon.tsx`, `packages/web/src/components/layout/Header.tsx`, `packages/web/index.html`, `packages/web/test/brand-icon.test.ts` |

## Verification Results

- **Unit Test Suite**: `node --import tsx --test packages/web/test/brand-icon.test.ts` passed 10/10 tests across 2 suites in 239ms.
- **Workspace Test Suite**: `npm --prefix packages/web test` passed all 90 tests across 19 suites in 1002ms with zero regressions.
- **TypeScript Typecheck**: `npx tsc --noEmit` passed with 0 errors.
- **Asset Fidelity**:
  - `brand/gsd-viz_icon_mark.svg`: 512x512 viewBox, 0 `matrix(` occurrences, 7 chevron path facets, 16 dot matrix pins.
  - `brand/gsd-viz_lockup.svg`: 280x48 viewBox, 0 `matrix(` occurrences, scaled mark + `://GSD-VIZ` typography.
  - `packages/web/public/favicon.svg`: Byte-for-byte identical to `brand/gsd-viz_icon_mark.svg`.
  - `packages/web/src/components/layout/Header.tsx`: Renders `<BrandIcon variant="mark" size={32} />`.
  - `packages/web/index.html`: Points to `/favicon.svg`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Type Safety] React 19 test narrowing typecast in brand-icon.test.ts**
- **Found during:** Task 2 verification (`npx tsc --noEmit`)
- **Issue:** React 19's `isValidElement` narrows elements to `ReactElement<unknown>`, causing TypeScript errors when accessing `element.props` in strict mode.
- **Fix:** Typecast test fixture elements to `React.ReactElement<Record<string, any>>` in `packages/web/test/brand-icon.test.ts`.
- **Files modified:** `packages/web/test/brand-icon.test.ts`
- **Commit:** `a4a37b3`

## Threat Surface Scan & STRIDE Mitigations

- **T-10-01 (Tampering / Script Injection)**: Verified that all brand SVG assets contain pure vector elements (`<path>`, `<rect>`, `<text>`, `<tspan>`, `<g>`) with zero `<script>`, `<foreignObject>`, inline `on*` event handlers, or `javascript:` URI strings.
- **T-10-02 (Spoofing / Subpixel Blurring)**: Standardized to 512x512 integer grid with `shape-rendering="geometricPrecision"` ensuring crisp rendering across 16px favicon and 64px display scale.
- **T-10-SC (Dependency Legitimacy)**: No external packages installed.

## Self-Check: PASSED

- FOUND: `brand/gsd-viz_icon_mark.svg`
- FOUND: `brand/gsd-viz_lockup.svg`
- FOUND: `packages/web/public/favicon.svg`
- FOUND: `packages/web/src/components/brand/BrandIcon.tsx`
- FOUND: `packages/web/test/brand-icon.test.ts`
- FOUND: commit `58c3aef`
- FOUND: commit `a4a37b3`
