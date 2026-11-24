# Phase 30 Context — Authentic Thematic Refactoring of Existing Themes

## Phase Overview
- **Phase**: 30
- **Name**: Authentic Thematic Refactoring of Existing Themes
- **Milestone**: v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine
- **Target Themes**: `cyberpunk`, `terminal`, `paper`, `blueprint`, `blueprint_cad`, `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`
- **Requirements**: REQ-STYLE-01, REQ-STYLE-02, REQ-STYLE-03, REQ-STYLE-04, REQ-STYLE-05

---

## Thematic Design Contracts & Authentic Sources

### 1. `cyberpunk` (REQ-STYLE-01)
- **Source**: `sample_themes/cyberpunk_hud_inventory_interface_dark.html`
- **Canvas / Surfaces**:
  - Canvas: `#0a0910`
  - Surface: `#14121d`
  - Muted Surface: `#1f1b2b`
  - Subtle Border: `#332d47`
- **Accents**:
  - Primary Accent: `#ffee00` (Cyber Neon Yellow)
  - Secondary Accent: `#00f0ff` (Cyber Cyan)
  - Tertiary Accent: `#b026ff` (Electric Purple)
  - Accent Glow: `rgba(255, 238, 0, 0.4)`
- **Typography**:
  - Headline: `'Space Mono', monospace`
  - Body: `'JetBrains Mono', monospace`
  - Mono: `'JetBrains Mono', monospace`
- **Geometry**: `cyberpunk` (dual-angle 45° notch slots, 12px cutouts)

### 2. `terminal` (REQ-STYLE-02)
- **Source**: `sample_themes/industrial_telemetry_crt_phosphor_terminal_rack.html`
- **Canvas / Surfaces**:
  - Canvas: `#060907`
  - Surface: `#0a120c`
  - Muted Surface: `#0f1a11`
  - Subtle Border: `#17331b`
  - Glow Border: `#00ff66`
- **Accents**:
  - Primary Accent: `#00ff66` (Phosphor Green P1)
  - Secondary Accent: `#ffb000` (CRT Amber)
  - Accent Glow: `rgba(0, 255, 102, 0.4)`
- **Typography**:
  - Headline: `'VT323', monospace`
  - Body: `'Chivo Mono', monospace`
  - Mono: `'VT323', monospace`
- **Visual Texture**:
  - Text Shadow: `0 0 6px rgba(0, 255, 102, 0.45)`
  - Scanline Texture: Repeating linear gradient scanline overlay (`--geo-scanlines: 1`)
  - Screen Vignette: Radial curvature gradient at container perimeter
- **Geometry**: `crt`

### 3. `paper` (REQ-STYLE-03)
- **Source**: `sample_themes/warm_executive_editorial_hardware_briefing.html` & `brutalist_financial_audit_ledger.html`
- **Canvas / Surfaces**:
  - Canvas: `#fcfbf7` (warm ivory newsprint)
  - Surface: `#ffffff`
  - Muted Surface: `#f4f1ea`
  - Subtle Border: `#e7e5e4` (crisp hairline rule)
  - Glow Border: `#0284c7` (ink highlight blue)
- **Accents**:
  - Primary Accent: `#0284c7` (Ink Blue)
  - Secondary Accent: `#991b1b` (Wax Stamp Crimson)
  - Accent Glow: `rgba(2, 132, 199, 0.15)`
- **Typography**:
  - Headline: `'Newsreader', Georgia, serif`
  - Body: `'Plus Jakarta Sans', sans-serif`
  - Mono: `'JetBrains Mono', monospace`
- **Visual Texture**:
  - Thin 1px solid hairline dividers
  - Editorial column hierarchy
- **Geometry**: `editorial`

### 4. `blueprint` & `blueprint_cad` (REQ-STYLE-04)
- **Source**: `sample_themes/architectural_blueprint_cad_spec_sheet.html`
- **Canvas / Surfaces**:
  - Canvas: `#070e1c` (ISO technical drafting navy)
  - Surface: `#0b172a`
  - Muted Surface: `#13253d`
  - Subtle Border: `#1e3a5f`
  - Glow Border: `#38bdf8`
- **Accents**:
  - Primary Accent: `#38bdf8` (Drafting Cyan)
  - Secondary Accent: `#f59e0b` (Calipre Amber)
  - Accent Glow: `rgba(56, 189, 248, 0.3)`
- **Typography**:
  - Headline: `'Space Grotesk', sans-serif`
  - Body: `'JetBrains Mono', monospace`
  - Mono: `'JetBrains Mono', monospace`
- **Visual Texture**:
  - 24px precision CAD grid overlay (`rgba(56, 189, 248, 0.08)`)
  - Drafting crosshair markers (`+`)
- **Geometry**: `cad` / `technical`

### 5. `wipeout_light`, `wipeout_dark`, `tokyo_*` (REQ-STYLE-05)
- **Source**: `sample_themes/wipeout_enterprise_dashboard.html` & `sample_themes/tokyo_neo_noir_cyber_street_terminal.html`
- **Fonts**:
  - Headline: `'Barlow Condensed', sans-serif`
  - Body: `'Rajdhani', sans-serif`
  - Mono: `'Share Tech Mono', monospace`
- **Geometry**: `chamfered`
- **Accents & Telemetry**:
  - Wipeout: Pure `#ff001e` racing red, `#002244` telemetry blue, high-contrast monochrome framing
  - Tokyo Shinjuku: `#ff007f` neon magenta & `#00f5ff` electric cyan
  - Tokyo Akihabara: `#00ff66` neon lime & `#9900ff` cyber purple
  - Tokyo Ginza: `#ff1744` laser crimson & `#00e5ff` ice blue

---

## Implementation Targets
1. `packages/web/index.html`: Expand Google Fonts `<link>` stylesheet to bundle:
   `Barlow Condensed`, `Rajdhani`, `Share Tech Mono`, `VT323`, `Chivo Mono`, `Newsreader`, `Plus Jakarta Sans`, `Space Mono`, `Space Grotesk`, `JetBrains Mono`.
2. `packages/web/src/index.css`:
   - Overhaul `[data-theme="cyberpunk"]`, `[data-theme="terminal"]`, `[data-theme="paper"]`, `[data-theme="blueprint"]`, `[data-theme="blueprint_cad"]`, `[data-theme="wipeout_light"]`, `[data-theme="wipeout_dark"]`, `[data-theme="tokyo_*"]`.
   - Add CRT phosphor text-shadow and scanline overlay rules for `[data-theme="terminal"]`.
   - Add Newsreader serif typography styling for `[data-theme="paper"] .markdown-body` and headings.
   - Add CAD drafting grid and crosshair styling for `[data-theme="blueprint_cad"]`.
3. `packages/web/src/components/theme/theme-types.ts`:
   - Update `THEMES` entries with `fontHeadline`, `fontBody`, `fontMono`, and authentic preview colors.
4. Comprehensive verification test suite for theme token integrity and font consistency.
