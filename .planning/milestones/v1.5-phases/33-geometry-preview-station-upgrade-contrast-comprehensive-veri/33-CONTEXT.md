# Phase 33: Geometry Preview Station Upgrade, Contrast & Comprehensive Verification - Context

**Gathered:** 2026-11-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Upgrade `GeometryPreviewStation` and `ThemeSelector` to showcase all 17 authentic themes and 10 morphological geometry profiles with interactive Phase 32 tactile controls (`VuMeter`, `AuditStampBadge`, `ChevronTicker`, `SpeakerGrille`, `RockerSwitch`), and verify the entire 17-theme × 10-geometry fleet with automated WCAG 2.2 AA contrast compliance and zero-CLS theme-switching tests.

</domain>

<decisions>
## Implementation Decisions

### Preview Station & Theme Selector Showcase (REQ-PREV-01)
- **D-01:** Integrated Theme + Morphology Switcher & Tactile Workbench in `GeometryPreviewStation`: allow selecting any of the 17 themes (grouped by `THEME_CATEGORIES`) OR overriding any of the 10 `ThemeGeometryType` profiles (`standard`, `chamfered`, `technical`, `cad`, `crt`, `cyberpunk`, `editorial`, `motif`, `monolithic`, `tactile`), while previewing live CSS tokens (`data-theme` + `data-geometry`) on the workbench container.
- **D-02:** Include a dedicated live Tactile Controls section inside `GeometryPreviewStation` showcasing `VuMeter` (with interactive signal slider/simulation), `AuditStampBadge` (presets), `ChevronTicker`, `SpeakerGrille`, and `RockerSwitch` alongside `PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, and `DiagnosticCallout`.
- **D-03:** Upgrade `ThemeSelector` so each theme row visibly communicates its morphology profile badge (`theme.geometry`) alongside its color swatch and category grouping.

### WCAG 2.2 AA Contrast Verification (REQ-PREV-02)
- **D-04:** Dual-Tier Contrast Matrix across all 17 themes parsed directly from `packages/web/src/index.css`: verify primary body text (`--text-primary`) against both `--bg-canvas` and `--bg-surface` passes `>= 4.5:1` for every theme (with `>= 7.0:1` enforced on high-contrast/editorial/terminal/AAA-eligible themes), and verify `--accent-primary` / UI control borders meet `>= 3.0:1` large-text/UI-component contrast against surface/canvas.

### CLS Stability & Comprehensive Theme Switching Verification (REQ-PREV-03)
- **D-05:** Full 17-Theme & 10-Morphology Matrix automated suite: verify `applyThemeToDOM` sets accurate `data-theme` and `data-geometry` attributes for all 17 themes (+ legacy `'wipeout'` alias), verify `computeChamferPolygon` / `computeTabPolygon` stability and CSS invariances across all 10 geometries, and verify SSR/DOM rendering of `GeometryPreviewStation`, `ThemeSelector`, and all 5 tactile controls across theme transitions without runtime errors.

### Agent Discretion
- Exact grid layout, responsive breakpoints, and interactive signal controls for the `VuMeter` slider / stamp preset toggle inside `GeometryPreviewStation`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Context
- `.planning/ROADMAP.md` §Phase 33 — Success criteria & requirements mapping (`REQ-PREV-01`, `REQ-PREV-02`, `REQ-PREV-03`)
- `.planning/REQUIREMENTS.md` §5 — Requirements definitions for Phase 33
- `.planning/phases/32-bespoke-themed-ui-controls-&-tactile-elements/32-CONTEXT.md` — Phase 32 tactile control specifications

### Source Modules
- `packages/web/src/components/theme/theme-types.ts` — 17-theme catalog, 10 `ThemeGeometryType` profiles, `THEME_CATEGORIES`, `VALID_THEMES`
- `packages/web/src/components/theme/GeometryPreviewStation.tsx` — Existing 4-geometry preview station modal to upgrade
- `packages/web/src/components/theme/ThemeSelector.tsx` — Existing categorized dropdown to enhance with morphology display
- `packages/web/src/components/tactile/index.ts` — Phase 32 bespoke tactile components barrel
- `packages/web/src/index.css` — All 17 `[data-theme="..."]` CSS custom properties and 10 `[data-geometry="..."]` scopes

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `THEME_CATEGORIES` & `THEMES` in `theme-types.ts`: already provide grouped categorization and typography/geometry metadata for all 17 themes.
- `packages/web/src/components/tactile/`: exports `VuMeter`, `AuditStampBadge`, `ChevronTicker`, `SpeakerGrille`, `RockerSwitch` ready for composition.
- `packages/web/src/components/ui/morph/`: exports `PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`.

### Established Patterns
- Zero-CLS decoupled visual shell in `GeometryPreviewStation.tsx` (absolute `ChamferCard` backdrop + foreground `data-geometry` / `data-theme` container).
- Custom `node:test` + `react-dom/server` `renderToStaticMarkup` suites under `packages/web/test/`.
- Backward compatibility invariants: `blueprint_cad` legacy preview colors, `VALID_THEMES.size === 18` (17 themes + `'wipeout'`).

### Integration Points
- `ThemeSelector` opens `GeometryPreviewStation` modal via `isStationOpen`.
- `useProjectStore((s) => s.setTheme)` updates live global theme when applying a theme from the Preview Station.

</code_context>

<specifics>
## Specific Ideas

- Showcase all 10 geometries (`standard`, `chamfered`, `technical`, `cad`, `crt`, `cyberpunk`, `editorial`, `motif`, `monolithic`, `tactile`) and allow one-click "Apply Theme" or quick switching across all 17 themes directly inside the station.
- Parse `[data-theme="..."]` blocks programmatically in the WCAG test suite so contrast checks validate actual shipped CSS tokens in `packages/web/src/index.css` rather than duplicated hardcoded hex values.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 33-geometry-preview-station-upgrade-contrast-comprehensive-verification*
*Context gathered: 2026-11-25*
