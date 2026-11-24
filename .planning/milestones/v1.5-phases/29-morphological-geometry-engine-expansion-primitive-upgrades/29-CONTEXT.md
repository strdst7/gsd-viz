# Phase 29: Morphological Geometry Engine Expansion & Primitive Upgrades - Context

**Gathered:** 2026-11-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 29 expands the core morphological theming engine and its polymorphic primitives (`ChamferCard`, `PolygonTab`, `HudFrame`) so the system can physically model the diverse shapes, cuts, borders, and textures of all authentic themes derived from `sample_themes`. It establishes the root `[data-geometry="..."]` contracts, CSS custom properties, and internal primitive rendering paths without inducing layout shifts (CLS = 0).

</domain>

<decisions>
## Implementation Decisions

### 1. Geometry Profile Taxonomy & Cascade
- **D-01:** Expand `ThemeGeometryType` in `packages/web/src/components/theme/theme-types.ts` from 4 to 10 discrete profiles:
  `'standard' | 'chamfered' | 'technical' | 'cad' | 'crt' | 'cyberpunk' | 'editorial' | 'motif' | 'monolithic' | 'tactile'`.
  — **Reversibility:** costly — touches theme definitions, type guards, and root CSS cascade rules.
- **D-02:** Declare discrete `[data-geometry="..."]` blocks in `packages/web/src/index.css` defining geometry variables for each profile:
  `--theme-clip-cut`, `--geo-clip-card`, `--geo-radius`, `--geo-border-width`, `--geo-chamfer`, `--geo-bracket-display`, `--geo-scanlines`, `--geo-shadow`, `--geo-safe-pad-left`, `--geo-safe-pad-right`.

### 2. 3D Bevels & CRT Visual Effects Architecture
- **D-03:** For `motif` (90s SGI IRIX), render 3D high-relief beveled borders directly on `ChamferCard` and container carriers using native multi-tone CSS borders (`border-t` / `border-l` highlight, `border-b` / `border-r` shadow). Zero runtime wrappers, zero CLS.
- **D-04:** For `crt` (Phosphor terminal), render CRT scanline raster lines and screen edge curvature vignetting via CSS `:after` pseudo-elements with `pointer-events: none` and `repeating-linear-gradient`. Text elements inherit glowing phosphor text-shadow.

### 3. Safe Padding & Text Overflow Protection
- **D-05:** Establish CSS geometry variables `--geo-safe-pad-left` and `--geo-safe-pad-right` tailored per geometry (e.g. 40px left / 28px right for `monolithic` asymmetric cuts; 14px for `cyberpunk` notches; 0px for `standard`).
- **D-06:** `ChamferCard` and `PolygonTab` automatically apply this safe padding internally so that buttons, headers, and body prose never collide with clipped polygon borders.

### 4. Zero Cumulative Layout Shift (CLS) Enforcement
- **D-07:** Preserve invariant height bounding envelopes (`h-14` header, `h-10` tabs, standard card paddings) across all 10 geometry profiles. Border width variations are absorbed within padding or box-sizing to strictly guarantee CLS = 0.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design Systems & Sample Themes
- `sample_themes/` — The 16 reference HTML design systems defining exact visual styles.
- `sample_themes/cyberpunk_hud_inventory_interface_dark.html` — Notch cuts and cyber slot geometry.
- `sample_themes/industrial_telemetry_crt_phosphor_terminal_rack.html` — CRT scanlines and phosphor glow.
- `sample_themes/irix_6_5_4dwm_unix_workstation_simulator.html` — 3D beveled borders and Motif window styling.
- `sample_themes/imperial_bridge_tactical_console.html` — 40px asymmetric monolithic chamfers.
- `sample_themes/warm_executive_editorial_hardware_briefing.html` — Editorial paper rules and audit stamps.
- `sample_themes/neo-brutalist-dieter-rams.html` — Matte appliance surfaces, speaker grilles, and rocker switches.

### Codebase Architecture & Token Guidelines
- `THEME_GUIDELINE.md` — Mandatory architectural contract for themes and dual-mode styling.
- `packages/web/src/components/theme/theme-types.ts` — Theme definitions and `ThemeGeometryType` union.
- `packages/web/src/index.css` — CSS custom properties and `data-geometry` cascade blocks.
- `packages/web/src/components/ui/morph/ChamferCard.tsx` — Polymorphic card with twin-layer nested clipping.
- `packages/web/src/components/ui/morph/PolygonTab.tsx` — Polymorphic tabs with polygon clipping.
- `packages/web/src/components/ui/morph/HudFrame.tsx` — Precision framing and corner brackets.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ChamferCard.tsx`: Twin-layer nested clipping inset stack already implements continuous 1px/2px borders for 45° chamfers.
- `PolygonTab.tsx`: Tab clipping with status pips and polygon-matching focus rings.
- `HudFrame.tsx`: Corner brackets and dimension tick marks.
- `CadCrosshairs.tsx`: Precision drafting calipers.

### Established Patterns
- Root attribute cascade: `html[data-geometry="..."]` controls geometry independent of `data-theme`.
- CSS variable inheritance: semantic fallback tokens in `:root` overridden per geometry profile.

### Integration Points
- `packages/web/src/components/theme/theme-types.ts`: `ThemeGeometryType` and `getThemeGeometry`.
- `packages/web/src/index.css`: `[data-geometry="..."]` rules.
- `packages/web/src/components/ui/morph/*`: Polymorphic primitives rendering paths.

</code_context>

<specifics>
## Specific Ideas

- Imperial console requires `polygon(40px 0, 100% 0, 100% calc(100% - 25px), calc(100% - 25px) 100%, 0 100%, 0 40px)`.
- Cyberpunk inventory slots use dual-angle notches: `polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))`.
- CRT requires scanline raster simulation using repeating linear gradients and green phosphor glow.

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed strictly within Phase 29 scope.

</deferred>

---

*Phase: 29-Morphological Geometry Engine Expansion & Primitive Upgrades*
*Context gathered: 2026-11-25*
