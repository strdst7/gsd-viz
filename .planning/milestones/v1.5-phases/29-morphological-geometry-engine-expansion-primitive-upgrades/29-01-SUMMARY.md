# Plan 29-01 Summary: Expanded ThemeGeometryType & CSS Geometry Token Foundation

## What Was Done
1. **ThemeGeometryType Union & Authentic Theme Mapping (`theme-types.ts`)**:
   - Expanded `ThemeGeometryType` from 4 to 10 discrete profiles:
     `'standard' | 'chamfered' | 'technical' | 'cad' | 'crt' | 'cyberpunk' | 'editorial' | 'motif' | 'monolithic' | 'tactile'`.
   - Mapped all 11 existing themes to their authentic origin geometry:
     - `cyberpunk`: `'cyberpunk'` (dual-angle 12px notch)
     - `terminal`: `'crt'` (phosphor scanlines & glow)
     - `paper`: `'editorial'` (hairline rules & warm ivory)
     - `obsidian`: `'tactile'` (anodized hardware & screws)
     - `blueprint`: `'technical'` (precision right-angle brackets)
     - `blueprint_cad`: `'cad'` (calipers & 24px grid)
     - `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`: `'chamfered'` (45° speedline cuts)
2. **Synchronized Root `data-geometry` DOM Attribute (`project-store.ts`)**:
   - Verified `applyThemeToDOM` dynamically applies the new geometry profiles to `document.documentElement.setAttribute('data-geometry', geometry)` synchronously with `data-theme`.
3. **Decoupled CSS Custom Properties Scopes for All 10 Profiles (`index.css`)**:
   - Declared discrete `[data-geometry="..."]` blocks under `@layer base` defining `--theme-clip-cut`, `--geo-clip-card`, `--geo-radius`, `--geo-chamfer`, `--geo-safe-pad-left`, `--geo-safe-pad-right`, `--geo-scanlines`, `--geo-shadow`, and `--geo-bracket-display`.
4. **Automated Verification**:
   - Updated `packages/web/test/geometry-token-engine.test.ts` to assert all 10 profiles, authentic theme mappings, dynamic DOM attribute synchronization, and CSS custom property definitions.
   - Built project (`tsc -b && vite build`) and ran full test suite (189/189 tests passing).
