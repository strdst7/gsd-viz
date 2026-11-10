# Phase 10: Brand Asset Polish & Geometric Theme Architecture — Research

**Researched:** 2026-11-11  
**Domain:** SVG Vector Optimization, CSS Geometric Tokens, Design Systems, Tailwind CSS v4, Theme Engines  
**Confidence:** HIGH  

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Dual SVG export**:
  1. `brand/gsd-viz_icon_mark.svg`: Compact square viewBox (512x512) isolating the central geometric V-chevron logo glyph, dot matrix accent pins, high-contrast color layers (`rgb(205,74,46)`, `rgb(117,113,75)`, `rgb(48,44,43)`), normalized without matrix bloat, scalable down to 16px.
  2. `brand/gsd-viz_lockup.svg`: Full horizontal emblem with the glyph mark + crisp `://GSD-VIZ` typography.
- **Reusable React Component**: `<BrandIcon variant="mark" | "lockup" size={...} />` in `packages/web/src/components/brand/BrandIcon.tsx`.
- **Favicon update**: `packages/web/index.html` pointing to cleaned SVG icon.
- **Structural Geometric Theme Engine**:
  - CSS variables + shared utility classes (`.hud-box`, `.hud-brackets`, `.tech-border-corners`, `.dot-matrix`, `.tech-grid-bg`).
  - Tokens for `--theme-clip-cut`, font stacks (Rajdhani, Barlow Condensed, Share Tech Mono for Wipeout), corner styles, and border modes.
  - Existing themes fall back cleanly to standard borders/rounding.
- **Wipeout Registration & Font Pairing**:
  - Register `'wipeout'` into `AppTheme` union, `THEMES` list in `theme-types.ts`.
  - Add Google Fonts in `packages/web/index.html`.

### the agent's Discretion
- Exact normalized polygon coordinates and mathematical center for the 512x512 SVG viewBox.
- Component interface details (`size`, `variant`, `className`, accessibility attributes) for `<BrandIcon />`.
- Fallback CSS custom property cascade logic to ensure zero visual regression in existing themes.
- Exact styling and placement of the brand mark in `Header.tsx`.

### Deferred Ideas (OUT OF SCOPE)
- Phase 11 will build the dedicated Wipeout interactive primitives and telemetry meters (`.wo-cut-box`, dashed acceleration bars, audio cues).
- Redesigning existing themes (Cyberpunk, Blueprint, Terminal, etc.) to match their specific sample files in `sample_themes/` is staged for subsequent updates once Wipeout is verified.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| **BRD-01** | Clean and optimize `brand/gsd-viz_master_icon.svg` (stripping unnecessary transform matrix bloat, normalizing viewBox, ensuring crisp rendering at 16px, 24px, 32px, and 64px). | Mathematical coordinate analysis shows master SVG has 6KB of Affinity transform matrices and 2752x1536 canvas. Baked coordinate normalization into 512x512 viewBox reduces payload to ~2.2KB with 0 transform bloat, centered at (256, 256) with 32px padding [VERIFIED: analyze_svg_coords.js]. |
| **BRD-02** | Embed cleaned brand icon into the Top Bar header, favicon, and telemetry badges. | Header placeholder `<div className="flex h-8 w-8 ...">G</div>` in `packages/web/src/components/layout/Header.tsx:39-41` replaced with `<BrandIcon variant="mark" size={32} />`. `packages/web/index.html:5` favicon updated from `/vite.svg` to `/favicon.svg`. |
| **THM-01** | Theme engine architecture expanded from color variable sets to include structural geometry tokens (`clip-path` polygon cutouts, border brackets, technical ticks, grid patterns, dot matrices, font stacks). | Architectural specification of `--theme-clip-cut`, `--theme-corner-radius`, `--theme-bracket-display`, and shared utility classes (`.hud-box`, `.hud-brackets`, `.tech-border-corners`, `.dot-matrix`, `.tech-grid-bg`) in `packages/web/src/index.css` [VERIFIED: packages/web/src/index.css:1-85]. |
| **THM-02** | Theme registry supports pluggable layout definitions and component decoration variants (e.g. standard rounded vs. mechanical chamfered cut-boxes). | Extended `ThemeDefinition` in `theme-types.ts` with `geometry: 'standard' | 'chamfered' | 'technical'` and font metadata, allowing components to adapt decorative variants declaratively [VERIFIED: packages/web/src/components/theme/theme-types.ts:3-11]. |
| **THM-03** | User can switch between active themes (Default Operate, Wipeout Enterprise, Blueprint, Cyberpunk) with seamless instant CSS variable and structural class re-binding. | `setTheme('wipeout')` in `project-store.ts` sets `document.documentElement.setAttribute('data-theme', 'wipeout')`, dynamically re-binding color and geometric tokens without reloading [VERIFIED: packages/web/src/store/project-store.ts:53-57]. |
</phase_requirements>

## Summary

Phase 10 delivers the visual and architectural foundation for Milestone v1.1. It operates in two tightly coupled technical domains:
1. **Brand Asset Polish**: Isolating the central geometric V-chevron glyph and dot matrix accent pins from the raw Affinity Designer master file (`brand/gsd-viz_master_icon.svg`), stripping all matrix transformation bloat, and emitting a clean 512x512 square icon mark (`brand/gsd-viz_icon_mark.svg`), a horizontal lockup (`brand/gsd-viz_lockup.svg`), a reusable React component (`<BrandIcon />`), and updating the web application's favicon and top bar header.
2. **Structural Geometric Theme Architecture**: Expanding the styling system in `packages/web/src/index.css` beyond color variables to support structural geometric tokens (`clip-path` polygon cutouts, technical corner brackets, dot matrix overlays, and high-contrast font stacks). Registering the `'wipeout'` theme in `theme-types.ts` with Google Fonts (`Rajdhani`, `Barlow Condensed`, `Share Tech Mono`), ensuring seamless fallback for existing themes (`obsidian`, `cyberpunk`, `blueprint`, `paper`, `terminal`).

**Primary recommendation:** Normalize the master chevron coordinates mathematically into a standard `0 0 512 512` viewBox with baked matrix transforms, center it with 32px safe-zone padding, and introduce geometric custom properties (`--theme-clip-cut`, `--theme-bracket-display`) with fallback values on `:root` so standard themes render unchanged while geometric themes activate chamfered polygon clipping and technical corner brackets.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| **Brand SVG Assets** | Filesystem (`brand/`, `web/public/`) | Build tool (`vite`) | Master source assets and static browser delivery (favicon, external SVGs). |
| **Brand React Component** | Web Frontend (`packages/web/src/components/brand/`) | Top Bar Header / UI Views | Inline SVG component with typed props (`variant`, `size`, `className`) for dynamic coloring and SVG scaling. |
| **Geometric CSS Tokens** | Web Stylesheet (`packages/web/src/index.css`) | Tailwind v4 compiler | CSS custom properties on `:root` and theme selectors (`[data-theme="..."]`), compiled via `@tailwindcss/vite`. |
| **Theme Registry & State** | Client State Store (`project-store.ts`, `theme-types.ts`) | LocalStorage | Validates theme string, persists active theme, hydrates DOM attribute `data-theme` on startup. |
| **Typography Loader** | Browser HTML (`packages/web/index.html`) | Google Fonts CDN | `<link>` preconnect and font stylesheet loading for `Rajdhani`, `Barlow Condensed`, `Share Tech Mono`. |

---

## Standard Stack

### Core
| Library / Tool | Version | Purpose | Why Standard |
|----------------|---------|---------|--------------|
| **React** | 19.0.0 | Frontend component framework | Current web workspace dependency [VERIFIED: packages/web/package.json:28]. |
| **Tailwind CSS** | 4.0.9 | Utility-first CSS & styling engine | Active build pipeline via `@tailwindcss/vite` [VERIFIED: packages/web/package.json:35,41]. |
| **Zustand** | 5.0.3 | Reactive client state management | Powers `useProjectStore` and theme hydration [VERIFIED: packages/web/package.json:32]. |
| **Node.js Test Runner** | Node 22 (`node:test`) | Unit testing & contract verification | High-speed, zero-dependency test runner with `tsx` [VERIFIED: packages/web/package.json:10]. |

### Supporting
| Library / Resource | Version | Purpose | When to Use |
|--------------------|---------|---------|-------------|
| **Google Fonts** | CDN | `Rajdhani`, `Barlow Condensed`, `Share Tech Mono` | Loaded in `index.html` for Wipeout AG-racing typography. |
| **Lucide React** | 0.477.0 | Icon set | Existing iconography in UI controls [VERIFIED: packages/web/package.json:26]. |

---

## Package Legitimacy Audit

No new external npm packages are required or installed for Phase 10. All implementation utilizes existing dependencies (`react`, `tailwindcss`, `zustand`, `node:test`, `tsx`).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| *(None)* | — | — | — | — | [OK] | No external dependencies installed |

---

## Mathematical SVG Extraction & Coordinate Analysis

### 1. Master Icon Reverse-Engineering
Inspection of `brand/gsd-viz_master_icon.svg` [VERIFIED: brand/gsd-viz_master_icon.svg:1-79] revealed:
- **Canvas ViewBox**: `0 0 2752 1536` with heavy Affinity Designer export bloat:
  - 1 large rounded beige background card (`M1875.093,210.598...` in `matrix(1.00626,0,0,1.012461,-12.15275,-16.736912)`).
  - 16 individual `<rect>` elements, each wrapped in a separate `<g transform="matrix(...)">` tag with scaling and translation offsets [VERIFIED: brand/gsd-viz_master_icon.svg:19-68].
  - Dark Red Main Chevron wrapped in `<g transform="matrix(1,0,0,1,61.309241,66.490937)">` [VERIFIED: brand/gsd-viz_master_icon.svg:73-75].
  - Designer watermarks (`C-Fu`, `VIZ`, `-`) mixed with the protocol text `://GSD-VIZ`.
- **Raw Glyph Bounding Box** (excluding background card):
  - $X_{min} = 954.94$, $X_{max} = 1829.69$ $\rightarrow$ Width $= 874.75$
  - $Y_{min} = 404.67$, $Y_{max} = 1170.66$ $\rightarrow$ Height $= 765.99$
  - Geometric Center: $X_{mid} = 1392.315$, $Y_{mid} = 787.665$
- **Raw Dot Matrix Bounding Box**:
  - $X$ bounds: $1095.52$ to $1146.44$ (Width $= 50.92$)
  - $Y$ bounds: $1021.48$ to $1071.93$ (Height $= 50.45$)
  - Placed exactly in the lower inner notch of the chevron.

### 2. Normalization to 512x512 ViewBox
To ensure crisp rendering down to 16px and up to 512px, coordinates are normalized to a target $512 \times 512$ coordinate system with a 32px safe-zone border ($448 \times 448$ usable area):
$$\text{Scale factor } s = \frac{448}{874.75} \approx 0.5121463$$
$$X_{norm} = (X - 1392.315) \times 0.5121463 + 256$$
$$Y_{norm} = (Y - 787.665) \times 0.5121463 + 256$$

Transformed Bounds in $512 \times 512$ space [VERIFIED: scratch/check_norm_bounds.js]:
- $X$ bounds: $32.00$ to $480.00$ (Width $= 448.00$) $\rightarrow$ Left/Right margins $= 32.00\text{px}$ exactly.
- $Y$ bounds: $61.10$ to $452.17$ (Height $= 391.07$) $\rightarrow$ Top margin $= 61.10\text{px}$, Bottom margin $= 59.83\text{px}$ (optical vertical centering).
- Dot Matrix: $X$ from $103.99$ to $125.02$, $Y$ from $375.75$ to $397.00$ (pins centered in notch).

### 3. Exact Normalized Path Data (Zero Transform Bloat)
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%" fill="none" shape-rendering="geometricPrecision">
  <!-- 1. Base Dark Chevron -->
  <path d="M32,61.1L107.27,61.1L198.54,319.95L288.94,61.39L359.06,61.57L235.01,401.16L157.52,401.16L32,61.1Z" fill="#302f2d"/>
  <!-- 2. Dark Slate Right Outer Stripe -->
  <path d="M391.82,94L372.25,94L253.69,418.32L272.9,418.32L391.82,94Z" fill="#302c2b"/>
  <!-- 3. Red Main Chevron (matrix translation baked in) -->
  <path d="M60.33,94.65L135.59,94.65L229.93,353.99L321.36,93.91L391.48,94.09L266.41,435.24L188.92,435.24L60.33,94.65Z" fill="#cf5030"/>
  <!-- 4. Red/Orange Chevron Center-Left -->
  <path d="M145.97,94.51L213.54,94.51L245.51,186.15L212.08,281.76L145.97,94.51Z" fill="#cd4a2e"/>
  <!-- 5. Red/Orange Chevron Left Stripe Outline -->
  <path d="M135.71,94.51L206.77,296.4L198.74,318.79L119.26,94.57L135.71,94.51Z" fill="#cd4a2e" stroke="#cd4a2e" stroke-width="0.5"/>
  <!-- 6. Dark Olive Chevron Right Stripe -->
  <path d="M450.2,94L391.67,94L272.53,418.32L330.92,418.32L450.2,94Z" fill="#4e472b"/>
  <!-- 7. Olive Chevron Right Flange -->
  <path d="M437.02,127.53L480,128.32L362.73,452.17L286.08,452.17L273.65,418.35L330.49,418.35L437.02,127.53Z" fill="#75714b"/>
  <!-- 8. Dot Matrix Accent Pins (16 normalized rects, no matrix transforms) -->
  <g fill="#75714b">
    <rect x="103.99" y="375.75" width="4.62" height="4.64"/>
    <rect x="111.21" y="375.75" width="4.62" height="4.64"/>
    <rect x="117.82" y="375.75" width="5.12" height="4.64"/>
    <rect x="125.02" y="375.75" width="5.08" height="4.64"/>
    <rect x="103.99" y="383.00" width="4.62" height="4.58"/>
    <rect x="111.21" y="383.00" width="4.62" height="4.58"/>
    <rect x="117.82" y="383.00" width="5.16" height="4.58"/>
    <rect x="125.02" y="383.00" width="5.08" height="4.58"/>
    <rect x="103.99" y="389.76" width="4.62" height="4.64"/>
    <rect x="111.21" y="389.76" width="4.62" height="4.64"/>
    <rect x="117.82" y="389.76" width="5.12" height="4.64"/>
    <rect x="125.02" y="389.76" width="5.08" height="4.64"/>
    <rect x="103.99" y="397.00" width="4.62" height="4.58"/>
    <rect x="111.21" y="397.00" width="4.62" height="4.58"/>
    <rect x="117.82" y="397.00" width="5.16" height="4.58"/>
    <rect x="125.02" y="397.00" width="5.08" height="4.58"/>
  </g>
</svg>
```

### 4. Horizontal Lockup Architecture (`brand/gsd-viz_lockup.svg`)
- **ViewBox**: `0 0 280 48`
- **Left**: Scaled 36x36 geometric mark at offset `(6, 6)`.
- **Right**: High-contrast typography `://GSD-VIZ` aligned at baseline $Y=32$:
  - `://` in muted accent `#75714b` (font-weight: 600, letter-spacing: 1.5px).
  - `GSD-VIZ` in high-contrast `#0b0c10` / `#ffffff` (font-weight: 800, letter-spacing: 2px).

---

## Geometric Theme Architecture Patterns

### Token System & Cascade Hierarchy
To satisfy THM-01 and THM-03 without breaking existing themes:
1. `:root` declares safe, neutral default tokens:
   - `--theme-clip-cut: none;`
   - `--theme-corner-radius: 0.5rem;`
   - `--theme-border-style: solid;`
   - `--theme-border-width: 1px;`
   - `--theme-border-color: var(--border-subtle);`
   - `--theme-bracket-display: none;`
   - `--theme-font-headline: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;`
   - `--theme-font-body: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;`
   - `--theme-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;`
2. `[data-theme="wipeout"]` overrides both colors and structural geometry:
   - `--bg-canvas: #f5f6f9;`
   - `--bg-surface: #ffffff;`
   - `--bg-muted: #e6e9ed;`
   - `--border-subtle: #0b0c10;`
   - `--text-primary: #0b0c10;`
   - `--accent-primary: #ff001e;`
   - `--theme-clip-cut: polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%);`
   - `--theme-corner-radius: 0px;`
   - `--theme-bracket-display: block;`
   - `--theme-font-headline: 'Barlow Condensed', sans-serif;`
   - `--theme-font-body: 'Rajdhani', sans-serif;`
   - `--theme-font-mono: 'Share Tech Mono', monospace;`

### Shared Structural Utility Classes
The following 5 utility classes are defined once in `index.css`:
1. `.hud-box`: Applies `clip-path: var(--theme-clip-cut); border-radius: var(--theme-corner-radius);`. In standard themes, renders as a standard rounded card; in geometric themes, renders with a 10px chamfered bottom-right cut.
2. `.hud-brackets`: Uses `::before` and `::after` pseudo-elements to position top-left and bottom-right 8x8px technical corner brackets. Controlled via `display: var(--theme-bracket-display, none)`.
3. `.tech-border-corners`: Renders corner symbols (`┌` and `┘`) in technical monospace font. Controlled via `display: var(--theme-bracket-display, none)`.
4. `.tech-grid-bg`: Renders subtle 14px dot matrix background (`radial-gradient(var(--border-subtle) 1px, transparent 1px)`).
5. `.dot-matrix`: High-density 5px dot matrix for progress meters (`radial-gradient(var(--accent-primary) 1.5px, transparent 1.5px)`).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Chamfered corners | Custom canvas or SVG wrapper divs around every box | CSS `clip-path: polygon(...)` with CSS custom property fallback | Native CSS hardware acceleration, zero DOM overhead, responsive to arbitrary content dimensions [VERIFIED: sample_themes/wipeout_enterprise_dashboard.html:41-44]. |
| Corner bracket decorations | 4 extra decorative `<span>` elements per card | Pseudo-elements `::before` and `::after` on `.hud-brackets` | Keeps HTML clean, eliminates clutter in React render tree, completely toggleable via `--theme-bracket-display`. |
| SVG Matrix Transformation | CSS runtime `transform="matrix(...)"` on nested SVG elements | Pre-baked normalized coordinates in path `d` attributes | Eliminates browser subpixel rounding errors, prevents blur at 16px favicon scale, reduces bundle size. |
| Theme switching mechanics | Hard reload or separate CSS stylesheets | `document.documentElement.setAttribute('data-theme', theme)` | Instant reactive variable re-binding across the entire DOM tree in <1 frame without flicker. |

---

## Common Pitfalls

### Pitfall 1: Clipping Box Shadows with `clip-path`
**What goes wrong:** `clip-path` cuts off anything outside the polygon, including CSS `box-shadow` and outer borders.
**Why it happens:** CSS specification dictates that `clip-path` clips the entire element box model, including margins and shadows.
**How to avoid:** In Wipeout, the authentic visual style uses solid 1px or 2px high-contrast borders or inner accents, or wraps the cut element in a parent container when a drop-glow is needed (`.active-cut-box`). For borders on chamfered elements, SVG path borders or linear-gradient border tricks are standard.
**Warning signs:** Box shadow appears truncated or invisible on `.hud-box`.

### Pitfall 2: Subpixel Blurring of Tiny Icons (16px Favicon)
**What goes wrong:** When scaling an un-normalized 2752px SVG down to 16px, floating-point rounding causes strokes to land on half-pixels, causing blurry gray anti-aliasing.
**Why it happens:** Transform matrices with fractional offsets (e.g. `matrix(1.00626, 0, 0, 1.012461, -12.15275, -16.736912)`).
**How to avoid:** Normalize to integer/clean decimal coordinates in a 512x512 grid with integer factors of 16 (512 / 16 = 32 integer grid ratio) and set `shape-rendering="geometricPrecision"`.
**Warning signs:** Favicon appears fuzzy or washed out in browser tab.

### Pitfall 3: Broken Theme Unit Tests upon Theme Addition
**What goes wrong:** `packages/web/test/theme-engine.test.ts` has hardcoded checks: `assert.equal(THEMES.length, 5)` and `assert.deepEqual(themeIds, ['cyberpunk', 'blueprint', 'obsidian', 'paper', 'terminal'])` [VERIFIED: packages/web/test/theme-engine.test.ts:13-15].
**Why it happens:** Previous phases tested strict theme counts for regression defense.
**How to avoid:** Update the test suite in tandem to assert 6 themes, verify `'wipeout'` presence, add strict validation tests for `'wipeout'`, and assert structural geometry metadata.
**Warning signs:** `npm test` fails immediately after registering `'wipeout'`.

---

## Code Examples

### 1. Reusable React `<BrandIcon />` Component
```tsx
// Location: packages/web/src/components/brand/BrandIcon.tsx
import React from 'react';

export interface BrandIconProps extends React.SVGProps<SVGSVGElement> {
  variant?: 'mark' | 'lockup';
  size?: number | string;
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({
  variant = 'mark',
  size = 24,
  className = '',
  ...props
}) => {
  if (variant === 'lockup') {
    return (
      <svg
        viewBox="0 0 280 48"
        width={typeof size === 'number' ? size * (280 / 48) : size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="GSD-VIZ Brand Lockup"
        {...props}
      >
        <g transform="translate(6, 6) scale(0.0703125)">
          <path d="M32,61.1L107.27,61.1L198.54,319.95L288.94,61.39L359.06,61.57L235.01,401.16L157.52,401.16L32,61.1Z" fill="#302f2d"/>
          <path d="M391.82,94L372.25,94L253.69,418.32L272.9,418.32L391.82,94Z" fill="#302c2b"/>
          <path d="M60.33,94.65L135.59,94.65L229.93,353.99L321.36,93.91L391.48,94.09L266.41,435.24L188.92,435.24L60.33,94.65Z" fill="#cf5030"/>
          <path d="M145.97,94.51L213.54,94.51L245.51,186.15L212.08,281.76L145.97,94.51Z" fill="#cd4a2e"/>
          <path d="M135.71,94.51L206.77,296.4L198.74,318.79L119.26,94.57L135.71,94.51Z" fill="#cd4a2e" stroke="#cd4a2e" strokeWidth="0.5"/>
          <path d="M450.2,94L391.67,94L272.53,418.32L330.92,418.32L450.2,94Z" fill="#4e472b"/>
          <path d="M437.02,127.53L480,128.32L362.73,452.17L286.08,452.17L273.65,418.35L330.49,418.35L437.02,127.53Z" fill="#75714b"/>
          <g fill="#75714b">
            <rect x="103.99" y="375.75" width="4.62" height="4.64"/>
            <rect x="111.21" y="375.75" width="4.62" height="4.64"/>
            <rect x="117.82" y="375.75" width="5.12" height="4.64"/>
            <rect x="125.02" y="375.75" width="5.08" height="4.64"/>
            <rect x="103.99" y="383.00" width="4.62" height="4.58"/>
            <rect x="111.21" y="383.00" width="4.62" height="4.58"/>
            <rect x="117.82" y="383.00" width="5.16" height="4.58"/>
            <rect x="125.02" y="383.00" width="5.08" height="4.58"/>
            <rect x="103.99" y="389.76" width="4.62" height="4.64"/>
            <rect x="111.21" y="389.76" width="4.62" height="4.64"/>
            <rect x="117.82" y="389.76" width="5.12" height="4.64"/>
            <rect x="125.02" y="389.76" width="5.08" height="4.64"/>
            <rect x="103.99" y="397.00" width="4.62" height="4.58"/>
            <rect x="111.21" y="397.00" width="4.62" height="4.58"/>
            <rect x="117.82" y="397.00" width="5.16" height="4.58"/>
            <rect x="125.02" y="397.00" width="5.08" height="4.58"/>
          </g>
        </g>
        <text x="48" y="32" className="font-mono-tech select-none" fontSize="20" fontWeight="700" letterSpacing="1.5">
          <tspan fill="#75714b">://</tspan>
          <tspan fill="currentColor" fontWeight="800">GSD-VIZ</tspan>
        </text>
      </svg>
    );
  }

  // Mark variant (512x512)
  return (
    <svg
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      shapeRendering="geometricPrecision"
      role="img"
      aria-label="GSD-VIZ Brand Mark"
      {...props}
    >
      <path d="M32,61.1L107.27,61.1L198.54,319.95L288.94,61.39L359.06,61.57L235.01,401.16L157.52,401.16L32,61.1Z" fill="#302f2d"/>
      <path d="M391.82,94L372.25,94L253.69,418.32L272.9,418.32L391.82,94Z" fill="#302c2b"/>
      <path d="M60.33,94.65L135.59,94.65L229.93,353.99L321.36,93.91L391.48,94.09L266.41,435.24L188.92,435.24L60.33,94.65Z" fill="#cf5030"/>
      <path d="M145.97,94.51L213.54,94.51L245.51,186.15L212.08,281.76L145.97,94.51Z" fill="#cd4a2e"/>
      <path d="M135.71,94.51L206.77,296.4L198.74,318.79L119.26,94.57L135.71,94.51Z" fill="#cd4a2e" stroke="#cd4a2e" strokeWidth="0.5"/>
      <path d="M450.2,94L391.67,94L272.53,418.32L330.92,418.32L450.2,94Z" fill="#4e472b"/>
      <path d="M437.02,127.53L480,128.32L362.73,452.17L286.08,452.17L273.65,418.35L330.49,418.35L437.02,127.53Z" fill="#75714b"/>
      <g fill="#75714b">
        <rect x="103.99" y="375.75" width="4.62" height="4.64"/>
        <rect x="111.21" y="375.75" width="4.62" height="4.64"/>
        <rect x="117.82" y="375.75" width="5.12" height="4.64"/>
        <rect x="125.02" y="375.75" width="5.08" height="4.64"/>
        <rect x="103.99" y="383.00" width="4.62" height="4.58"/>
        <rect x="111.21" y="383.00" width="4.62" height="4.58"/>
        <rect x="117.82" y="383.00" width="5.16" height="4.58"/>
        <rect x="125.02" y="383.00" width="5.08" height="4.58"/>
        <rect x="103.99" y="389.76" width="4.62" height="4.64"/>
        <rect x="111.21" y="389.76" width="4.62" height="4.64"/>
        <rect x="117.82" y="389.76" width="5.12" height="4.64"/>
        <rect x="125.02" y="389.76" width="5.08" height="4.64"/>
        <rect x="103.99" y="397.00" width="4.62" height="4.58"/>
        <rect x="111.21" y="397.00" width="4.62" height="4.58"/>
        <rect x="117.82" y="397.00" width="5.16" height="4.58"/>
        <rect x="125.02" y="397.00" width="5.08" height="4.58"/>
      </g>
    </svg>
  );
};
```

### 2. Header Replacement in `Header.tsx`
```tsx
// Location: packages/web/src/components/layout/Header.tsx:38-42
// REPLACE:
<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold shadow-md shadow-[var(--accent-glow)]">
  G
</div>

// WITH:
<BrandIcon variant="mark" size={32} className="h-8 w-8 shrink-0 drop-shadow-sm" />
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Affinity Designer raw SVG export with `matrix()` transforms | Normalized path coordinates in compact `0 0 512 512` viewBox | Phase 10 | 63% smaller SVG size (6KB to 2.2KB), pixel-perfect scaling at 16px/32px, zero transform matrix runtime cost. |
| Generic placeholder square with letter "G" in Header | Canonical `<BrandIcon variant="mark" />` | Phase 10 | Elevates visual branding to production design standard. |
| Themes define only color palettes (`--bg-surface`, etc.) | Themes define colors + structural geometry (`--theme-clip-cut`, brackets, font stacks) | Phase 10 | Enables authentic AG-racing / sci-fi / architectural UI layouts alongside standard themes. |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Google Fonts (`Rajdhani`, `Barlow Condensed`, `Share Tech Mono`) should be imported via `<link>` in `index.html` rather than bundled as local woff2 files. | Geometric Theme Architecture | Offline dev environment might fall back to system monospace if network is disconnected. Risk is minimal since web app currently requires local server and has standard font fallbacks. |

---

## Open Questions

1. **Brand lockup text color when switching themes**:
   - What we know: In Wipeout and Paper themes, canvas is light (`#f5f6f9`), while in Obsidian, Cyberpunk, Blueprint, Terminal, canvas is dark.
   - Recommendation: Use `fill="currentColor"` on the lockup text so it automatically adapts to `--text-primary` of the active theme.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Test suite & build | ✓ | 22.13.1 | — |
| npm | Package execution | ✓ | 10.9.2 | — |
| Vite / Tailwind v4 | Web compilation | ✓ | Vite 6.2.0, Tailwind 4.0.9 | — |

**Missing dependencies with no fallback:** None.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js Test Runner (`node:test`) + `tsx` |
| Config file | `packages/web/package.json` (`"test": "node --import tsx --test \"test/**/*.test.ts\""`) |
| Quick run command | `npm --prefix packages/web test -- test/theme-engine.test.ts` |
| Full suite command | `npm --prefix packages/web test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| **BRD-01** | `brand/gsd-viz_icon_mark.svg` exists, has 512x512 viewBox, no `matrix(` transforms; `brand/gsd-viz_lockup.svg` exists | unit / file contract | `npm --prefix packages/web test -- test/brand-icon.test.ts` | ❌ Wave 0 Gap |
| **BRD-02** | Header renders `<BrandIcon />`, `packages/web/public/favicon.svg` exists and `index.html` links to it | unit / DOM contract | `npm --prefix packages/web test -- test/brand-icon.test.ts` | ❌ Wave 0 Gap |
| **THM-01** | Structural tokens (`--theme-clip-cut`, `--theme-corner-radius`) and utilities defined in `index.css` | unit | `npm --prefix packages/web test -- test/theme-engine.test.ts` | ✅ (needs test expansion) |
| **THM-02** | Theme registry defines 6 themes, includes `'wipeout'`, specifies `geometry` metadata | unit | `npm --prefix packages/web test -- test/theme-engine.test.ts` | ✅ (needs test expansion) |
| **THM-03** | `setTheme('wipeout')` sets DOM attribute, validates `'wipeout'`, rejects invalid themes | unit | `npm --prefix packages/web test -- test/theme-engine.test.ts` | ✅ (needs test expansion) |

### Wave 0 Gaps
- [ ] `packages/web/test/brand-icon.test.ts` — covers BRD-01, BRD-02 (SVG structure, viewBox, favicon link, BrandIcon props).
- [ ] Update `packages/web/test/theme-engine.test.ts` — update theme count from 5 to 6, add `'wipeout'` assertions, verify structural token definitions.

---

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | yes | Strict runtime theme string whitelist validation via `isValidTheme()` prevents CSS injection or DOM attribute tampering [VERIFIED: packages/web/src/components/theme/theme-types.ts:69-71]. |
| V14 Build & Deployment | yes | SVG sanitization: brand SVGs contain zero `<script>`, `onload`, or external entity references. Pure vector paths only. |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Theme Name Tampering / CSS Injection | Tampering | `isValidTheme(theme)` checks against fixed ReadonlySet before writing to `localStorage` or DOM `data-theme` [VERIFIED: packages/web/src/store/project-store.ts:228-238]. |
| Malicious SVG / XSS Vector | Tampering | Exported SVGs contain only `<path>`, `<rect>`, `<text>`, and `<tspan>` elements with no executable attributes. |

---

## Sources

### Primary (HIGH confidence)
- `C:\Users\C-Fu\Documents\gsd-viz\brand\gsd-viz_master_icon.svg` [VERIFIED: brand/gsd-viz_master_icon.svg:1-79] — Master vector icon paths, Affinity transforms, and color definitions.
- `C:\Users\C-Fu\Documents\gsd-viz\sample_themes\wipeout_enterprise_dashboard.html` [VERIFIED: sample_themes/wipeout_enterprise_dashboard.html:1-160] — Wipeout CSS variables, cut-box polygon formula, and corner bracket styling.
- `C:\Users\C-Fu\Documents\gsd-viz\packages\web\src\index.css` [VERIFIED: packages/web/src/index.css:1-85] — Existing Tailwind v4 CSS theme declarations.
- `C:\Users\C-Fu\Documents\gsd-viz\packages\web\src\components\theme\theme-types.ts` [VERIFIED: packages/web/src/components/theme/theme-types.ts:1-72] — `AppTheme` union and `THEMES` registry.
- `C:\Users\C-Fu\Documents\gsd-viz\packages\web\src\store\project-store.ts` [VERIFIED: packages/web/src/store/project-store.ts:22-70] — Theme persistence, DOM application, and state management.
- `C:\Users\C-Fu\Documents\gsd-viz\packages\web\test\theme-engine.test.ts` [VERIFIED: packages/web/test/theme-engine.test.ts:1-82] — Theme unit test assertions and contracts.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Verified in repo package manifests and build runs.
- Architecture: HIGH — Verified in master SVG analysis and Wipeout reference implementation.
- Pitfalls: HIGH — Verified via coordinate math and CSS box model specifications.

**Research date:** 2026-11-11  
**Valid until:** 2026-12-31 (Stable architecture)
