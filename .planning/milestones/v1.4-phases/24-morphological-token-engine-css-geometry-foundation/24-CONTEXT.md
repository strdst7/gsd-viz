# Phase 24 Context: Morphological Token Engine & CSS Geometry Foundation

**Phase:** 24
**Goal:** Establish the root morphological theme architecture and CSS custom properties so that structural geometry is decoupled from color tokens without inducing layout shifts.
**Date:** 2026-11-24

---

## 1. Locked Decisions

### Geometry Profiles Mapping
Four distinct geometry profiles mapped across all 11 themes:
- `standard` (Obsidian, Paper, Cyberpunk): Rounded corners (`rounded-lg`, `rounded-xl`), soft subtle 1px borders, smooth pill toggles.
- `chamfered` (Wipeout Light/Dark, Tokyo Shinjuku, Tokyo Akihabara, Tokyo Ginza): 45° polygon cuts (`--theme-clip-cut`), twin-layer continuous borders, racing speedlines.
- `technical` (Terminal HUD, Blueprint): Right-angle corners (0px radius), terminal monospace typography, HUD corner targeting brackets (`┌ ┘`).
- `cad` (Blueprint CAD): Precision right angles, 24px drafting grid background, crosshair calipers, dimension measurement ticks.

### CSS Custom Properties Architecture
Geometry tokens declared on `[data-geometry="..."]` scopes in `index.css`:
- `--theme-clip-cut`: Polygon corner cut formula (e.g. `polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)` for chamfered, `none` for standard).
- `--theme-corner-radius`: Corner radius (`0.5rem` for standard, `0px` for chamfered/technical/cad).
- `--theme-border-width`: `1px` or `2px` depending on geometry.
- `--theme-bracket-display`: `block` for technical/cad, `none` for standard/chamfered.
- `--theme-safe-pad-right`: Padding offset to prevent text collision with 45° chamfers (`16px` for chamfered, `8px` for standard).
- Root attribute set automatically: `document.documentElement.setAttribute('data-geometry', themeDef.geometry)`.

### Layout Stability & Zero CLS
- Top-level layout headers and controls enforce spatial bounding envelopes (`h-14`, `h-10`, `min-h-[40px]`).
- Set `scrollbar-gutter: stable both-edges` to avoid scrollbar layout jumps.
- Font metric differences between standard (Inter/system) and technical/chamfered (Barlow Condensed, Rajdhani, Share Tech Mono) are bounded within fixed container envelopes.

---

## 2. Deferred Ideas
- Dynamic user-customizable cut depth slider (deferred to v1.5).

## 3. Scope Boundaries
- Phase 24 focuses strictly on the token definitions, `data-geometry` synchronization on root, CSS property scopes in `index.css`, theme-types updates, and layout envelope stabilization.
- Creation of the full primitive components suite (`PolygonTab`, `ChamferCard`, etc.) is owned by Phase 25.
