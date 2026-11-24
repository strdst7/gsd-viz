# Phase 30 Discussion Log — Authentic Thematic Refactoring of Existing Themes

## Context & Scope
Milestone v1.5: Authentic Thematic Morphologies & Expanded UI Style Engine
Phase 30: Authentic Thematic Refactoring of Existing Themes
Date: 2026-11-25

---

## User Inquiries & Decisions

### 1. Cyberpunk Accent Palette & Hierarchy
- **Question**: For the authentic `cyberpunk` refactoring, which primary accent hierarchy best captures the sample theme origin?
- **User Selection**: **(Recommended) Cyber Neon Yellow (`#ffee00`) as primary accent with Cyber Cyan (`#00f0ff`) and Electric Purple (`#b026ff`) for tiers, matching authentic 2077 inventory UI.**
- **Rationale**: The sample `cyberpunk_hud_inventory_interface_dark.html` establishes the iconic Cyberpunk 2077 inventory styling where high-tier equipment, active cursors, and primary status markers are vibrant Neon Yellow (`#ffee00`), backed by pitch black/dark slate surfaces (`#0a0910`, `#14121d`), with tier slots accented in Electric Purple (`#b026ff`) and Cyber Cyan (`#00f0ff`).

### 2. CRT Terminal Phosphor Monitor Simulation Intensity
- **Question**: How intensely should the authentic CRT phosphor monitor effects be applied to the `terminal` theme?
- **User Selection**: **(Recommended) Full CRT treatment: Scanline overlay, ambient phosphor text-shadow glow, and subtle edge vignette on all surfaces in terminal mode.**
- **Rationale**: Sourced from `industrial_telemetry_crt_phosphor_terminal_rack.html`. Phosphor green (`#00ff66`) on near-black canvas (`#060907`), paired with `VT323` and `Chivo Mono` fonts, a scanline pattern overlay, text-shadow glow (`0 0 6px var(--accent-glow)`), and edge vignette creates the visceral illusion of a physical green-screen cathode-ray tube terminal without degrading reading legibility.

### 3. Editorial Paper Typography & Layout Mode
- **Question**: For the `paper` theme refactoring, how should the authentic editorial typography hierarchy be structured?
- **User Selection**: **(Recommended) Hybrid Editorial: Newsreader serif for headlines/card titles, Plus Jakarta Sans for body copy, and JetBrains Mono for metadata badges and stamps.**
- **Rationale**: Sourced from `warm_executive_editorial_hardware_briefing.html` and `brutalist_financial_audit_ledger.html`. Pairing `Newsreader` (serif italic/semibold) for editorial headlines with `Plus Jakarta Sans` for body copy guarantees pristine publication-grade typography while preserving optimal reading cadence, complemented by `JetBrains Mono` for stamps, dates, and forensic audit badges.

---

## Technical Directives Derived from Decisions
1. **Font Loading**: Add Google Fonts CDN link to `packages/web/index.html` importing `VT323`, `Chivo Mono`, `Newsreader`, `Plus Jakarta Sans`, `Space Mono`, `Space Grotesk`, and `JetBrains Mono`.
2. **CSS Custom Properties**: Update `packages/web/src/index.css` under each `[data-theme]` block with accurate fonts, background surfaces, glowing borders, CRT textures, and accent hierarchies.
3. **Theme Registry**: Update `THEMES` in `packages/web/src/components/theme/theme-types.ts` with accurate metadata, preview colors, accent colors, and font declarations (`fontHeadline`, `fontBody`, `fontMono`).
4. **Drafting & CAD**: Refactor `blueprint_cad` and `blueprint` with ISO drafting grid lines, crosshair calipers, drawing title blocks, and `Space Grotesk` / `JetBrains Mono`.
5. **Wipeout & Tokyo**: Ensure `wipeout_light`, `wipeout_dark`, and Tokyo themes (`tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`) strictly maintain their AG-racing telemetry badges and high-radiance neon styling.
