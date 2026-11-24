# Phase 25 Context: Polymorphic Structural Primitives Suite

**Phase:** 25
**Goal:** Deliver a standalone, reusable suite of non-rectangular geometric UI components in `packages/web/src/components/ui/morph/` with continuous borders, 3D tactile controls, and accessible focus rings.
**Date:** 2026-11-24

---

## 1. Locked Decisions

### Component Primitives Suite
All components located under `packages/web/src/components/ui/morph/`:
1. `ChamferCard.tsx`:
   - Twin-Layer CSS Inset Stack: Outer container acting as border carrier with `padding: var(--geo-border-width, 1px)` and outer `clip-path`; inner container holding surface background with matching `clip-path`.
   - Supports single-cut (bottom-right 45°), dual-diagonal (top-left & bottom-right), and rectangular fallback for `standard` geometry.
   - Hazard warning accent stripe support (`hazard?: boolean`).
2. `PolygonTab.tsx`:
   - Asymmetric 45° cut tab with status notches (`[AG]`, `[01]`), neon pips, active states, and audio telemetry integration on click.
   - Responsive flex-wrap support with invariant `h-8` height envelope.
3. `MechanicalToggle.tsx`:
   - 3D Beveled Rocker switch: perspective rotation (`perspective(400px) rotateX(...)`), knurled grip ridges, recessed bevel trench, corner hex screws, glowing LED jewel lamp (emerald/amber/ruby).
   - Operates as accessible `<button role="switch">` with `aria-checked`.
   - Fires `onPointerDown` immediate mechanical sound and `onPointerUp` reset sound.
4. `HudFrame.tsx` & `CadCrosshairs.tsx`:
   - Fixed-dimension SVG vector overlays (`vector-effect="non-scaling-stroke"`) for technical targeting brackets (`┌ ┘`), crosshairs, and dimension ticks.
   - Conditionally activated under `technical` and `cad` geometry profiles.
5. `DiagnosticCallout.tsx`:
   - Floating status badges connected by 45° angled leader lines displaying formatted register memory addresses (`0x7F2A`) and micro-telemetry readouts.

### Accessibility (a11y) & Focus Ring Architecture
- In order to comply with WCAG 2.4.7 and 2.4.13 without rectangular focus clipping, interactive polygon elements render focus rings via `:focus-visible::before` styled with matching `clip-path` and high-contrast outline glow (≥ 3:1 contrast).
- All interactive controls maintain minimum 24x24px / 44x44px touch target bounds.

---

## 2. Deferred Ideas
- Interactive 3D knob rotating dials (deferred to future milestone).

## 3. Scope Boundaries
- Phase 25 builds the primitives and verifies them with isolated unit and component tests.
- Pervasive adoption into Header, Drawers, and Modals is handled in Phase 27.
- Audio synthesis hardening is handled in Phase 26.
