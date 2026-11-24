# Phase 10: Brand Asset Polish & Geometric Theme Architecture — Context

## Implementation Decisions

### 1. Brand Asset Isolation & Export (BRD-01, BRD-02)
- **Dual Export Structure**:
  - `brand/gsd-viz_icon_mark.svg`: Compact square viewBox (e.g. 512x512) isolating the central geometric V-chevron logo glyph, dot matrix accent pins, and high-contrast color layers (`rgb(205,74,46)`, `rgb(117,113,75)`, `rgb(48,44,43)`). Normalized, with zero excessive canvas margins or Affinity matrix bloat. Scalable down to 16px/24px/32px for favicons and top-bar headers.
  - `brand/gsd-viz_lockup.svg`: Full horizontal brand emblem with the glyph mark + crisp `://GSD-VIZ` typography with tight viewBox.
- **Integration**:
  - Create a reusable React icon component `<BrandIcon variant="mark" | "lockup" size={...} />` in `packages/web/src/components/brand/BrandIcon.tsx`.
  - Update `packages/web/index.html` favicon to point to the cleaned SVG icon.

### 2. Geometric Theme Architecture (THM-01, THM-02, THM-03)
- **Token System & CSS Strategy**:
  - Combine CSS Variables with shared structural utility classes (`.hud-box`, `.hud-brackets`, `.tech-border-corners`, `.dot-matrix`, `.tech-grid-bg`).
  - Introduce structural CSS tokens on `:root` and theme selectors:
    - `--theme-clip-cut`: Polygon clip-path formula (e.g. `polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)` for geometric themes; `none` for standard themes).
    - `--theme-font-headline`, `--theme-font-body`, `--theme-font-mono`.
    - `--theme-corner-style`: Chamfered vs rounded radius tokens.
    - `--theme-border-mode`: Solid technical borders with bracket decorators vs subtle borders.
  - In standard/legacy themes (Obsidian, Paper, etc.), these geometric classes fall back gracefully to clean standard borders and standard rounding until those themes are individually updated to match their respective mockups from `sample_themes/`.

### 3. Wipeout Registration & Font Pairing
- **Registry Update**:
  - Register `'wipeout'` into `AppTheme` union in `packages/web/src/components/theme/theme-types.ts` alongside existing themes.
  - Add theme definition with `--wo-red` (#ff001e) accent, `--wo-black` (#0b0c10), and `--wo-light-gray` (#e6e9ed).
- **Fonts Ingestion**:
  - Add Google Fonts for Wipeout in `packages/web/index.html`: `Rajdhani:wght@500;600;700;800`, `Share Tech Mono`, and `Barlow Condensed:wght@400;600;800;900`.
  - Configure Tailwind typography utilities for `font-condensed` (`Barlow Condensed`) and `font-mono-tech` (`Share Tech Mono`), default UI font mapping to `Rajdhani` under `[data-theme="wipeout"]`.

## Deferred / Next Phase
- Phase 11 will build the dedicated Wipeout interactive primitives and telemetry meters (`.wo-cut-box`, dashed acceleration bars, audio cues).
- Redesigning existing themes (Cyberpunk, Blueprint, Terminal, etc.) to match their specific sample files in `sample_themes/` is staged for subsequent updates once Wipeout is verified.
