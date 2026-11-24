# Phase 29: Morphological Geometry Engine Expansion & Primitive Upgrades — Discussion Log

**Date:** 2026-11-25

## Area 1: Geometry Profile Taxonomy
- **Question:** How should `ThemeGeometryType` be categorized in the theme engine?
- **Options Presented:**
  1. Full Discrete Taxonomy (10 types: standard, chamfered, technical, cad, crt, cyberpunk, editorial, motif, monolithic, tactile) (Recommended)
  2. Grouped Taxonomy (5 broader families)
- **User Selection:** Full Discrete Taxonomy (10 types)
- **Notes:** Decided to grant each visual genre its own dedicated geometry profile in `theme-types.ts` and `index.css`.

## Area 2: 3D Bevels & CRT Visual Effects Architecture
- **Question:** How should SGI 3D bevels and CRT scanline/vignette effects be rendered?
- **Options Presented:**
  1. Native CSS Inset/Outset borders for Motif & CSS pseudo-element scanline overlays for CRT (zero extra DOM, zero CLS) (Recommended)
  2. Dedicated wrapper components (`<CrtScreen>`, `<BevelFrame>`)
- **User Selection:** Native CSS Inset/Outset borders for Motif & CSS pseudo-element scanline overlays for CRT
- **Notes:** Avoids DOM bloat and wrapper hell; keeps primitives clean and lightweight.

## Area 3: Safe Padding & Text Overflow Guard
- **Question:** How should text and interactive controls be protected from clipped polygon corners?
- **Options Presented:**
  1. CSS geometry variables (`--geo-safe-pad-*`) + automatic carrier padding inside ChamferCard/PolygonTab (Recommended)
  2. Manual caller padding classes (e.g. `pl-10`, `pr-8`)
- **User Selection:** CSS geometry variables (`--geo-safe-pad-*`) + automatic carrier padding inside ChamferCard/PolygonTab
- **Notes:** Encapsulates protection directly into `ChamferCard` and `PolygonTab` so callers don't need to manually calculate offsets.
