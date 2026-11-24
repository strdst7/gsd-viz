# Plan 24-01 Summary: Root Data-Geometry & CSS Token Engine

## What Was Done
1. **ThemeGeometryType Union & 11-Theme Mapping (`theme-types.ts`)**:
   - Defined and exported `ThemeGeometryType` (`'standard' | 'chamfered' | 'technical' | 'cad'`).
   - Mapped all 11 themes in `THEMES`:
     - `standard`: `obsidian`, `paper`, `cyberpunk`
     - `chamfered`: `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`
     - `technical`: `terminal`, `blueprint`
     - `cad`: `blueprint_cad`
   - Added helper `getThemeGeometry(theme)`.
2. **Synchronized Root `data-geometry` DOM Attribute (`project-store.ts`)**:
   - Updated `applyThemeToDOM` to set `data-geometry` alongside `data-theme` on `document.documentElement` during hydration and `setTheme` mutations.
3. **Decoupled CSS Custom Properties Scopes (`index.css`)**:
   - Established `scrollbar-gutter: stable both-edges` on `html` to prevent layout shifts.
   - Added `[data-geometry="standard"]`, `[data-geometry="chamfered"]`, `[data-geometry="technical"]`, and `[data-geometry="cad"]` declaring `--theme-clip-cut`, `--theme-corner-radius`, `--theme-border-width`, `--theme-bracket-display`, `--theme-safe-pad-right`, and `--geo-*` aliases.
   - Decoupled theme color blocks by stripping redundant hardcoded clip-cut and bracket rules.
4. **Verification**:
   - Created `packages/web/test/geometry-token-engine.test.ts` (5 tests passing).
   - Updated `packages/web/test/blueprint-cad.test.ts` (`cad` geometry assert).
   - Ran full test suite (140/140 tests passing).
