# Phase 5: Swappable Theme Engine & UX Modes — Context & Decisions

**Phase:** 5
**Mode:** mvp
**Goal:** Establish distinctive visual identities and ergonomic ergonomics through 5 swappable aesthetic themes and dual Operate/Read UX modes.
**Requirements:** UI-02, UI-05
**Created:** 2026-11-10

## Decisions Locked

### 1. 5 Distinct Tailwind CSS v4 Aesthetic Themes
- **CSS Variables System:** Centralize design tokens in CSS custom variables under `[data-theme="..."]`:
  - `--bg-canvas`, `--bg-surface`, `--bg-muted`, `--border-subtle`, `--text-primary`, `--text-muted`, `--accent-primary`, `--accent-glow`.
- **The 5 Themes:**
  1. **Cyberpunk:** High-contrast pitch black (`#050508`), neon cyan (`#00f0ff`), electric magenta (`#ff0055`), glowing edges.
  2. **Blueprint:** Architectural deep navy (`#0a192f`), drafting grid lines, technical cyan/white typography (`#64ffda`).
  3. **Obsidian Dark:** Sophisticated slate-graphite (`#0b0d13` / `#161a23`), restrained emerald/indigo accents, subtle glassmorphism.
  4. **Crisp Paper:** High-legibility editorial light theme (`#fcfbf7` warm white), crisp charcoal borders (`#1a1a1a`), sepia accents.
  5. **Terminal HUD:** Monochrome phosphor amber/green on CRT black (`#0c100c`), monospace headings, retro scanline accents.
- **Theme Persistence:** Store user selection in `localStorage` with fallback to system `prefers-color-scheme`. Provide instant zero-flash theme switching.

### 2. Dual UX Operational Modes (Operate vs Read)
- **Operate Mode (Default for dashboard):**
  - Ultra-high information density.
  - Compact padding and font sizes (12px/14px).
  - Prominent metrics, status badges, wave counts, and tactical action triggers.
  - Optimized for power users actively tracking and reviewing task execution.
- **Read Mode (Default for spec/drawer and long-form reading):**
  - Comfortable editorial typography and line height (`line-height: 1.75`).
  - Constrained prose measure (65–75ch) for maximum comprehension.
  - Recessed UI chrome and muted badges so content leads.
  - Markdown drawer opens wide with distraction-free reading layout.
- **Global Toggle:** Provide an instant switcher pill in the top header (`Operate` vs `Read`) stored in `useProjectStore`.
