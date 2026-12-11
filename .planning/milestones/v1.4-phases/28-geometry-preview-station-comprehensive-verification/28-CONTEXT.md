# Phase 28: Geometry Preview Station & Comprehensive Verification — Context & Decisions

## Architectural Vision
Deliver the interactive Geometry Preview Station (REQ-STN-01) integrated into `ThemeSelector.tsx`, giving users and developers an interactive testbench to test, inspect, and toggle all 4 morphological geometry profiles (`standard`, `chamfered`, `technical`, `cad`) and 6 structural primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`) in real-time. Conduct rigorous automated WCAG 2.4.7/2.4.13 non-rectangular focus ring contrast and WCAG 2.2 target size validation (REQ-STN-02).

## Key Decisions & Implementation Boundaries

### 1. GeometryPreviewStation Component (REQ-STN-01)
- Create `GeometryPreviewStation.tsx` under `packages/web/src/components/theme/`.
- Provide an accessible modal dialog or drawer testbench with:
  - **Geometry Profile Switcher**: Direct buttons to preview `standard`, `chamfered`, `technical`, and `cad` live on the station and root DOM.
  - **Live Primitive Showcase**:
    - Interactive `PolygonTab` row with tabs, badges, and neon pips.
    - Responsive `ChamferCard` showcases with continuous borders and hazard mode.
    - Interactive `MechanicalToggle` switches (sm, md, emerald/amber/ruby LEDs) triggering tactile dual-tone audio (`switch_press` / `switch_release`).
    - Precision `HudFrame`, `CadCrosshairs`, and `DiagnosticCallout` inspection blocks.
  - **Trigger in ThemeSelector**: Add a "Geometry Station" trigger button with an icon in the theme selector menu.

### 2. Comprehensive Automated Verification Suite (REQ-STN-02)
- Create `packages/web/test/geometry-preview-station.test.ts`:
  - Asserts that `ThemeSelector` renders the Preview Station trigger and that `GeometryPreviewStation` opens and renders all 6 morph primitives.
  - Verifies interactive profile switching across the 4 geometry families.
- Create `packages/web/test/morph-wcag-compliance.test.ts`:
  - **WCAG 2.4.7 / 2.4.13 Focus Appearance**: Asserts that `.morph-focus-ring` in `index.css` applies `:focus-visible::before` with matching `clip-path`, outline width >= 2px, and >= 3:1 contrast against surface background.
  - **WCAG 2.2 Target Size**: Asserts that all interactive morph primitives (`PolygonTab`, `MechanicalToggle` sm & md, trigger buttons) enforce minimum 24x24 CSS pixel bounding envelopes.
  - **ARIA Semantics**: Verifies that `MechanicalToggle` renders `<button role="switch">` with dynamic `aria-checked="true"|"false"`.
