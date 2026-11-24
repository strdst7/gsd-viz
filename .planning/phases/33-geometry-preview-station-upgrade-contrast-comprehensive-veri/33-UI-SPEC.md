# Phase 33 UI Design Contract — Geometry Preview Station Upgrade, Contrast & Comprehensive Verification

## 1. Specification Overview
- **Phase**: 33
- **Title**: Geometry Preview Station Upgrade, Contrast & Comprehensive Verification
- **Scope**: Upgrade `GeometryPreviewStation` and `ThemeSelector` to showcase all 17 authentic themes (`THEMES`) and 10 morphological profiles (`ThemeGeometryType`) alongside live interactive Phase 32 tactile controls (`VuMeter`, `AuditStampBadge`, `ChevronTicker`, `SpeakerGrille`, `RockerSwitch`), while ensuring strict WCAG 2.2 AA contrast and zero-CLS invariance across the full matrix.
- **Target Files**:
  - `packages/web/src/components/theme/GeometryPreviewStation.tsx`
  - `packages/web/src/components/theme/ThemeSelector.tsx`
  - `packages/web/src/index.css` (muted-text / accessibility fine-tuning if needed without breaking legacy assertions)
  - `packages/web/test/geometry-preview-station.test.ts` (expanded or complementary suite)
  - `packages/web/test/theme-wcag-matrix.test.ts`
  - `packages/web/test/theme-switching-cls-matrix.test.ts`

---

## 2. Component Design Contracts

### 2.1 `GeometryPreviewStation`
- **Preserved Contract (Zero Breaking Changes)**:
  - Retains `role="dialog"`, `aria-modal="true"`, header `"GEOMETRY // PREVIEW STATION"`, returns `null` when `!isOpen`.
  - Retains all 4 original geometry labels (`Standard`, `Chamfered`, `Technical`, `Blueprint CAD`) and showcases (`PolygonTab`, `MechanicalToggle`, `ChamferCard`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`).
- **Upgraded Showcase Contract (D-01, D-02)**:
  - **All 10 Morphology Profiles**: Interactive selector covering `standard`, `chamfered`, `technical`, `cad`, `crt`, `cyberpunk`, `editorial`, `motif`, `monolithic`, `tactile`.
  - **All 17 Themes by Category**: Category-grouped quick-preview selector (`THEME_CATEGORIES` × `THEMES`) updating the local workbench preview `data-theme` + `data-geometry` immediately, plus an `"Apply to Workspace"` button calling `setTheme(previewTheme)`.
  - **Bespoke Tactile Controls Workbench (Section 6)**:
    - `VuMeter` driven by an interactive level slider (`0..100`) and animated ballistics toggle.
    - `AuditStampBadge` showcasing `PASSED`, `AUDITED`, `CONFIDENTIAL`, `DRAFT` presets cleanly on preview surfaces.
    - `ChevronTicker` showcasing tactical telemetry track (`chevron`, `arrow`, `blocks`, `dots`).
    - `SpeakerGrille` & `RockerSwitch` showcasing Dieter Rams industrial appliance hardware controls.
  - **Live Token Scoped Container**: Scopes both `data-theme={previewTheme}` and `data-geometry={selectedGeometry}` on the dialog content shell so CSS custom properties update cleanly inside the preview station without mutating global app state until the user clicks `"Apply Theme"`.

### 2.2 `ThemeSelector`
- **Upgraded Contract (D-03)**:
  - Retains existing `variant="standard" | "wipeout"`, `THEME_CATEGORIES` grouping, and `GeometryPreviewStation` modal trigger.
  - Displays each theme's `geometry` morphology badge pill (uppercase mono micro-label, e.g. `MONOLITHIC`, `CRT`, `MOTIF`, `TACTILE`) next to the theme name inside the dropdown listbox.

---

## 3. WCAG 2.2 AA Contrast & CLS Verification Matrix
- **Dual-Tier Contrast Rules**:
  - `--text-primary` on `--bg-canvas` and `--bg-surface`: `>= 4.5:1` across all 17 themes (`>= 7.0:1` on AAA high-contrast / editorial / terminal themes).
  - `--text-muted` on `--bg-surface`: `>= 4.5:1` across all 17 themes.
  - `--accent-primary` on dark/light surfaces or `--accent-secondary` / `--text-primary` on `--accent-primary`: `>= 3.0:1` (handling authentic high-chroma warm signal orange `#eb8008` in `dieter_rams` paired with dark `#1a1a1a` ink for `>= 7.0:1` interactive contrast).
- **CLS & Runtime Invariance**:
  - All 17 themes (+ legacy `'wipeout'`) mapped to valid `ThemeGeometryType` via `applyThemeToDOM` and `getThemeGeometry`.
  - All 10 geometries render `ChamferCard`, `PolygonTab`, and `GeometryPreviewStation` cleanly via SSR without throwing.
  - Invariant layout envelopes (`h-14` header, `h-10` tabs/footer, `scrollbar-gutter: stable both-edges`) preserved.
