# Requirements — Milestone v1.5: Authentic Thematic Morphologies & Expanded UI Style Engine

## Milestone Goal

Transform the visual appearance and structural component geometries across `gsd-viz` so every theme authentically embodies its namesake and origin from `sample_themes`. Expand the morphological token engine with new geometry profiles, refactor existing themes to match their true visual signatures (CRT scanlines, cyberpunk notches, editorial serif stamps, CAD precision drafting), integrate 6 new authentic themes directly inspired by `sample_themes`, introduce bespoke themed UI controls (VU meters, audit stamps, chevron tickers, rocker switches), and upgrade the Theme Preview Station with comprehensive accessibility and contrast verification.

---

## Requirements

### 1. Morphological Geometry Engine Expansion (MORPH)
- [x] **REQ-MORPH-01**: Expand `ThemeGeometryType` in `theme-types.ts` and root `data-geometry` cascade in `index.css` to support new morphology profiles (`crt`, `cyberpunk`, `editorial`, `motif`, `monolithic`, `tactile`, `scada`, `industrial`).
- [x] **REQ-MORPH-02**: Define CSS custom properties for custom clip-paths, borders, CRT scanlines, screen curvature, and accent tickers (`--geo-clip-card`, `--geo-radius`, `--geo-border-style`, `--geo-shadow`, `--geo-scanlines`, `--geo-accent-ticker`) in `index.css`.
- [x] **REQ-MORPH-03**: Upgrade polymorphic primitives (`ChamferCard`, `PolygonTab`, `HudFrame`) to render expanded morphology geometries (dual-angle notches, 3D beveled borders, CRT frames, asymmetric monolith chamfers) seamlessly without layout shift (CLS = 0).

### 2. Authentic Thematic Refactoring of Existing Themes (STYLE)
- [x] **REQ-STYLE-01**: Refactor `cyberpunk` with dual-angle 45° notch slots, neon cyan/magenta tier frames, cyber grid overlays, and `JetBrains Mono` / `Space Mono` typography.
- [x] **REQ-STYLE-02**: Refactor `terminal` with authentic CRT phosphor green aesthetics: scanline overlay, glowing text-shadow, convex screen vignette, flashing block cursor, and `VT323` / `Chivo Mono` typography.
- [x] **REQ-STYLE-03**: Refactor `paper` with authentic editorial publication aesthetics: `Newsreader` serif headlines, warm ivory canvas (`#fcfbf7`), hairline rule dividers, and forensic ink/wax audit stamps.
- [x] **REQ-STYLE-04**: Refactor `blueprint_cad` and `blueprint` with authentic ISO CAD drafting spec-sheet aesthetics: 24px precision drafting grid, cyan drafting lines, crosshair calipers, and drawing title block headers.
- [x] **REQ-STYLE-05**: Refactor `wipeout_light`, `wipeout_dark`, and Tokyo themes (`tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`) with bespoke angled chamfers, high-contrast racing telemetry badges, and neon radiance.

### 3. New Authentic Themes Sourced from Sample Themes (THEME)
- [x] **REQ-THEME-01**: Implement `imperial_bridge` theme from `imperial_bridge_tactical_console.html` with monolithic 40px asymmetric chamfers, stark gloss black & clinical white, blood-red illuminated tracks, repeating chevron tickers (`▲▼▲▼▲▼`), and `Orbitron` / `Share Tech Mono`.
- [x] **REQ-THEME-02**: Implement `sgi_irix` theme from `irix_6_5_4dwm_unix_workstation_simulator.html` with classic 90s SGI Indigo/O2 Motif 4Dwm 3D beveled borders, copper/teal palette, and `IBM Plex Sans` / `Chivo Mono`.
- [x] **REQ-THEME-03**: Implement `dieter_rams` theme from `neo-brutalist-dieter-rams.html` with soft matte beige & black surfaces, signal orange (`#eb8008`) physical accents, circular perforated speaker grilles, and `Plus Jakarta Sans`.
- [x] **REQ-THEME-04**: Implement `scada_defense` theme from `strategic_defense_telemetry_scada_command_console.html` with DEFCON status matrix, hexagonal radar displays, bunker military telemetry, and `Chakra Petch` / `Orbitron`.
- [x] **REQ-THEME-05**: Implement `analog_audio` theme from `analog_audio_mastering_tape_deck_simulator.html` with dark gunmetal faceplates, warm amber glowing bulb backlights, analog needle meters, and `Playfair Display` / `Chivo Mono`.
- [x] **REQ-THEME-06**: Implement `plc_factory` theme from `japanese_industrial_plc_factory_hmi_simulator.html` with industrial grey/beige casing, membrane buttons, segmented LCD displays, yellow/black hazard stripes, and `Teko` / `Noto Sans JP`.

### 4. Bespoke Themed UI Controls & Tactile Elements (CTRL)
- [x] **REQ-CTRL-01**: Implement `AnalogMeter` / `VuMeter` component with dynamic needle deflection and peak LED bars for audio and telemetry themes.
- [x] **REQ-CTRL-02**: Implement `AuditStampBadge` component with rotated border ink/wax stamps ("CONFIDENTIAL", "AUDITED", "PASSED") for editorial and paper themes.
- [x] **REQ-CTRL-03**: Implement `ChevronTicker` / `StatusTrack` component for military and imperial bridge tactical consoles.
- [x] **REQ-CTRL-04**: Implement `SpeakerGrille` & `RockerSwitch` tactile components for Dieter Rams appliance styling.

### 5. Geometry & Theme Preview Station Upgrade & Verification (PREV)
- [x] **REQ-PREV-01**: Upgrade `GeometryPreviewStation` and `ThemeSelector` to showcase all 17 authentic themes and their respective morphology types with interactive controls.
- [x] **REQ-PREV-02**: Automated WCAG 2.2 AA contrast compliance test suite across all 17 themes (light, dark, CRT, high-contrast, editorial).
- [x] **REQ-PREV-03**: Automated unit & integration tests verifying CLS stability (zero shift across all geometry profiles), zero runtime crashes, and clean theme switching.

---

## Future Requirements (Deferred to v1.6+)

- **REQ-FUT-01**: Real-time team presence and remote cursors broadcast via WebSocket/SSE.
- **REQ-FUT-02**: Hardware-accelerated minimap viewport navigation for 2D Plan and Macro graphs.
- **REQ-FUT-03**: User-customizable polygon cut depths and custom angle sliders in UI settings.

---

## Out of Scope

- 3D WebGL cosmos node geometry changes (Three.js instanced meshes remain unchanged).
- CSS Canvas 2D card rendering (rejected due to text accessibility and memory overhead).
- Third-party heavy animation libraries (Framer Motion / Arwes rejected to preserve zero bundle weight and avoid React 19 incompatibilities).

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REQ-MORPH-01 | Phase 29 | Complete |
| REQ-MORPH-02 | Phase 29 | Complete |
| REQ-MORPH-03 | Phase 29 | Complete |
| REQ-STYLE-01 | Phase 30 | Complete |
| REQ-STYLE-02 | Phase 30 | Complete |
| REQ-STYLE-03 | Phase 30 | Complete |
| REQ-STYLE-04 | Phase 30 | Complete |
| REQ-STYLE-05 | Phase 30 | Complete |
| REQ-THEME-01 | Phase 31 | Complete |
| REQ-THEME-02 | Phase 31 | Complete |
| REQ-THEME-03 | Phase 31 | Complete |
| REQ-THEME-04 | Phase 31 | Complete |
| REQ-THEME-05 | Phase 31 | Complete |
| REQ-THEME-06 | Phase 31 | Complete |
| REQ-CTRL-01 | Phase 32 | Complete |
| REQ-CTRL-02 | Phase 32 | Complete |
| REQ-CTRL-03 | Phase 32 | Complete |
| REQ-CTRL-04 | Phase 32 | Complete |
| REQ-PREV-01 | Phase 33 | Complete |
| REQ-PREV-02 | Phase 33 | Complete |
| REQ-PREV-03 | Phase 33 | Complete |
