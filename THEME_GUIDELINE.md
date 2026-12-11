# GSD-Viz Theming Architecture & Design Guidelines (`THEME_GUIDELINE.md`)

## 1. Executive Summary & Purpose
This document serves as the **mandatory architectural contract** for implementing, extending, and auditing visual themes across `gsd-viz`. 

Previously, specialized visualizations suffered from missing styles or unreadable, low-contrast text (e.g. light-grey `#94a3b8` on white `#ffffff`). This occurred because early dark-mode implementations hardcoded Tailwind color utility classes (`bg-slate-900`, `text-slate-400`, `border-slate-800`, `text-cyan-400`) directly on inner leaf elements rather than referencing semantic CSS tokens or the active theme context.

Whenever a new theme is introduced or an existing theme is modified, **all guidelines herein must be strictly observed**.

---

## 2. Core Theming Architecture

The system operates on a dual-layer theming model:
1. **Semantic CSS Custom Properties (`index.css`):**
   Every theme (`[data-theme="..."]`) defines a standard set of variables at `:root`:
   - `--bg-canvas`: Background for viewports, canvases, and main application backdrop.
   - `--bg-surface`: Background for elevated panels, cards, toolbars, and modals.
   - `--bg-muted`: Secondary background for inactive tabs, striped table rows, and badges.
   - `--border-subtle`: Default border separating sections and panels.
   - `--border-glow`: Active or highlighted outline / focus ring.
   - `--text-primary`: Highest contrast text color (must exceed WCAG AA 4.5:1 ratio against `--bg-surface` and `--bg-canvas`).
   - `--text-muted`: Subdued descriptive text, timestamps, labels (must exceed WCAG AA 4.5:1 ratio against their immediate background; never wash out).
   - `--accent-primary`: Primary functional accent (buttons, active status, key telemetry).
   - `--accent-secondary`: Secondary brand or visual accent.
   - `--accent-glow`: Radial glow or hover aura.

2. **Structural & Geometric Tokens:**
   Themes with unique mechanical forms (e.g., Wipeout AG-Racing) define geometric properties:
   - `--theme-clip-cut`: Polygon chamfer for clipped boxes (e.g. `polygon(...)` or `none`).
   - `--theme-corner-radius`: Border radius (`0px` for technical HUDs, `0.5rem` for rounded themes).
   - `--theme-border-style`: Border style (`solid`, `dashed`, etc.).
   - `--theme-border-width`: Border thickness (`1px`, `2px`).
   - `--theme-bracket-display`: Corner bracket accent visibility (`block` vs `none`).
   - `--theme-font-headline`: Headline typeface family.
   - `--theme-font-body`: Body typeface family.
   - `--theme-font-mono`: Monospace / telemetry typeface family.

---

## 3. Strict Prohibitions & Anti-Patterns

### ❌ NEVER Hardcode Palette Utilities on Reusable Components
* **DO NOT USE:** `text-slate-400`, `text-slate-500`, `bg-slate-900`, `bg-slate-950`, `border-slate-800`, `text-cyan-400`.
* **WHY:** These classes look fine on dark backgrounds (`#0b0d13`), but when switching to a light theme (like `wipeout` or `paper`), `text-slate-400` produces unreadable, washed-out light-grey text against white.
* **CORRECT PATTERN:** Use CSS variables or theme-aware conditionals:
  ```tsx
  // Option A: Semantic CSS Token
  <span className="text-[var(--text-muted)] border-[var(--border-subtle)]">
  
  // Option B: Explicit Theme Switching when custom geometric styles are required
  const isWipeout = activeTheme === 'wipeout';
  <div className={isWipeout ? 'bg-white border-2 border-black text-black' : 'bg-slate-900 border-slate-800 text-slate-100'}>
  ```

### ❌ NEVER Assume All Themes Are Dark
* Always test every view against **light themes** (`wipeout`, `paper`) as well as **dark themes** (`obsidian`, `cyberpunk`, `blueprint`, `terminal`).
* Light themes must have **dark borders** (`#000000` or `#e2ded4`) and **near-black text** (`#0b0c10` or `#1f242d`).

### ❌ Strict Zero-Tolerance for Grey/Muted Text on Right Panels & HUDs
* Nested sidebar cards (such as the Plan Telemetry HUD in [`WipeoutVesselHud.tsx`](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/web/src/components/wipeout/layout/WipeoutVesselHud.tsx), and collaboration rails in [`CommentCard.tsx`](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/web/src/components/collab/CommentCard.tsx)) are frequently placed against white or off-white card backgrounds (`bg-white` or `bg-neutral-100`).
* Even dark greys (`text-gray-800`, `text-neutral-600`, `text-slate-400`) appear faded or washed-out under bright monitors.
* In high-contrast / Wipeout modes, all labels, metric values, annotations, and dates on right panels **must be explicitly forced to pure black** (`text-black font-bold`).

### ❌ NEVER Apply `select-none` to Root Shells or Reading/Drawer Containers
* `select-none` prevents user text selection, copy-pasting, and code inspection.
* **RULE:** `select-none` belongs ONLY on purely interactive buttons, draggable node headers, or icons. It must **NEVER** be applied to layout root containers (e.g. `<div className="... select-none">` in [`WipeoutLayout.tsx`](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/web/src/components/wipeout/layout/WipeoutLayout.tsx)) or content areas (like the markdown reader in [`MarkdownDrawer.tsx`](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/web/src/components/drawer/MarkdownDrawer.tsx)). Content areas must always explicitly ensure `select-text`.

### ❌ Markdown & Prose Theming Isolation
* In Tailwind v4, legacy `.markdown-body` class rules in CSS (such as `#cbd5e1` or `#f1f5f9` from dark-mode styles) will cascade into rendered HTML unless explicitly scoped.
* Every light/high-contrast theme (`[data-theme="wipeout"]`, `[data-theme="paper"]`) must declare scoped overrides in `index.css` for `.markdown-body` headings, paragraphs, lists, tables, and blockquotes with `color: #0b0c10 !important`.



---

## 4. Theme Implementation Checklist for Every View

When adding or testing a view, verify that every level of the component hierarchy complies with the active theme:

| Component Area | Checked Items | Wipeout / Light Requirement | Dark Themes Requirement |
| :--- | :--- | :--- | :--- |
| **Top Bars & Headers** | Title, badges, search trigger | `#000000` text, bold borders, red accent | Vibrant primary text, subtle border |
| **Toolbars & Controls** | Zoom, layout toggles, minimap | High-contrast active button, distinct inactive | Slate/Muted background, glowing active |
| **Accordion / Trees** | Milestones, Phases, Plans, Tasks | All 4 levels darkened (`text-black`, `text-neutral-800`) | Clean slate-200 / slate-400 contrast |
| **Matrix / Tables** | Header columns, rows, empty cells | Light pastel load colors, dark text, dark dividers | Dark cyan/slate glow, bright labels |
| **Sidebars & Drawers** | Markdown preview, code blocks, TOC | High-contrast prose, dark code blocks, 2px borders | `prose-invert`, cyan link accents |
| **Right Sidebars & Collaboration** | Plan Vessel HUD, specs, metrics, comments, replies, @mention dropdowns | **Pitch-black labels & metrics** (`text-black font-bold`), solid borders (`border-black`), high-contrast dark badges. Zero medium/light grey (`text-gray-800` / `text-slate-400` / `text-neutral-500` prohibited). | Slate-200/300 text, slate-800 borders, cyan accents |
| **Status Badges** | Completed, In Progress, Blocked | Bold text with colored background; never light grey | Saturated text on dark translucent pill |

---

## 5. Adding a New Theme to `gsd-viz` (Step-by-Step)

1. **Register the Theme in Types:**
   Update `ThemeType` in `packages/shared/src/types/theme.ts` (or store contract) to include the new identifier.
2. **Define Color & Geometric Tokens in `packages/web/src/index.css`:**
   Add `[data-theme="new-theme"]` block with:
   * `--bg-canvas`
   * `--bg-surface`
   * `--bg-muted`
   * `--border-subtle`
   * `--border-glow`
   * `--text-primary`
   * `--text-muted` (verify contrast ratio > 4.5:1)
   * `--accent-primary`
   * Structural tokens (`--theme-corner-radius`, `--theme-font-*`)
3. **Audit Specialized Shells & Canvases:**
   * If the theme introduces custom shell geometry (like Wipeout's HUD), ensure it has a dedicated layout wrapper or properly integrates into the unified shell.
   * Check 2D ReactFlow canvas: Ensure node cards, edge colors, and background grid dots use theme CSS variables.
   * Check 3D Three.js universe: Ensure fog, ambient lights, node materials, and starfield colors adapt to the theme's background palette.
4. **Run Verification:**
   * Run `npm --prefix packages/web run build` (zero TypeScript errors).
   * Run `npm --prefix packages/web run test` (all unit/integration tests must pass).
   * Visually verify in browser:
     - `FLEET OVERVIEW`
     - `2D GRAPH`
     - `3D UNIVERSE`
     - `MACRO DAG`
     - `KANBAN`
     - `GANTT`
     - `WORKLOAD`
     - `PROJECT TREE`
     - `MARKDOWN DRAWER`

---

## 6. Dual-Mode Theme Family Specifications: `WIPEOUT_LIGHT` & `WIPEOUT_DARK`

The Wipeout AG-Racing aesthetic operates in two high-contrast variants sharing identical geometric tokens (`--theme-clip-cut`, `--theme-corner-radius: 0px`, `--theme-border-width: 2px`) but with fully inverted color roles:

### `WIPEOUT_LIGHT` (`wipeout_light`, legacy alias `wipeout`)
- **Canvas & Backdrop:** Off-white `#f7f9fb` and stark white `#ffffff`.
- **Surfaces & Cards:** White `#ffffff` with solid 2px pure black borders (`#000000`).
- **Typography:** Pure black `#000000` text with zero washed-out grey text.
- **Accents:** High-visibility racing red `#ff001e`, black badges, and racing green `#0d8744` for verified states.
- **Top Bar & Navigation:** Black chamfered cut-boxes with white text; light sub-bar with black/red badges.

### `WIPEOUT_DARK` (`wipeout_dark`)
- **Canvas & Backdrop:** Pitch technical dark `#0b0c10`.
- **Surfaces & Cards:** Technical gunmetal `#12141a` with solid 2px pure white borders (`#ffffff`).
- **Typography:** Pure crisp white `#ffffff` text for maximum legibility and contrast against dark surfaces.
- **Accents:** High-visibility racing red `#ff001e`, inverted white badges with black text (`bg-white text-black`), and emerald `#10b981` telemetry dots.
- **Top Bar & Navigation:** Deep dark header with 2px white borders, inverted sub-bar (`bg-[#12141a] border-b-2 border-white text-white`), and high-contrast filter pills.
- **Markdown Prose:** Scoped inverted `.markdown-body` with pure white headings/paragraphs, white table borders, and dark code blocks.

### Master Rules for Dual-Mode Implementations:
1. Always evaluate `const isWipeout = activeTheme === 'wipeout' || activeTheme === 'wipeout_light' || activeTheme === 'wipeout_dark';` when applying geometric traits (HUD brackets, chamfer cut-corners, 0px radius, telemetry sounds).
2. Always evaluate `const isWipeoutDark = activeTheme === 'wipeout_dark';` to invert card surfaces (`bg-[#12141a] border-white text-white`), badge fills, and chart borders.
3. Never hardcode one-sided colors (`text-black` or `text-white`) without checking `isWipeoutDark`. Use semantic tokens or dual-mode conditionals.
