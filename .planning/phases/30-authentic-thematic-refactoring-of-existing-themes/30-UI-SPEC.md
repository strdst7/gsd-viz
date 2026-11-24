# Phase 30 UI Design Contract — Authentic Thematic Refactoring of Existing Themes

## 1. Specification Overview
- **Phase**: 30
- **Title**: Authentic Thematic Refactoring of Existing Themes
- **Scope**: Re-align all existing themes (`cyberpunk`, `terminal`, `paper`, `blueprint`, `blueprint_cad`, `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`) with their exact visual signatures in `sample_themes/`.
- **Target Files**:
  - `packages/web/index.html` (Google Fonts preconnect and family links)
  - `packages/web/src/index.css` (CSS variables, font assignments, CRT effects, CAD grid, paper typography)
  - `packages/web/src/components/theme/theme-types.ts` (`THEMES` metadata, colors, typography descriptors)
  - `packages/web/test/theme-refactoring-authenticity.test.ts` (Automated verification suite)

---

## 2. Design Tokens & Foundations

### 2.1 Font Families Matrix
| Theme | Headline Font | Body Font | Monospace Font | Fallback Stack |
|---|---|---|---|---|
| `cyberpunk` | `Space Mono` | `JetBrains Mono` | `JetBrains Mono` | `ui-monospace, SFMono-Regular, monospace` |
| `terminal` | `VT323` | `Chivo Mono` | `VT323` | `ui-monospace, monospace` |
| `paper` | `Newsreader` | `Plus Jakarta Sans` | `JetBrains Mono` | `Georgia, Cambria, serif` (Headline) / `system-ui, sans-serif` (Body) |
| `blueprint` | `Space Grotesk` | `JetBrains Mono` | `JetBrains Mono` | `system-ui, sans-serif` (Headline) / `monospace` (Body) |
| `blueprint_cad`| `Space Grotesk` | `JetBrains Mono` | `JetBrains Mono` | `system-ui, sans-serif` (Headline) / `monospace` (Body) |
| `wipeout_light`| `Barlow Condensed` | `Rajdhani` | `Share Tech Mono` | `system-ui, sans-serif` |
| `wipeout_dark` | `Barlow Condensed` | `Rajdhani` | `Share Tech Mono` | `system-ui, sans-serif` |
| `tokyo_*` | `Barlow Condensed` | `Rajdhani` | `Share Tech Mono` | `system-ui, sans-serif` |

### 2.2 Color Systems & Tokens
```css
/* Cyberpunk */
[data-theme="cyberpunk"] {
  --bg-canvas: #0a0910;
  --bg-surface: #14121d;
  --bg-muted: #1f1b2b;
  --border-subtle: #332d47;
  --border-glow: #ffee00;
  --text-primary: #ede9fe;
  --text-muted: #8b85a1;
  --accent-primary: #ffee00;      /* Cyber Neon Yellow */
  --accent-secondary: #00f0ff;    /* Cyber Cyan */
  --accent-tertiary: #b026ff;     /* Electric Purple */
  --accent-glow: rgba(255, 238, 0, 0.45);
  --theme-font-headline: 'Space Mono', monospace;
  --theme-font-body: 'JetBrains Mono', monospace;
  --theme-font-mono: 'JetBrains Mono', monospace;
}

/* Terminal CRT Phosphor */
[data-theme="terminal"] {
  --bg-canvas: #060907;
  --bg-surface: #0a120c;
  --bg-muted: #0f1a11;
  --border-subtle: #17331b;
  --border-glow: #00ff66;
  --text-primary: #00ff66;
  --text-muted: #009933;
  --accent-primary: #00ff66;      /* Phosphor Green P1 */
  --accent-secondary: #ffb000;    /* CRT Amber */
  --accent-glow: rgba(0, 255, 102, 0.45);
  --theme-font-headline: 'VT323', monospace;
  --theme-font-body: 'Chivo Mono', monospace;
  --theme-font-mono: 'VT323', monospace;
}

/* Crisp Paper (Editorial) */
[data-theme="paper"] {
  --bg-canvas: #fcfbf7;
  --bg-surface: #ffffff;
  --bg-muted: #f4f1ea;
  --border-subtle: #e7e5e4;
  --border-glow: #0284c7;
  --text-primary: #1c1917;
  --text-muted: #78716c;
  --accent-primary: #0284c7;      /* Ink Blue */
  --accent-secondary: #991b1b;    /* Wax Stamp Crimson */
  --accent-glow: rgba(2, 132, 199, 0.15);
  --theme-font-headline: 'Newsreader', Georgia, serif;
  --theme-font-body: 'Plus Jakarta Sans', sans-serif;
  --theme-font-mono: 'JetBrains Mono', monospace;
}

/* Architectural Blueprint CAD */
[data-theme="blueprint_cad"] {
  --bg-canvas: #070e1c;
  --bg-surface: #0b172a;
  --bg-muted: #13253d;
  --border-subtle: #1e3a5f;
  --border-glow: #38bdf8;
  --text-primary: #e0f2fe;
  --text-muted: #7dd3fc;
  --accent-primary: #38bdf8;      /* Drafting Cyan */
  --accent-secondary: #f59e0b;    /* Caliper Amber */
  --accent-glow: rgba(56, 189, 248, 0.35);
  --theme-font-headline: 'Space Grotesk', sans-serif;
  --theme-font-body: 'JetBrains Mono', monospace;
  --theme-font-mono: 'JetBrains Mono', monospace;
}
```

---

## 3. Atmospheric Visual Effects

### 3.1 Terminal CRT Phosphor Glow & Scanlines
- **Text Glow**: In `[data-theme="terminal"]`, headers and active accents receive `text-shadow: 0 0 6px var(--accent-glow)`.
- **Scanlines**: The root `--geo-scanlines` token is active (`1`) when `data-geometry="crt"`. An overlay rule on `.crt-monitor-screen` renders `background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)` with a `background-size: 100% 4px`.
- **Screen Vignette**: Ambient radial darkening at corners (`radial-gradient(ellipse at center, transparent 65%, rgba(0, 0, 0, 0.6) 100%)`).

### 3.2 Blueprint CAD Precision Drafting Grid
- Canvas in `[data-theme="blueprint_cad"]` and `[data-theme="blueprint"]` renders a dual-tier grid:
  - Major grid: 96px interval, line color `rgba(56, 189, 248, 0.14)`
  - Minor grid: 24px interval, line color `rgba(56, 189, 248, 0.04)`
- Card corners render subtle crosshair caliper markers.

### 3.3 Cyberpunk Notch Framing & Tier Ranks
- Dual-angle 45° notch cuts (12px top-left, 12px bottom-right) clipped by `--geo-clip-card`.
- Inventory item cards render tier accent notches (Tier 1: Cyan `#00f0ff`, Tier 2: Purple `#b026ff`, Tier 3: Yellow `#ffee00`).

### 3.4 Paper Editorial Broadsheet
- Serif titles: `font-family: var(--theme-font-headline); font-style: italic; font-weight: 500;`.
- Hairline borders: `1px solid var(--border-subtle)` (`#e7e5e4`).
- Section divider rules with classic broadsheet double hairline styling.

---

## 4. Accessibility & Contrast (WCAG 2.2 AA)
All refactored color token pairings must meet WCAG 2.2 AA contrast requirements:
1. `cyberpunk`: `#ede9fe` on `#0a0910` (contrast ratio > 15:1). `#ffee00` on `#0a0910` (contrast ratio > 14:1).
2. `terminal`: `#00ff66` on `#060907` (contrast ratio > 12:1). `#ffb000` on `#060907` (contrast ratio > 10:1).
3. `paper`: `#1c1917` on `#fcfbf7` (contrast ratio > 14:1). `#0284c7` on `#ffffff` (contrast ratio > 4.5:1).
4. `blueprint_cad`: `#e0f2fe` on `#070e1c` (contrast ratio > 13:1). `#38bdf8` on `#070e1c` (contrast ratio > 8:1).

---

## 5. Verification Checklist
- [ ] Google Fonts in `packages/web/index.html` loads all required font families.
- [ ] CSS token blocks in `packages/web/src/index.css` set authentic colors, fonts, and atmospheres.
- [ ] `THEMES` array in `packages/web/src/components/theme/theme-types.ts` contains accurate font and color metadata for all 11 existing themes.
- [ ] Automated tests verify token presence, font family cascading, and contrast ratios.
- [ ] Zero build errors (`tsc -b && vite build`) and 100% test pass rate.
