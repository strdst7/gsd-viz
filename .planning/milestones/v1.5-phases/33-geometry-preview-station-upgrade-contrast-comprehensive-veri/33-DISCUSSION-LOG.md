# Phase 33: Geometry Preview Station Upgrade, Contrast & Comprehensive Verification - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-25
**Phase:** 33-geometry-preview-station-upgrade-contrast-comprehensive-verification
**Areas discussed:** Preview Station Showcase, WCAG 2.2 AA Contrast Verification Scope, CLS & Theme-Switching Verification Depth

---

## Preview Station Showcase

| Option | Description | Selected |
|--------|-------------|----------|
| Integrated Theme + Morphology Switcher & Tactile Workbench | Select any of the 17 themes (grouped by category) OR override any of the 10 morphology profiles, with a dedicated live Tactile Controls section showcasing VuMeter, AuditStampBadge, ChevronTicker, SpeakerGrille, and RockerSwitch alongside PolygonTab, ChamferCard, and HudFrame | ✓ |
| Dual-Mode Tabs | Separate "Morphologies" tab and "Tactile Controls" tab inside the modal to keep vertical scroll minimal | |
| Preview-Only Gallery | Display static cards for all 17 themes side-by-side without live interactive switching inside the modal | |

**User's choice:** Integrated Theme + Morphology Switcher & Tactile Workbench
**Notes:** Selected recommended unified workbench preserving zero-CLS inspection across both themes and geometries.

---

## WCAG 2.2 AA Contrast Verification Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Dual-Tier Matrix (AAA/AA + Large/Border) | Verify primary text on canvas & surface >= 4.5:1 (with >= 7.0:1 checked on high-contrast/editorial/terminal themes), and accent/muted/border tokens >= 3.0:1 across all 17 themes | ✓ |
| Uniform AA Baseline | Enforce strictly >= 4.5:1 for primary text and >= 3.0:1 for accents across all 17 themes without theme-specific AAA tiers | |
| Surface-Only Check | Verify primary text on --bg-canvas >= 4.5:1 for the 17 themes without testing --bg-surface or accent contrast pairs | |

**User's choice:** Dual-Tier Matrix (AAA/AA + Large/Border)
**Notes:** Validates actual CSS variables from `packages/web/src/index.css` across all 17 `[data-theme]` definitions.

---

## CLS & Theme-Switching Verification Depth

| Option | Description | Selected |
|--------|-------------|----------|
| Full 17-Theme & 10-Morphology Matrix | Assert applyThemeToDOM data-theme/data-geometry cascade for all 17 themes, polygon/CSS stability across all 10 geometries, full-cycle SSR/DOM rendering without crashes, and tactile/preview station interaction checks | ✓ |
| Representative Sampling | Test 1 representative theme per category (4 themes) plus the 4 original geometries | |
| Static CSS & Polygon Unit Checks Only | Verify index.css layout rules and computeChamferPolygon/computeTabPolygon without cycling through React component renders | |

**User's choice:** Full 17-Theme & 10-Morphology Matrix
**Notes:** Ensures every theme and morphology profile is covered before closing Milestone v1.5.
