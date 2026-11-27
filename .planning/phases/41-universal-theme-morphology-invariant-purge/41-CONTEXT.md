# Phase 41: Universal Theme & Morphology Invariant Purge — Context & Decisions

## Overview
Phase 41 eliminates all lingering theme oversights: hardcoded rounded corners in the Left Sidebar (`Sidebar.tsx`), hardcoded blue utilities in the Right Drawers (`PlanInspectorDrawer.tsx`, `MarkdownDrawer.tsx`, `DrawerHeader.tsx`), and un-cascaded typography.

## Decisions

### 1. Left Sidebar Morphological Geometry
- **Decision:** **Full Morphological Adaptation**.
- Active/selected milestone and phase cards adopt dynamic geometric clip-paths and corner radii via `--theme-clip-cut` and `--theme-corner-radius`.
- In Chamfered / Wipeout / Cyberpunk themes, active cards render with authentic 45-degree angled corner notches (`polygon(...)`).
- In CAD / Technical / Monolithic themes, corners are strict 0px drafting rectangles with precision borders.
- Badges and buttons consume `style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}` rather than hardcoded Tailwind `rounded`.

### 2. Right Drawers Theme Accent Mapping
- **Decision:** **Theme Accent Tokens**.
- All hardcoded `bg-blue-*`, `border-blue-*`, and `text-blue-*` classes in `PlanInspectorDrawer.tsx`, `MarkdownDrawer.tsx`, and `DrawerHeader.tsx` are purged.
- Replaced with semantic CSS variables: `var(--accent-primary)`, `var(--accent-glow)`, `var(--bg-surface)`, `var(--border-subtle)`, ensuring the drawers automatically adapt whether the theme is Signal Orange (Dieter Rams), Neon Yellow (Wipeout), Cyan (Tokyo), or Emerald (Obsidian).

### 3. Typography Cascade
- Ensure `--theme-font-headline` and `--theme-font-body` are actively bound across the layout container and sidebar/drawer titles.
