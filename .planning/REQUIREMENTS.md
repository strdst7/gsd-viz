# Requirements — Milestone v1.4: Morphological Theme Engine & Structural Component Geometry

## Milestone Goal

Transform `gsd-viz` from color-token switching into a true physical and morphological design system across all 11 themes with zero new runtime dependencies. Introduce responsive polygon cuts, razor-sharp twin-layer borders, skeuomorphic mechanical switches, and precision CAD calipers while strictly preventing layout shifts, visual clipping artifacts, and accessibility regressions.

---

## Requirements

### 1. Geometry Architecture & Token Foundation (GEO)
- [x] **REQ-GEO-01**: Root `data-geometry` attribute (`standard`, `chamfered`, `technical`, `cad`) on `<html>` dynamically driven by active theme selection.
- [x] **REQ-GEO-02**: CSS custom properties for geometric cuts (`--theme-clip-cut`), border widths, safe padding slots, and corner brackets declared in `index.css`.
- [x] **REQ-GEO-03**: Spatial layout bounding envelopes (`h-14`, `h-10`) to guarantee zero Cumulative Layout Shift (CLS) when switching between disparate theme geometries.

### 2. Polymorphic Component Primitives Suite (PRIM)
- [x] **REQ-PRIM-01**: Implement `PolygonTab` with asymmetric 45° cut angles, status notches, indicator pips, and responsive wrapping in `packages/web/src/components/ui/morph/`.
- [x] **REQ-PRIM-02**: Implement `ChamferCard` using twin-layer nested `clip-path` inset rendering for razor-sharp continuous 1px/2px borders across arbitrary aspect ratios.
- [x] **REQ-PRIM-03**: Implement `MechanicalToggle` (Operate/Read mode switch & audio toggle) with 3D skeuomorphic bevels, knurled grip, LED jewel lamp, and tactile press displacement.
- [x] **REQ-PRIM-04**: Implement `HudFrame` & `CadCrosshairs` with precision corner brackets (`┌ ┘`), crosshair calipers, and dimension ticks for Technical and CAD themes.
- [x] **REQ-PRIM-05**: Implement `DiagnosticCallout` with 45° angled leader lines and micro-telemetry status badges.

### 3. Telemetry Audio Engine Hardening (AUD)
- [ ] **REQ-AUD-01**: 60ms hover debounce and 4-voice concurrency limiter in `telemetry-sound.ts` to prevent audio crackle and GC pauses during rapid interaction.
- [ ] **REQ-AUD-02**: Dedicated mechanical switch sound profile with sub-16ms dual-tone actuation on `onPointerDown` and latch release on `onPointerUp`.

### 4. Pervasive Shell Adoption (SHL)
- [ ] **REQ-SHL-01**: Refactor `ViewModeTabs.tsx` to adopt `PolygonTab`, eliminating legacy hardcoded theme checks.
- [ ] **REQ-SHL-02**: Refactor `PlanInspectorDrawer.tsx` and `BottomTelemetryBar.tsx` with `ChamferCard` and `HudFrame` borders.
- [ ] **REQ-SHL-03**: Upgrade modal shells (`HealthStationModal`, `CommandPalette`, `CreatePhaseModal`) with decoupled visual backgrounds to prevent popover and tooltip clipping.

### 5. Geometry Preview Station & Verification (STN)
- [ ] **REQ-STN-01**: Interactive Geometry Preview Station within `ThemeSelector.tsx` to inspect live primitives, test switch actuation, and toggle geometry profiles.
- [ ] **REQ-STN-02**: Automated test coverage verifying `:focus-visible` polygon focus rings, WCAG 2.2 target sizes, and theme geometry switching.

---

## Future Requirements (Deferred to v1.5+)

- **REQ-FUT-01**: Real-time team presence and remote cursors broadcast via WebSocket/SSE.
- **REQ-FUT-02**: Hardware-accelerated minimap viewport navigation for 2D Plan and Macro graphs.
- **REQ-FUT-03**: User-customizable polygon cut depths and custom angle sliders in UI settings.

---

## Out of Scope

- 3D WebGL cosmos node morphology changes (Three.js instanced meshes remain unchanged).
- CSS Canvas 2D card rendering (rejected due to text accessibility and memory overhead).
- Third-party heavy animation libraries (Framer Motion / Arwes rejected to preserve zero bundle weight and avoid React 19 incompatibilities).

---

## Traceability

| Requirement | Phase | Status |
|:---|:---|:---:|
| REQ-GEO-01 | Phase 24 | Completed |
| REQ-GEO-02 | Phase 24 | Completed |
| REQ-GEO-03 | Phase 24 | Completed |
| REQ-PRIM-01 | Phase 25 | Completed |
| REQ-PRIM-02 | Phase 25 | Completed |
| REQ-PRIM-03 | Phase 25 | Completed |
| REQ-PRIM-04 | Phase 25 | Completed |
| REQ-PRIM-05 | Phase 25 | Completed |
| REQ-AUD-01 | Phase 26 | Completed |
| REQ-AUD-02 | Phase 26 | Completed |
| REQ-SHL-01 | Phase 27 | Completed |
| REQ-SHL-02 | Phase 27 | Completed |
| REQ-SHL-03 | Phase 27 | Completed |
| REQ-STN-01 | Phase 28 | Completed |
| REQ-STN-02 | Phase 28 | Completed |
