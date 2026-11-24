# Phase 11: Wipeout AG-Racing Component Primitives — Context

## Implementation Decisions

### 1. Scope and Source of Truth (WIP-01, WIP-02, WIP-03)
- The visual blueprint is strictly `sample_themes/wipeout_enterprise_dashboard.html`.
- Phase 11 builds the reusable component primitives that Phase 13 (the layout shell) will compose.
- The primitives include:
  1. **`<WipeoutCutBox />` / `.wo-cut-box`**: Chamfered polygon box with clip-path `polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)`. Supports variants (default, active, red, black, dark-blue HUD). Active hover transitions (turns red `#ff001e` with white text and smooth translateY(-1px)).
  2. **`<HudBrackets />` / `.hud-brackets`**: Container wrapper with CSS pseudo-element technical corner brackets (top-left and bottom-right 8x8px 2px solid accents).
  3. **`<TechBorderCorners />` / `.tech-border-corners`**: Corner tick symbols (`┌` and `┘`) monospace brackets.
  4. **`<DottedMeter />` / `.dot-matrix`**: Dotted/matrix progress bar component simulating the "OBJECTIVE SPEED" and telemetry meters from the sample dashboard.
  5. **`<DashedProgressBar />`**: Segmented mechanical dash progress bar simulating the "ACCELERATION PADS" meter from the sample dashboard.
  6. **Interactive Feedback & Audio Telemetry**: Web Audio API synthesizer for lightweight mechanical clicks/telemetry feedback (toggleable via UI sound state, default silent/opt-in) with 60fps red row glows.

### 2. File Organization
- Component primitives live under `packages/web/src/components/wipeout/`:
  - `WipeoutCutBox.tsx`
  - `HudBrackets.tsx`
  - `DottedMeter.tsx`
  - `DashedProgressBar.tsx`
  - `telemetry-sound.ts` (Web Audio API mechanical clicks synthesizer)
  - `index.ts` (barrel export)
- Unit tests live under `packages/web/test/wipeout-primitives.test.ts`.

### 3. Non-Regression & Styling Contract
- Primitives must use Tailwind classes and CSS custom properties mapped to `--wo-red`, `--wo-black`, `--wo-light-gray`, `--wo-row-gray`, `--wo-blue-hud`, and `--wo-green-pass`.
- Graceful rendering across browser engines without layout shift.
