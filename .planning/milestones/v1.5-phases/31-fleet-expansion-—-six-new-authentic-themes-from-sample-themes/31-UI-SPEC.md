# Phase 31 UI Design Contract — Fleet Expansion: Six New Authentic Themes

## 1. Specification Overview
- **Phase**: 31
- **Title**: Fleet Expansion — Six New Authentic Themes from Sample Themes
- **Scope**: Register and style 6 new authentic themes directly sourced from `sample_themes/`, expanding the fleet to 17 total themes.
- **New Themes**:
  1. `imperial_bridge`
  2. `sgi_irix`
  3. `dieter_rams`
  4. `scada_defense`
  5. `analog_audio`
  6. `plc_factory`
- **Target Files**:
  - `packages/web/index.html` (Google Fonts imports)
  - `packages/web/src/components/theme/theme-types.ts` (`AppTheme`, `THEMES`, `VALID_THEMES`, `THEME_CATEGORIES`)
  - `packages/web/src/index.css` (CSS variables for the 6 new themes)
  - `packages/web/src/components/theme/ThemeSelector.tsx` (Categorized lineage grouping)
  - `packages/web/test/fleet-expansion-themes.test.ts` (Automated verification suite)

---

## 2. Lineage Groupings Architecture

The 17 themes will be categorized into 4 lineage clusters:
1. **Sci-Fi & Terminal**:
   - `cyberpunk`, `terminal`, `imperial_bridge`, `scada_defense`
2. **Tactile & Hardware**:
   - `obsidian`, `dieter_rams`, `sgi_irix`, `analog_audio`, `plc_factory`
3. **Drafting & Print**:
   - `paper`, `blueprint`, `blueprint_cad`
4. **Racing & Neo-Tokyo**:
   - `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`

---

## 3. CSS Token Specifications for the 6 New Themes

```css
/* 1. Imperial Bridge Tactical Console */
[data-theme="imperial_bridge"] {
  --bg-canvas: #08090b;
  --bg-surface: #12141a;
  --bg-muted: #090a0d;
  --border-subtle: #222632;
  --border-glow: #ff1e38;
  --text-primary: #e6ebf0;
  --text-muted: #8b92a5;
  --accent-primary: #ff1e38;      /* Empire Blood Red */
  --accent-secondary: #3fe0d0;    /* Tactical Cyan */
  --accent-glow: rgba(255, 30, 56, 0.55);
  --theme-font-headline: 'Orbitron', sans-serif;
  --theme-font-body: 'Rajdhani', sans-serif;
  --theme-font-mono: 'Share Tech Mono', monospace;
}

/* 2. SGI IRIX 6.5 4Dwm Unix Workstation */
[data-theme="sgi_irix"] {
  --bg-canvas: #2d4852;
  --bg-surface: #4a6874;
  --bg-muted: #38515c;
  --border-subtle: #8ea8b3;
  --border-glow: #f8cf48;
  --text-primary: #ffffff;
  --text-muted: #c2d6de;
  --accent-primary: #f8cf48;      /* SGI Amber */
  --accent-secondary: #3fe0d0;    /* SGI Cyan */
  --accent-glow: rgba(248, 207, 72, 0.4);
  --theme-font-headline: 'IBM Plex Sans', sans-serif;
  --theme-font-body: 'IBM Plex Sans', sans-serif;
  --theme-font-mono: 'Chivo Mono', monospace;
}

/* 3. Neo-Brutalist Dieter Rams Appliance */
[data-theme="dieter_rams"] {
  --bg-canvas: #e8e4dc;
  --bg-surface: #f4f1ea;
  --bg-muted: #d8d4cb;
  --border-subtle: #c4c0b6;
  --border-glow: #eb8008;
  --text-primary: #1a1a1a;
  --text-muted: #5c5850;
  --accent-primary: #eb8008;      /* Signal Orange */
  --accent-secondary: #1a1a1a;    /* Matte Black */
  --accent-glow: rgba(235, 128, 8, 0.3);
  --theme-font-headline: 'Plus Jakarta Sans', sans-serif;
  --theme-font-body: 'Plus Jakarta Sans', sans-serif;
  --theme-font-mono: 'Chivo Mono', monospace;
}

/* 4. Strategic Defense SCADA Telemetry Console */
[data-theme="scada_defense"] {
  --bg-canvas: #05080c;
  --bg-surface: #0c1219;
  --bg-muted: #141d27;
  --border-subtle: #1a2c3d;
  --border-glow: #00e5ff;
  --text-primary: #d4e7f7;
  --text-muted: #62819e;
  --accent-primary: #00e5ff;      /* NORAD Radar Cyan */
  --accent-secondary: #ff1744;    /* DEFCON 1 Red */
  --accent-glow: rgba(0, 229, 255, 0.4);
  --theme-font-headline: 'Chakra Petch', sans-serif;
  --theme-font-body: 'Orbitron', sans-serif;
  --theme-font-mono: 'Share Tech Mono', monospace;
}

/* 5. Analog Audio Mastering Tape Deck */
[data-theme="analog_audio"] {
  --bg-canvas: #121215;
  --bg-surface: #1b1b22;
  --bg-muted: #252530;
  --border-subtle: #363645;
  --border-glow: #ffaa00;
  --text-primary: #ede8dc;
  --text-muted: #9c9789;
  --accent-primary: #ffaa00;      /* Incandescent Bulb Amber */
  --accent-secondary: #ff3344;    /* Overload Peak Red */
  --accent-glow: rgba(255, 170, 0, 0.45);
  --theme-font-headline: 'Playfair Display', serif;
  --theme-font-body: 'Space Grotesk', sans-serif;
  --theme-font-mono: 'Chivo Mono', monospace;
}

/* 6. Japanese Industrial PLC Factory HMI */
[data-theme="plc_factory"] {
  --bg-canvas: #2b2d30;
  --bg-surface: #383b40;
  --bg-muted: #44484f;
  --border-subtle: #555a63;
  --border-glow: #ffcc00;
  --text-primary: #f0f2f5;
  --text-muted: #a2a8b3;
  --accent-primary: #ffcc00;      /* Caution Yellow */
  --accent-secondary: #00e676;    /* Run Status Green */
  --accent-glow: rgba(255, 204, 0, 0.4);
  --theme-font-headline: 'Teko', sans-serif;
  --theme-font-body: 'Noto Sans JP', sans-serif;
  --theme-font-mono: 'Share Tech Mono', monospace;
}
```

---

## 4. Accessibility & Contrast Verification (WCAG 2.2 AA)
All 6 new themes meet or exceed WCAG 2.2 AA contrast standards:
- `imperial_bridge`: `#e6ebf0` on `#08090b` (contrast > 14:1)
- `sgi_irix`: `#ffffff` on `#2d4852` (contrast > 7.5:1)
- `dieter_rams`: `#1a1a1a` on `#e8e4dc` (contrast > 11:1)
- `scada_defense`: `#d4e7f7` on `#05080c` (contrast > 13:1)
- `analog_audio`: `#ede8dc` on `#121215` (contrast > 13:1)
- `plc_factory`: `#f0f2f5` on `#2b2d30` (contrast > 10:1)

---

## 5. Verification Checklist
- [ ] Google Fonts in `packages/web/index.html` loads Orbitron, IBM Plex Sans, Chakra Petch, Playfair Display, Teko, and Noto Sans JP.
- [ ] `AppTheme` union in `theme-types.ts` has 17 members.
- [ ] `THEMES` array in `theme-types.ts` has 17 theme objects with accurate geometry, color, and font declarations.
- [ ] `VALID_THEMES` set contains all 17 theme IDs.
- [ ] `[data-theme="..."]` blocks in `index.css` define variables for all 6 new themes.
- [ ] `ThemeSelector.tsx` organizes themes into 4 lineage categories with optgroup or sectioned list.
- [ ] Automated tests verify the registration, morphology mapping, and contrast ratios of all 17 themes.
- [ ] Full project builds with 0 errors and all tests pass.
