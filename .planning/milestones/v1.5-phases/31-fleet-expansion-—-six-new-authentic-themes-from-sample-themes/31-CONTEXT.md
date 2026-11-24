# Phase 31 Context — Fleet Expansion: Six New Authentic Themes from Sample Themes

## Phase Overview
- **Phase**: 31
- **Name**: Fleet Expansion — Six New Authentic Themes from Sample Themes
- **Milestone**: v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine
- **Target Themes Added**:
  1. `imperial_bridge` (REQ-THEME-01)
  2. `sgi_irix` (REQ-THEME-02)
  3. `dieter_rams` (REQ-THEME-03)
  4. `scada_defense` (REQ-THEME-04)
  5. `analog_audio` (REQ-THEME-05)
  6. `plc_factory` (REQ-THEME-06)

---

## Thematic Taxonomy & Specifications

### 1. `imperial_bridge`
- **Origin**: `sample_themes/imperial_bridge_tactical_console.html`
- **Category**: `Sci-Fi & Terminal`
- **Geometry**: `monolithic` (40px asymmetric chamfer)
- **Colors**:
  - Canvas: `#08090b`
  - Surface: `#12141a`
  - Muted: `#090a0d`
  - Border Subtle: `#222632`
  - Border Glow: `#ff1e38`
  - Primary Accent: `#ff1e38` (Empire Blood Red)
  - Secondary Accent: `#3fe0d0` (Tactical Cyan)
  - Glow: `rgba(255, 30, 56, 0.55)`
- **Typography**:
  - Headline: `'Orbitron', sans-serif`
  - Body: `'Rajdhani', sans-serif`
  - Mono: `'Share Tech Mono', monospace`

### 2. `sgi_irix`
- **Origin**: `sample_themes/irix_6_5_4dwm_unix_workstation_simulator.html`
- **Category**: `Tactile & Hardware`
- **Geometry**: `motif` (3D beveled inset/outset border)
- **Colors**:
  - Canvas: `#2d4852` (SGI Slate Teal)
  - Surface: `#4a6874` (Motif Panel)
  - Muted: `#38515c`
  - Border Subtle: `#8ea8b3`
  - Border Glow: `#f8cf48` (SGI Amber)
  - Primary Accent: `#f8cf48` (SGI Amber)
  - Secondary Accent: `#3fe0d0` (SGI Cyan)
  - Glow: `rgba(248, 207, 72, 0.4)`
- **Typography**:
  - Headline: `'IBM Plex Sans', sans-serif`
  - Body: `'IBM Plex Sans', sans-serif`
  - Mono: `'Chivo Mono', monospace`

### 3. `dieter_rams`
- **Origin**: `sample_themes/neo-brutalist-dieter-rams.html`
- **Category**: `Tactile & Hardware`
- **Geometry**: `tactile` (flush matte appliance surfaces)
- **Colors**:
  - Canvas: `#e8e4dc` (Soft Matte Beige)
  - Surface: `#f4f1ea` (Clean Appliance Off-White)
  - Muted: `#d8d4cb`
  - Border Subtle: `#c4c0b6`
  - Border Glow: `#eb8008` (Signal Orange)
  - Primary Accent: `#eb8008` (Signal Orange)
  - Secondary Accent: `#1a1a1a` (Matte Black)
  - Text Primary: `#1a1a1a`
  - Text Muted: `#5c5850`
  - Glow: `rgba(235, 128, 8, 0.3)`
- **Typography**:
  - Headline: `'Plus Jakarta Sans', sans-serif`
  - Body: `'Plus Jakarta Sans', sans-serif`
  - Mono: `'Chivo Mono', monospace`

### 4. `scada_defense`
- **Origin**: `sample_themes/strategic_defense_telemetry_scada_command_console.html`
- **Category**: `Sci-Fi & Terminal`
- **Geometry**: `technical`
- **Colors**:
  - Canvas: `#05080c` (NORAD Bunker Black)
  - Surface: `#0c1219`
  - Muted: `#141d27`
  - Border Subtle: `#1a2c3d`
  - Border Glow: `#00e5ff` (Radar Cyan)
  - Primary Accent: `#00e5ff` (Radar Cyan)
  - Secondary Accent: `#ff1744` (DEFCON 1 Red)
  - Glow: `rgba(0, 229, 255, 0.4)`
- **Typography**:
  - Headline: `'Chakra Petch', sans-serif`
  - Body: `'Orbitron', sans-serif`
  - Mono: `'Share Tech Mono', monospace`

### 5. `analog_audio`
- **Origin**: `sample_themes/analog_audio_mastering_tape_deck_simulator.html`
- **Category**: `Tactile & Hardware`
- **Geometry**: `tactile`
- **Colors**:
  - Canvas: `#121215` (Gunmetal Faceplate)
  - Surface: `#1b1b22` (Chassis Rack)
  - Muted: `#252530`
  - Border Subtle: `#363645`
  - Border Glow: `#ffaa00` (Warm Incandescent Amber)
  - Primary Accent: `#ffaa00` (Warm Tube Amber)
  - Secondary Accent: `#ff3344` (VU Overload Red)
  - Glow: `rgba(255, 170, 0, 0.45)`
- **Typography**:
  - Headline: `'Playfair Display', serif`
  - Body: `'Space Grotesk', sans-serif`
  - Mono: `'Chivo Mono', monospace`

### 6. `plc_factory`
- **Origin**: `sample_themes/japanese_industrial_plc_factory_hmi_simulator.html`
- **Category**: `Tactile & Hardware`
- **Geometry**: `tactile`
- **Colors**:
  - Canvas: `#2b2d30` (Factory Grey Casing)
  - Surface: `#383b40` (Membrane Panel)
  - Muted: `#44484f`
  - Border Subtle: `#555a63`
  - Border Glow: `#ffcc00` (Safety Warning Yellow)
  - Primary Accent: `#ffcc00` (Safety Warning Yellow)
  - Secondary Accent: `#00e676` (PLC Status Run Green)
  - Glow: `rgba(255, 204, 0, 0.4)`
- **Typography**:
  - Headline: `'Teko', sans-serif`
  - Body: `'Noto Sans JP', sans-serif`
  - Mono: `'Share Tech Mono', monospace`

---

## Integration Contract
- Add all 6 themes to `AppTheme` union and `THEMES` list in `theme-types.ts`.
- Add all 6 themes to `VALID_THEMES` set.
- Add CSS custom properties in `index.css` for each new theme.
- Add Google Fonts for `Orbitron`, `IBM Plex Sans`, `Chakra Petch`, `Playfair Display`, `Teko`, and `Noto Sans JP` in `index.html`.
- Update `ThemeSelector.tsx` to support 4 lineage groupings.
- Verify through unit tests and full workspace test suite.
