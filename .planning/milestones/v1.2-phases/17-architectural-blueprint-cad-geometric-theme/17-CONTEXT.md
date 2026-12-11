# Phase 17: Architectural Blueprint CAD Geometric Theme - Context & Decisions

## 1. Overview & Decisions

Phase 17 delivers the **Architectural Blueprint CAD** geometric theme (`blueprint_cad`) for `gsd-viz`:
- **Palette**: Deep Drafting Navy canvas (`#081220`), Technical Surface (`#0d223a`), Technical Cyan accent (`#64ffda`), Precision Sky secondary (`#38bdf8`), High-contrast drafting white (`#f8fafc`).
- **Grid Pattern**: Subdued 24px drafting grid lines with crosshair (`+`) markings at panel corners and CAD dimension callouts.
- **Typography & Details**: Clean technical monospace and uppercase architectural labeling, adhering to WCAG 4.5:1 contrast requirements in `THEME_GUIDELINE.md`.
- **Component Styling**: Geometric CAD bracket styling, technical border lines, crosshair ticks, coordinate stamps in HUD and ViewMode tabs.

## 2. Requirements Mapped
- `THM-01`: Register `blueprint_cad` tokens in `theme-types.ts` and `index.css`.
- `THM-02`: Precision drafting styling, crosshair decorators, and CAD grid overlay.
- `THM-05`: ThemeSelector integration with blueprint preview swatches.
- `VER-02`: Full WCAG contrast verification for Operate & Read modes.
