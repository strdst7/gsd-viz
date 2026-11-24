# Architecture Research: Morphological Theme Engine & Structural Component Geometry

**Domain:** High-Performance Visual Telemetry Station & Dashboard (`gsd-viz`)  
**Milestone:** v1.4 Morphological Theme Engine & Structural Component Geometry  
**Researched:** 2026-11-24  
**Confidence:** HIGH  

---

## Executive Architectural Summary

In milestones v1.0 through v1.3, `gsd-viz` established a comprehensive visualization suite (2D DAGs, 3D spatial galaxies, Gantt timelines, Kanban boards, Flight Recorder, and Health Station) supported by an 11-theme palette system. However, theme styling currently operates almost exclusively at the **color token level** (`--bg-canvas`, `--bg-surface`, `--accent-primary`), while structural geometry (chamfered cuts, technical corner brackets, and monospace telemetry) remains isolated in ad-hoc, hardcoded branches (e.g. `isGeometric = activeTheme === 'wipeout' || ...` in `ViewModeTabs.tsx`, `Header.tsx`, and `PlanInspectorDrawer.tsx`).

Milestone v1.4 transitions `gsd-viz` into a **true physical and morphological design system**. Rather than treating non-rectangular aesthetics as theme-specific hacks, v1.4 establishes a unified **Morphological Theme Engine** that decouples geometry from color tokens and provides a library of polymorphic React primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`). 

This architecture guarantees:
1. **Zero-Reflow Morphological Swapping:** Theme and geometry transitions alter only composited paint properties (`clip-path`, `background-color`, pseudo-element transforms), preserving layout bounding boxes and eliminating layout thrashing.
2. **Sharp, Continuous Borders on Non-Rectangular Shapes:** Solves the classic CSS diagonal clipping flaw via an engineered **Dual-Layer Nested Clip-Path Border Engine**, avoiding blurry multi-layer drop-shadows or high-overhead SVG resize observers.
3. **Decoupled Visual Shell vs. Interaction Viewport:** Isolates clipping masks to surface backgrounds so that modals, drawers, and nested dropdowns never truncate popovers, tooltips, or scrollbars.
4. **Universal Adoption Across All 11 Themes:** Maps every theme into one of four distinct morphological families (`standard`, `chamfered`, `technical`, `cad`).

---

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       Morphological Theme Engine                            │
├─────────────────────────────────────────────────────────────────────────────┤
│  Root Controller (useProjectStore: activeTheme, uxMode)                     │
│  DOM Target: <html data-theme="[id]" data-geometry="[family]">              │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                  CSS Custom Property Foundation (index.css)                  │
├─────────────────────────────────────────────────────────────────────────────┤
│  Color Tokens            Morphological Tokens      Typography & Sizing      │
│  --bg-canvas             --geo-radius              --theme-font-headline    │
│  --bg-surface            --geo-chamfer-size        --theme-font-body        │
│  --accent-primary        --geo-clip-card           --theme-font-mono        │
│  --border-subtle         --geo-bracket-display     --geo-border-width       │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 Polymorphic Component Primitives Layer                      │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐  ┌───────────┐  │
│  │   PolygonTab   │  │  ChamferCard   │  │MechanicalToggle│  │ HudFrame  │  │
│  └───────┬────────┘  └───────┬────────┘  └───────┬────────┘  └─────┬─────┘  │
│          │                   │                   │                 │        │
└──────────┴───────────────────┴───────────────────┴─────────────────┴────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 Layout & Interactive Surfaces Integration                   │
├─────────────────────────────────────────────────────────────────────────────┤
│  MasterLayout:  Header  •  Sidebar  •  ViewModeTabs  •  BottomTelemetryBar  │
│  Modals:        HealthStationModal  •  CommandPalette  •  CreatePhaseModal  │
│  Drawers:       PlanInspectorDrawer  •  MarkdownDrawer                      │
│  Canvas Nodes:  React Flow Plan Nodes  •  Kanban Cards  •  Alert Banners     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component / Subsystem | Responsibility | Implementation Mechanism |
|---|---|---|
| **Morphological Token Engine** | Determines active geometric mode from `THEMES` definition; synchronizes `data-theme` and `data-geometry` attributes on document root. | Reactive Zustand listener in `App.tsx` or `useThemeSync` hook. |
| **CSS Geometry Contract** | Defines variable defaults, geometry families, and fallback cascades. Guarantees bounding box dimensions remain identical across all modes. | CSS custom properties in `packages/web/src/index.css` scoped by `[data-geometry="..."]`. |
| **`PolygonTab`** | Polymorphic tab navigation button. Renders standard rounded pills, asymmetric chamfer tabs, or bracketed monospace HUD tabs. Handles active highlights, keyboard ARIA, and telemetry audio. | Double-clip SVG/CSS polygon hybrid with `button` semantics and click telemetry audio. |
| **`ChamferCard`** | Universal container primitive replacing raw `div` cards. Renders rectangular, single-corner cut, dual-corner cut, or bracketed frames with continuous 1px/2px borders. | Dual-layer container (`outer border carrier` + `inner content container`) with synchronized clip-path. |
| **`MechanicalToggle`** | Tactile operational mode switch (replacing standard pill switches in `ModeToggle` and audio toggles). Adapts between capsule slider, industrial angled switch, and technical rocker switch. | CSS state machine with CSS transitions and keyboard-accessible radio role. |
| **`HudFrame`** | Structural enclosing frame for modals, drawers, and major viewport panels. Handles technical corner ticks (┌ ┘), L-brackets, coordinate stamps, and CAD grid lines. | Relative shell with absolute decorative corner markers driven by `--geo-bracket-display`. |
| **Modal & Drawer Shells** | Wraps `HealthStationModal`, `CommandPalette`, `CreatePhaseModal`, and `PlanInspectorDrawer` in theme-reactive morphological shells while protecting portal tooltips from clipping. | Decoupled background mask layer with separate unclipped content container. |

---

## Morphological Geometry Token Architecture

### 1. The Four Morphological Families

Every theme in `gsd-viz` is assigned one of four canonical geometry families in `packages/web/src/components/theme/theme-types.ts`:

```typescript
export type ThemeGeometryType = 'standard' | 'chamfered' | 'technical' | 'cad';
```

| Geometry Family | Assigned Themes | Visual Morphology | Structural Tokens |
|---|---|---|---|
| **`standard`** | `obsidian`, `cyberpunk`, `paper`, `blueprint` | Smooth rounded rectangles, modern high-density dashboard, subtle glow or clean hairline borders. | `--geo-radius: 0.5rem;`<br>`--geo-chamfer: 0px;`<br>`--geo-clip-card: none;`<br>`--geo-bracket-display: none;` |
| **`chamfered`** | `wipeout`, `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza` | High-speed racing telemetry HUD, sharp angular cuts (10px–12px), asymmetric tabs, 0px radius, high-contrast borders. | `--geo-radius: 0px;`<br>`--geo-chamfer: 10px;`<br>`--geo-clip-card: polygon(...);`<br>`--geo-bracket-display: none;` |
| **`technical`** | `terminal` | Retro CRT monitor, military HUD console, monospace data density, phosphor green accents, 8x8px L-bracket corners (┌ ┘). | `--geo-radius: 2px;`<br>`--geo-chamfer: 0px;`<br>`--geo-clip-card: none;`<br>`--geo-bracket-display: block;` |
| **`cad`** | `blueprint_cad` | Architectural drafting table, precision calipers, coordinate registration marks (+), 24px drafting grid, cyan hairline borders. | `--geo-radius: 0px;`<br>`--geo-chamfer: 0px;`<br>`--geo-clip-card: none;`<br>`--geo-bracket-display: block;`<br>`--geo-grid-display: block;` |

### 2. CSS Custom Property Architecture in `index.css`

To prevent coupling components to specific theme names, tokens are organized into **Base Variables**, **Geometry Family Rules**, and **Theme Color Bindings**:

```css
/* ==========================================================================
   Morphological Geometry System - CSS Custom Property Contract
   ========================================================================== */

:root {
  /* Baseline Geometry (Standard Fallback) */
  --geo-radius: 0.5rem;
  --geo-radius-sm: 0.25rem;
  --geo-radius-lg: 0.75rem;
  --geo-chamfer: 0px;
  --geo-border-width: 1px;
  --geo-border-color: var(--border-subtle);
  --geo-bracket-display: none;
  --geo-bracket-size: 8px;
  --geo-bracket-color: var(--accent-primary);
  --geo-grid-display: none;

  /* Polygon Clip Definitions (Standard = No Clipping) */
  --geo-clip-card: none;
  --geo-clip-tab: none;
  --geo-clip-modal: none;
}

/* 1. Chamfered Family (Wipeout & Tokyo Themes) */
[data-geometry="chamfered"] {
  --geo-radius: 0px;
  --geo-radius-sm: 0px;
  --geo-radius-lg: 0px;
  --geo-chamfer: 10px;
  --geo-bracket-display: none;
  
  /* Diagonal cut at bottom-right corner */
  --geo-clip-card: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--geo-chamfer)),
    calc(100% - var(--geo-chamfer)) 100%,
    0 100%
  );

  /* Angled cut at top-right for tabs */
  --geo-clip-tab: polygon(
    0 0,
    calc(100% - var(--geo-chamfer)) 0,
    100% var(--geo-chamfer),
    100% 100%,
    0 100%
  );

  /* Dual cut on modal window (top-left notch, bottom-right chamfer) */
  --geo-clip-modal: polygon(
    var(--geo-chamfer) 0,
    100% 0,
    100% calc(100% - var(--geo-chamfer)),
    calc(100% - var(--geo-chamfer)) 100%,
    0 100%,
    0 var(--geo-chamfer)
  );
}

/* 2. Technical Family (Terminal HUD) */
[data-geometry="technical"] {
  --geo-radius: 2px;
  --geo-radius-sm: 1px;
  --geo-radius-lg: 2px;
  --geo-chamfer: 0px;
  --geo-clip-card: none;
  --geo-clip-tab: none;
  --geo-clip-modal: none;
  --geo-bracket-display: block;
  --geo-bracket-size: 8px;
  --geo-bracket-color: var(--accent-primary);
}

/* 3. CAD Family (Architectural Blueprint CAD) */
[data-geometry="cad"] {
  --geo-radius: 0px;
  --geo-radius-sm: 0px;
  --geo-radius-lg: 0px;
  --geo-chamfer: 0px;
  --geo-clip-card: none;
  --geo-clip-tab: none;
  --geo-clip-modal: none;
  --geo-bracket-display: block;
  --geo-bracket-size: 10px;
  --geo-bracket-color: var(--accent-primary);
  --geo-grid-display: block;
}
```

### 3. Layout Invariance & Reflow Storm Elimination

A critical failure mode in dynamic theme engines is **Layout Thrashing (Reflow Storms)**. If changing a theme modifies layout metrics (`width`, `height`, `padding`, `margin`, `display`), the browser must execute an expensive synchronous reflow across the entire DOM tree:

```
[Theme Switch Event]
       │
       ▼
[Recalculate Style] ──► [Reflow (Layout Calculation)] ──► [Repaint] ──► [Composite]
                               ▲
                        (15-45ms stall on large DAGs)
```

#### Architectural Rule for Zero-Reflow Geometry:
1. **Outer Dimensions Must Be Constant:** All primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`) maintain strict, invariant outer dimensions across all 4 geometries using CSS `box-sizing: border-box`.
2. **Interior Padding Safe Harbor:** Internal padding must always account for the maximum chamfer size (`padding-right: calc(var(--geo-chamfer, 0px) + 0.75rem)`). In `standard` mode, this results in slightly roomier margins; in `chamfered` mode, it ensures text and icons never clip into the diagonal slice.
3. **Composite-Only Property Changes:** `clip-path`, `transform`, `opacity`, and CSS custom property changes that resolve to colors or clip paths operate entirely on the GPU compositing stage without triggering layout recalculation.

---

## Non-Rectangular Border Rendering Architecture

### The Problem: The Diagonal Border Clipping Defect

When a standard CSS `border` is applied to an element with `clip-path: polygon(...)`, the CSS rendering engine applies the border to the **rectangular bounding box** before clipping. When the polygon cuts off a corner, the border at that corner is discarded, and the interior background is exposed along the diagonal cut. 

```
Standard CSS Border + Clip-Path (Defective):

   ┌───────────────────────────\
   │                           │ \  <-- Diagonal cut has NO BORDER!
   │      Card Interior        │   \    (Raw clipped pixels exposed)
   │                           │     \
   └───────────────────────────┴───────┘
```

### Comparative Evaluation of Solutions

| Solution Strategy | Rendering Mechanism | Strengths | Critical Weaknesses | Recommendation |
|---|---|---|---|---|
| **1. Multi-Layer `filter: drop-shadow()`** | Chains 4 orthogonal drop shadows: `drop-shadow(1px 0 0 #f00) drop-shadow(-1px 0 0 #f00) ...` | Works on single DOM element; follows arbitrary clip-path alpha outline. | Heavy GPU rasterization penalty during scroll/zoom; diagonal lines appear blurry or pixel-stepped on 1x displays; causes repaint storms. | **REJECTED** for primary UI cards and tabs. |
| **2. Dynamic SVG Stroke Overlay** | An absolute `<svg>` with `<polygon vector-effect="non-scaling-stroke">` positioned over the card. | High visual precision; native stroke controls (`stroke-dasharray`, chamfer offsets). | Requires JavaScript resize observers or strict aspect-ratio locking; non-scaling stroke distorts cut angles when width/height flex; adds DOM node weight. | **RESERVED** for specialized CAD calipers and HUD crosshairs only. |
| **3. Dual-Layer Nested Clip-Path Engine** | An outer carrier container (`background: var(--geo-border-color)`) clipped by the polygon, wrapping an inner container (`background: var(--bg-surface)`) inset by 1px with matching polygon. | **Zero JavaScript overhead; pure CSS; GPU-composited; 60fps scrolling; razor-sharp on retina and standard screens.** | Requires a 2-element DOM structure or `::before` pseudo-element. | **SELECTED as the Canonical Border Engine.** |

### The Canonical Dual-Layer Border Engine Implementation

In the canonical approach, `ChamferCard` and `PolygonTab` utilize a synchronized dual-layer technique:

```css
/* Dual-Layer Chamfer Container */
.morph-card-carrier {
  position: relative;
  background-color: var(--geo-border-color);
  clip-path: var(--geo-clip-card);
  border-radius: var(--geo-radius);
  padding: var(--geo-border-width, 1px);
  transition: background-color 0.15s ease;
}

.morph-card-inner {
  width: 100%;
  height: 100%;
  background-color: var(--bg-surface);
  clip-path: var(--geo-clip-card);
  border-radius: calc(var(--geo-radius) - var(--geo-border-width, 1px));
}
```

```
Dual-Layer Nested Clip Architecture:

  ┌────────────────────────────────────────────────────────┐
  │ Outer Carrier (background: var(--geo-border-color))   │
  │   ┌──────────────────────────────────────────────────┐ │
  │   │ Inner Surface (background: var(--bg-surface))    │ │
  │   │                                                  │ │
  │   │ Content (Text, Badges, Charts)                   │ │
  │   │                                                  \ │
  │   └───────────────────────────────────────────────────\│ <--- 1px border perimeter
  └────────────────────────────────────────────────────────\      shines through cleanly!
```

When `--geo-clip-card` is `none` (in `standard`, `technical`, and `cad` modes), the inner container fills the outer container, and standard `border-radius` handles corner smoothing. In `chamfered` mode, both outer and inner layers are sliced at the exact same polygon coordinates; because the inner layer is offset by 1px via padding, the 1px perimeter of the outer background shines through along **all** edges—including the diagonal chamfer.

---

## Composable React Primitives

### 1. `PolygonTab`

Replaces the hardcoded tab branches in `ViewModeTabs.tsx` and modal tab bars.

```typescript
export interface PolygonTabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  geometry?: ThemeGeometryType; // Optional override; defaults to active theme
  cutSize?: number;             // Default: 8
  badge?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}
```

#### Behavioral Contract:
- **`standard`**: Renders a rounded pill/tab (`rounded-md`, smooth background transition, subtle border).
- **`chamfered`**: Renders with top-right diagonal cut (`polygon(...)`), active high-contrast accent fill, and uppercase tracking.
- **`technical`**: Renders with sharp 0px corners, top-left bracket glyph `┌`, monospace typography, and phosphor green telemetry highlight.
- **`cad`**: Renders with 0px corners, drafting crosshair glyph (`+`), and hairline cyan indicator.
- Automatically triggers `playTelemetrySound('nav')` on click and handles full keyboard accessibility (`aria-selected`, role `tab`).

### 2. `ChamferCard`

The workhorse container primitive for cards, panels, list items, and modal dialogs.

```typescript
export interface ChamferCardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'article' | 'section' | 'button';
  variant?: 'surface' | 'muted' | 'interactive' | 'alert';
  corner?: 'bottom-right' | 'top-right' | 'both' | 'none';
  cutSize?: number;
  interactive?: boolean;
  active?: boolean;
  children: React.ReactNode;
}
```

#### Behavioral Contract:
- Encapsulates the **Dual-Layer Nested Clip-Path Engine** internally.
- Accepts `interactive={true}` to support hover lifts, hover border color transitions, and keyboard focus rings.
- When `corner="none"` or `geometry="standard"`, cleanly falls back to CSS `border-radius` and single-layer rendering to minimize DOM node overhead.

### 3. `MechanicalToggle`

Replaces the standard rounded capsule switch in `ModeToggle.tsx` (Operate vs. Read), audio toggles, and feature flags.

```typescript
export interface MechanicalToggleProps {
  value: string;
  options: Array<{
    id: string;
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
    title?: string;
  }>;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
}
```

#### Behavioral Contract:
- **`standard`**: Renders a soft rounded pill container (`rounded-lg bg-[var(--bg-muted)]`) with an internal floating capsule active indicator.
- **`chamfered`**: Renders an industrial sliding toggle with 45-degree chamfered housing and hard-edged active block.
- **`technical` / `cad`**: Renders a mechanical rocker switch with monospace state labeling, active indicator LED pip (`w-1.5 h-1.5 rounded-full`), and sharp bracket boundaries.

### 4. `HudFrame`

Structural wrapper for modal dialogs, drawers, and major viewport panels.

```typescript
export interface HudFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  stamp?: string; // e.g. "SYS-DIAG: 0x4F" or "WAVE-02"
  brackets?: boolean;
  crosshairs?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
}
```

#### Behavioral Contract:
- In `standard` mode: Renders a clean modern dialog frame with subtle border and optional title bar.
- In `chamfered` mode: Renders an asymmetric cut outer frame with high-contrast header bar.
- In `technical` / `cad` mode: Emits dynamic corner bracket glyphs (`HudBrackets`), coordinate stamps in the header, and optional CAD grid background overlays (`bg-cad-grid`).

---

## Layout, Modal, and Drawer Integration

### 1. MasterLayout Integration

Currently, `MasterLayout.tsx` and its descendants contain hardcoded checks for Wipeout:
```tsx
// Anti-Pattern: Hardcoded theme checks in ViewModeTabs.tsx
const isGeometric =
  activeTheme === 'wipeout' ||
  activeTheme === 'wipeout_light' ||
  activeTheme === 'wipeout_dark';
```

#### Target Architecture:
1. **Remove all `isGeometric` variables** from `ViewModeTabs.tsx`, `Header.tsx`, `Sidebar.tsx`, and `BottomTelemetryBar.tsx`.
2. Connect `App.tsx` to set both `data-theme` and `data-geometry` on the root `<html>` element.
3. Replace hardcoded button tags in `ViewModeTabs.tsx` with `<PolygonTab>` primitives.
4. Replace hardcoded drawer styling in `PlanInspectorDrawer.tsx` with `<HudFrame>` and `<ChamferCard>`.

### 2. Modal Shell Architecture (`HealthStationModal`, `CommandPalette`, `CreatePhaseModal`)

Modals currently use hardcoded `rounded-xl` and Tailwind `bg-slate-900 border-slate-700` classes (e.g. in `CommandPalette.tsx`), ignoring active theme tokens and geometry.

#### The Decoupled Modal Shell Pattern:
Modals present a specific architectural challenge: applying `clip-path` directly to a scrollable container with popovers causes overflowing elements (custom tooltips, dropdowns) to be clipped.

```
Modal Architecture (Decoupled Visual Shell):

  ┌────────────────────────────────────────────────────────┐
  │ Fixed Modal Overlay (backdrop-blur-sm bg-black/60)    │
  │   ┌──────────────────────────────────────────────────┐ │
  │   │ HudFrame / ChamferCard Visual Shell               │ │
  │   │ (Carries clip-path & borders; no overflow-hidden)│ │
  │   │   ┌────────────────────────────────────────────┐ │ │
  │   │   │ Unclipped Content Viewport                 │ │ │
  │   │   │ (Handles internal scroll & popovers)       │ │ │
  │   │   └────────────────────────────────────────────┘ │ │
  │   └──────────────────────────────────────────────────┘ │
  └────────────────────────────────────────────────────────┘
```

By decoupling the morphological shell (which holds the border and background mask) from the inner content container, modals support:
- Angled chamfer cuts and technical corner brackets in Wipeout/Tokyo/Terminal modes.
- Unclipped dropdowns and tooltips that render seamlessly via React Portals.
- Consistent keyboard handling (`Escape` to close, `Tab` focus trap).

### 3. Drawer Shell Architecture (`PlanInspectorDrawer`, `MarkdownDrawer`)

Drawers dock to the edge of the screen (typically the right viewport border). When rendering chamfered cuts on a drawer:
- **Only the exposed inner corner (top-left) must be chamfered.**
- The docked edges (top, right, bottom) must remain strictly rectangular ($0\text{px}$ radius and no chamfer) to maintain a seamless, flush seal against the viewport border.

```css
/* Drawer Exposed Inner Corner Chamfer */
.morph-drawer-right {
  clip-path: polygon(
    var(--geo-chamfer) 0,
    100% 0,
    100% 100%,
    0 100%,
    0 var(--geo-chamfer)
  );
}
```

---

## Responsive & Viewport Ergonomics

On small mobile viewports ($< 640\text{px}$):
1. **Chamfer Scale-Down:** A $12\text{px}$ chamfer consumes critical touch area and layout width. The morphological engine applies a media query that scales `--geo-chamfer` down to $6\text{px}$ or collapses it to $0\text{px}$ while preserving color tokens, monospace typography, and telemetry styling.
2. **Touch Target Enforcement:** All buttons and interactive tabs maintain a minimum interactive hit area of $44 \times 44\text{px}$ (`min-h-[44px]` on mobile) regardless of the visual polygon cut.
3. **Horizontal Tab Scrolling:** `ViewModeTabs` uses `overflow-x-auto scrollbar-none` with safe padding so that angled tabs never clip during horizontal touch dragging.

---

## Recommended Project Structure

```
packages/web/src/
├── components/
│   ├── ui/
│   │   └── morph/                        # New Morphological Primitives Suite
│   │       ├── index.ts                  # Public primitive exports
│   │       ├── PolygonTab.tsx            # Theme-reactive navigation tab
│   │       ├── ChamferCard.tsx           # Dual-layer chamfered container
│   │       ├── MechanicalToggle.tsx      # Tactile operational mode toggle
│   │       ├── HudFrame.tsx              # Enclosing frame with corner telemetry
│   │       ├── HudBrackets.tsx           # Relocated from wipeout/
│   │       └── TechBorderCorners.tsx     # Relocated from wipeout/
│   ├── theme/
│   │   ├── theme-types.ts                # Updated ThemeDefinition & ThemeGeometryType
│   │   ├── useThemeSync.ts               # Hook syncing data-theme & data-geometry
│   │   └── ThemeSelector.tsx             # Cleaned up theme selector
│   ├── layout/
│   │   ├── MasterLayout.tsx              # Cleaned layout without isGeometric hacks
│   │   ├── Header.tsx                    # Header using PolygonTab & HudFrame
│   │   ├── Sidebar.tsx                   # Phase sidebar using ChamferCard
│   │   ├── ViewModeTabs.tsx              # Tab navigation using PolygonTab
│   │   └── BottomTelemetryBar.tsx        # Telemetry bar with theme-reactive indicators
│   ├── health/
│   │   └── HealthStationModal.tsx        # Wrapped in HudFrame modal shell
│   ├── palette/
│   │   └── CommandPalette.tsx            # Converted to theme tokens & HudFrame
│   └── drawer/
│       ├── PlanInspectorDrawer.tsx       # Right-docked drawer using morph geometry
│       └── MarkdownDrawer.tsx            # Doc drawer using morph geometry
└── index.css                             # CSS custom property geometry engine
```

### Structure Rationale:
- **`components/ui/morph/`**: Houses all low-level geometry primitives. Prevents non-rectangular styles from being duplicated across disparate feature folders (`wipeout/`, `cad/`, `tokyo/`).
- **`components/theme/useThemeSync.ts`**: Centralizes the DOM synchronization logic for `data-theme` and `data-geometry`, ensuring single-source-of-truth updates.
- **Feature Folders (`layout/`, `health/`, `palette/`, `drawer/`)**: Consume the primitives directly, eliminating dozens of lines of repetitive boilerplate and ternary theme checks.

---

## Architectural Patterns

### Pattern 1: Synchronized Dual-Layer Geometry

**What:** Outer container acts as the border carrier with `padding: var(--geo-border-width)`; inner container holds the content and surface color, sharing the identical clip-path token.  
**When to use:** Every non-rectangular container requiring a visible border along diagonal cuts (`ChamferCard`, `PolygonTab`).  
**Trade-offs:** Adds 1 extra DOM wrapper node per card; however, it executes entirely in the CSS compositing pipeline with zero JavaScript calculations or repaint storms.

```tsx
export const ChamferCard: React.FC<ChamferCardProps> = ({
  className = '',
  children,
  ...props
}) => {
  return (
    <div className={`morph-card-carrier ${className}`} {...props}>
      <div className="morph-card-inner">
        {children}
      </div>
    </div>
  );
};
```

### Pattern 2: Attribute-Driven Morphological Dispatch

**What:** Binding `data-geometry="standard|chamfered|technical|cad"` on the root `<html>` element alongside `data-theme="[id]"`.  
**When to use:** When switching themes or operational modes.  
**Trade-offs:** Zero JavaScript prop-drilling or Context re-renders. CSS variables instantly update styles across thousands of DOM elements in a single style recalculation pass.

```typescript
// useThemeSync.ts
export function useThemeSync() {
  const activeTheme = useProjectStore((s) => s.activeTheme);

  useEffect(() => {
    const themeDef = THEMES.find((t) => t.id === activeTheme);
    const geometry = themeDef?.geometry || 'standard';

    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.setAttribute('data-geometry', geometry);
  }, [activeTheme]);
}
```

### Pattern 3: Decoupled Visual Shell for Modals

**What:** Separating the non-rectangular geometric backdrop mask from the inner scrollable interactive content layer.  
**When to use:** Modals (`HealthStationModal`, `CommandPalette`) and drawers (`PlanInspectorDrawer`).  
**Trade-offs:** Prevents `clip-path` from truncating floating menus, tooltips, or popovers while preserving the high-tech chamfered or bracketed window perimeter.

---

## Data Flow

### Theme & Geometry Switch Flow

```
[User Selects Theme in ThemeSelector]
                 │
                 ▼
[Zustand projectStore.setTheme(id)]
                 │
                 ├───────────────────────────────────────────┐
                 ▼                                           ▼
[useThemeSync Hook Effect]                     [Persistent Storage / LocalStorage]
                 │
                 ▼
[Update document.documentElement]
  ├─ data-theme="tokyo_shinjuku"
  └─ data-geometry="chamfered"
                 │
                 ▼
[Blink / WebKit Style Invalidation Engine]
  ├─ Resolves --bg-canvas, --bg-surface, --accent-primary
  └─ Resolves --geo-radius: 0px, --geo-chamfer: 10px, --geo-clip-card: polygon(...)
                 │
                 ▼
[GPU Compositor Thread]
  └─ Updates clip layers & color textures (60fps, 0ms JS layout reflow)
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: JavaScript ResizeObserver Clip-Path Calculations
**What people do:** Calculating polygon vertex pixel values in React `useEffect` or `ResizeObserver` loops and writing them as inline `style={{ clipPath: ... }}`.  
**Why it's wrong:** Triggers severe layout thrashing and script evaluation overhead whenever the window resizes or lists re-render. Introduces visual jitter during responsive transitions.  
**Do this instead:** Use pure CSS `calc()` inside `polygon()`, e.g., `polygon(0 0, 100% 0, 100% calc(100% - var(--geo-chamfer)), ...)`. The browser handles subpixel calculations natively on the compositor thread.

### Anti-Pattern 2: Hardcoded Theme Branches in Feature Components
**What people do:** Writing `if (theme === 'wipeout')` or `isGeometric = theme.startsWith('wipeout')` in UI components.  
**Why it's wrong:** Breaks all other themes with similar geometry (e.g. Tokyo Shinjuku, Tokyo Akihabara, Blueprint CAD, Terminal HUD). Requires editing dozens of component files every time a new theme is added.  
**Do this instead:** Query the abstract geometry token or family (`data-geometry` or `themeDef.geometry`). Let the polymorphic primitives handle the rendering.

### Anti-Pattern 3: Chaining Multiple `filter: drop-shadow()` for Borders
**What people do:** Simulating non-rectangular borders by stacking 4 drop-shadow filters on a single clipped container.  
**Why it's wrong:** Renders blurry diagonal artifacts on standard-DPI screens and causes GPU rasterization bottlenecks, resulting in dropped frames during graph navigation or timeline scrolling.  
**Do this instead:** Use the **Dual-Layer Nested Clip-Path Engine** (`morph-card-carrier` + `morph-card-inner`).

### Anti-Pattern 4: Direct `clip-path` on Scrollable or Popover Containers
**What people do:** Placing `clip-path: polygon(...)` directly on a modal dialog element that contains absolute dropdowns, combobox lists, or tooltips.  
**Why it's wrong:** The browser slices away any child content extending past the polygon perimeter, rendering menus and tooltips invisible or truncated.  
**Do this instead:** Separate the visual background frame (`HudFrame` / `ChamferCard`) from the inner content container, or render popovers through React Portals (`document.body`).

---

## Scaling & Performance Architecture

| Concern | Baseline (Standard Theme) | Active Morphological Engine (Chamfered/CAD) | Mitigation & Optimization |
|---|---|---|---|
| **DOM Node Overhead** | 1 container `div` per card | 2 container `div`s per card (dual-layer border) | When `geometry === 'standard'`, `ChamferCard` skips the inner wrapper and renders as a single `div`. |
| **GPU Compositing Layers** | Minimal layer creation | Clipped layers promoted to GPU textures | Avoid setting `will-change: clip-path` indiscriminately. Apply GPU acceleration only to active interactive surfaces. |
| **Graph Canvas Performance (React Flow / G6)** | 60fps on 200 nodes | 60fps on 200 nodes | Canvas nodes consume SVG/CSS tokens directly. Complex macro DAGs (1,000+ nodes) disable non-essential corner bracket DOM nodes via `--geo-bracket-display: none`. |
| **Theme Switch Latency** | $< 16\text{ms}$ (1 frame) | $< 16\text{ms}$ (1 frame) | Zero JS tree re-renders; attribute change triggers immediate native CSS custom property resolution. |

---

## Sources

- W3C CSS Masking Module Level 1 (`clip-path`, `polygon()`, `calc()` coordinate resolution).
- Chromium Compositor Architecture: GPU Layer Promotion & Paint Invalidation Guidelines.
- The Designers Republic (tDR) & Studio Liverpool: AG-Racing Telemetry HUD Visual Architecture.
- `gsd-viz` Codebase Audit:
  - `packages/web/src/components/theme/theme-types.ts`
  - `packages/web/src/index.css`
  - `packages/web/src/components/layout/MasterLayout.tsx`
  - `packages/web/src/components/layout/ViewModeTabs.tsx`
  - `packages/web/src/components/wipeout/WipeoutCutBox.tsx`
  - `packages/web/src/components/wipeout/HudBrackets.tsx`

---
*Architecture research document for Milestone v1.4 (Morphological Theme Engine & Structural Component Geometry)*  
*Target repository:* `C:/Users/C-Fu/Documents/gsd-viz`
