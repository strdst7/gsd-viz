# Feature Research: Morphological Theme Engine & Structural Component Geometry

**Domain:** Physical & Morphological Theme Architecture for Developer Cockpits & Telemetry Stations  
**Milestone:** v1.4 (Morphological Theme Engine & Structural Component Geometry)  
**Researched:** 2026-11-24  
**Confidence:** HIGH (Verified via CSS clip-path / border vector mechanics, codebase audit of all 11 themes, and real-world industrial CAD, anti-gravity racing, and fantasy HUD design systems)

---

## Executive Summary

In milestones v1.0 through v1.3, `gsd-viz` evolved from a flat markdown visualizer into a multi-theme command station featuring 10 dynamic view modes, 11 color palettes (Cyberpunk, Blueprint CAD, Obsidian, Wipeout Light/Dark, Tokyo Trilogy, etc.), telemetry audio feedback, GSD Health Station, Command Palette, Flight Recorder, and Phase Workbench.

However, existing styling across all 11 themes remains predominantly **flat and surface-level**: themes alter CSS color variables (`--bg-surface`, `--accent-primary`), but structurally rely on standard rectangular Tailwind cards with rounded corners (`rounded-lg`, `rounded-xl`). Where geometric styling exists (e.g., `WipeoutCutBox` and `HudBrackets`), it is scattered across ad-hoc, hardcoded conditional checks (`if (activeTheme === 'wipeout' || activeTheme === 'wipeout_dark')`). Themes like Tokyo Trilogy (`tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`) and Blueprint CAD (`blueprint_cad`) are trapped in standard rounded-box layouts, and existing CSS `clip-path` implementations suffer from a critical flaw: **CSS borders are clipped off on diagonal cuts**, leaving chamfered cards with broken, borderless edges.

**Milestone v1.4 breaks through this flat paradigm** by establishing a **Morphological Theme Engine**. Instead of restricting themes to color palettes, `gsd-viz` abstracts physical component geometry into three formal **Geometry Profiles** (`Standard Rounded`, `Chamfered 45° Cut`, and `Technical / Industrial CAD`), supported by polymorphic structural primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `DiagnosticCallout`).

This research document defines the feature landscape, table stakes, competitive differentiators, anti-features, dependency DAG, MVP scope, and competitor comparison for Milestone v1.4.

---

## Feature Landscape

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   MORPHOLOGICAL THEME ENGINE ARCHITECTURE                   │
├─────────────────────────────────────────────────────────────────────────────┤
│  [THEME PROFILE]    Standard (01)        Chamfered (02)     Technical (03)  │
│  [TARGET THEMES]   Obsidian, Paper       Wipeout, Tokyo    Blueprint, Term  │
│  [GEOMETRY TOKENS] --geo-radius: 8px     --geo-cut: 10px   --geo-cut: 0px   │
│                    --geo-bracket: none   --geo-border: 2px --geo-bracket: 8 │
├─────────────────────────────────────────────────────────────────────────────┤
│                         POLYMORPHIC UI PRIMITIVES                           │
│  ┌───────────────┐ ┌────────────────┐ ┌───────────────┐ ┌────────────────┐  │
│  │  PolygonTab   │ │  ChamferCard   │ │MechanicalToggl│ │    HudFrame    │  │
│  │ (Angled Tabs) │ │ (Bordered Cut) │ │ (Tactile 3D)  │ │ (Brackets/CAD) │  │
│  └───────────────┘ └────────────────┘ └───────────────┘ └────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                         PERVASIVE SHELL ADOPTION                            │
│  [Header Tabs]   [Plan Drawer]   [Telemetry Bar]   [Command Palette]        │
│  [Health Modal]  [Workbench]     [Kanban Cards]    [2D DAG Nodes]           │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### Table Stakes (Users Expect These)

Features users assume exist in a physical/geometric theme engine. Missing any item makes the interface feel broken, amateurish, or frustrating to use during active engineering sessions.

| Feature | Why Expected | Complexity | Implementation Notes |
|---------|--------------|------------|----------------------|
| **Zero-Layout-Shift Geometry Morphing** | When developers toggle between Standard, Chamfered, and CAD themes, layouts must not shift or reflow text abruptly. | MEDIUM | Standardized CSS box-sizing and uniform height envelopes (e.g. 36px tabs, 14px header baselines). Chamfer cuts must be calculated inside safe padding zones (`calc(100% - var(--geo-cut))` with inner padding $\ge$ cut depth). |
| **Continuous Crisp Border Rendering on Clipped Shapes** | Plain CSS `border` fails on `clip-path` because borders are drawn on the bounding box and clipped away at angles. Users expect razor-sharp 1px/2px borders along the diagonal cuts. | HIGH | Implement a **Twin-Layer Clip-Path Wrapper** or **Vector SVG Mask** primitive: an outer container clipped to the polygon with `background: var(--border-color)`, padding equal to border thickness (1px/2px), wrapping an inner container clipped to the matching polygon with `background: var(--bg-surface)`. Zero blur, 100% hardware-accelerated. |
| **Accessible Focus Rings on Non-Rectangular Elements** | Browsers draw rectangular `outline` rings that clash horribly with cut corners and trigger accessibility warnings. | MEDIUM | Support custom `:focus-visible` styling: when clipped, apply an outer glow (`box-shadow: 0 0 0 2px var(--accent-primary)`) filtered through the outer clip wrapper, or an SVG border highlight with `aria-focus` cues. |
| **Semantic Morphological Token Contract** | Developers expect themes to declare their geometry predictably in CSS and TypeScript, not through hardcoded component branches. | LOW | Establish root CSS tokens (`--geo-corner-radius`, `--geo-corner-cut`, `--geo-border-width`, `--geo-bracket-display`, `--geo-bracket-size`) and standard data attributes: `[data-geometry="standard" \| "chamfered" \| "technical"]`. |
| **Polymorphic UI Primitives** | Standard buttons, tabs, and panels must automatically adapt their physical geometry to the active theme without rewriting view code. | MEDIUM | Core structural primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `DiagnosticCallout`) consume active geometry tokens automatically or accept explicit variant overrides. |
| **Responsive Safe Insets & Content Clamping** | Dense tables, Kanban cards, and drawers must not clip text or buttons when rendered with 10px–16px corner cuts. | LOW | Math clamping on cut depths (`clamp(4px, var(--geo-corner-cut), 16px)`) combined with minimum safe padding classes (`px-4 py-2`). |
| **Synchronized Mechanical Audio Linkage** | Physical UI controls (rocker switches, polygon tabs) feel hollow without tactile feedback. | LOW | Wire structural component interactions directly into `@gsd-viz/web`'s existing Web Audio API sound synthesis engine (`playTelemetrySound('click' \| 'nav' \| 'switch' \| 'phase')`). |

---

### Differentiators (Competitive Advantage)

Features that set `gsd-viz` apart from ordinary flat web dashboards. These elevate the developer experience into a high-craft tactile station inspired by anti-gravity racing telemetry (Wipeout), industrial CAD drafting (AutoCAD / Diazo), and tactical starship bridge consoles.

| Feature | Value Proposition | Complexity | Implementation Notes |
|---------|-------------------|------------|----------------------|
| **Tri-Modal Morphological Profiles across All 11 Themes** | Unifies all existing themes under 3 distinct physical geometry archetypes: **Standard** (Obsidian, Paper, Cyberpunk), **Chamfered 45°** (Wipeout Light/Dark, Tokyo Shinjuku/Akihabara/Ginza), and **Technical / CAD** (Blueprint CAD, Blueprint, Terminal HUD). | MEDIUM | Replaces fragmented per-theme checks with a unified `geometry: ThemeGeometry` property in `ThemeDefinition` and `[data-geometry]` attributes in `index.css`. Tokyo themes and Blueprint CAD immediately receive their native structural identities. |
| **Asymmetric Polygon Tabs (`PolygonTab`)** | Delivers iconic Wipeout / racing telemetry navigation tabs featuring 45° diagonal cut angles, trailing status notch tags (`[AG]`, `[DWG]`, `[01]`), active neon pip indicators, and reversible notch directions. | MEDIUM | Polymorphic tab primitive supporting top-right cut, bottom-right cut, dual cut, and notch-tail variants. Employs CSS polygon clipping with active hover slide transitions (`transform: translateY(-1px)`) and distinct active fill styles. |
| **Multi-Style Chamfered Cards (`ChamferCard`)** | Replaces generic rounded cards with precision-cut industrial chassis cards featuring single bottom-right chamfers, dual diagonal chamfers, inverted notches, header accent strips, and hazard warning diagonal stripe bars (`stripe-hazard`). | MEDIUM | Reusable card container using the twin-layer clipped border architecture. Supports selectable corner cuts (`cutCorner="bottom-right" \| "top-right" \| "both" \| "all"`), configurable cut depth (4px–20px), and optional warning stripes. |
| **3D Skeuomorphic Mechanical Rocker Switch (`MechanicalToggle`)** | Delivers real-world industrial hardware tactile switches: 3D perspective rocker paddle (`perspective: 600px`, `rotateX(18deg)`), machined grip ridges, recessed bevel trough (`chassis-bevel`), corner hex screws (`.hex-screw`), illuminated LED jewel lamps (green/amber/red), and mechanical clack audio. | HIGH | CSS 3D transforms (`rotateX` tilt on click) bound to an accessible `<input type="checkbox" role="switch">`. Includes corner hex bolt graphics, status LED indicator with glowing radial gradients, and keyboard navigation support (`[Space]` / `[Enter]`). |
| **Dynamic HUD Corner Brackets & Calipers (`HudFrame` & `CadCrosshairs`)** | Transforms blueprints and terminal views into precision drafting consoles with 4-corner targeting brackets (`┌`, `┐`, `└`, `┘`), millimeter dimension leader lines (`\|--- 128px ---\|`), and crosshair calipers with reticle circles. | MEDIUM | `HudFrame` wraps any container with corner brackets that automatically scale and align to the container's bounds. `CadCrosshairs` renders precision SVG calipers with coordinate readouts and technical axis labels (`X-AXIS`, `DATUM`). |
| **Sci-Fi Diagnostic Callouts (`DiagnosticCallout`)** | Floating status callout boxes connected by 45° angled vector leader lines to target DOM elements (e.g. graph nodes, critical phase warnings, or agent provenance badges), displaying memory hex addresses (`0x7F2A`) and micro-barcodes. | HIGH | SVG-assisted dynamic callout component that calculates offset anchors between a target element and its floating telemetry tag. Renders a glowing leader line, endpoint circle dot, tabular hex readouts, and monospace metadata flags. |
| **Theme Customizer & Geometry Preview Station** | Interactive sandbox station where developers can inspect all 11 themes, test component morphing, override geometry profiles in real time (e.g. force CAD brackets onto Obsidian or Chamfers onto Terminal), adjust cut angles/depths, toggle audio feedback, and copy generated CSS token variables. | MEDIUM | Dedicated modal and drawer view (`GeometryPreviewStation.tsx`) featuring live interactive component testbenches (Tab matrix, Card gallery, Rocker switchboard, Caliper workbench) with instant visual updates. |
| **Pervasive Shell & View-Mode Component Adoption** | Structural component geometry is not confined to isolated demos—it is systematically adopted across the entire application shell: Header view tabs, Plan Inspector Drawer, Bottom Telemetry Bar, Command Palette, Health Station Modal, Workbench Modals, Kanban task cards, and 2D DAG nodes. | HIGH | Systematic refactoring of shell components to adopt `PolygonTab`, `ChamferCard`, `MechanicalToggle`, and `HudFrame`, replacing legacy ad-hoc styling and hardcoded conditional classes. |

---

### Anti-Features (Commonly Requested, Often Problematic)

Techniques and features that sound attractive on paper but introduce crippling technical debt, performance degradation, or accessibility failures.

| Anti-Feature | Why Requested | Why Problematic | What to Do Instead |
|--------------|---------------|-----------------|-------------------|
| **Hardcoded Per-Component Theme `if/else` Checks** | Quick to patch in a single component when adding a new theme. | Creates catastrophic technical debt. Every new theme requires modifying dozens of files. Leads to inconsistent styling, code duplication, and bugs (as seen in v1.3 where Tokyo themes were neglected). | Use the **Morphological Geometry Token Contract** and **Polymorphic Primitives**. Components check `profile === 'chamfered'` or consume CSS variables, completely decoupled from theme IDs. |
| **Unconstrained Arbitrary SVG Path Clipping** | Designers want complex organic, multi-curved, or irregular sci-fi geometric contours. | Extreme responsive fragility. SVG paths do not scale predictably with dynamic text content; text overflows, buttons get cut in half on narrow screens, and rendering performance plummets. | Standardize on **parameterized 45° chamfers, right-angle CAD brackets, and stepped notches**. Constrain cut sizes to a validated numeric range (4px–20px) with calc clamping. |
| **Canvas / WebGL DOM Replacement for Standard Controls** | Attempting to draw buttons, tabs, and cards entirely inside Canvas or Three.js for 100% custom shaders. | Completely destroys DOM accessibility, keyboard navigation, screen-reader compatibility, browser copy/paste, and mobile touch zooming. | Keep all UI controls in standard semantic HTML (`<button>`, `<nav>`, `<input role="switch">`) enhanced with CSS `clip-path`, pseudo-elements, and lightweight vector overlays. Canvas/WebGL is reserved strictly for 2D/3D graph view canvases. |
| **Continuous Screen-Shake, Heavy Scanlines, & Violent Glitch Shaders** | Cyberpunk and sci-fi trope that looks dramatic in 5-second video teasers. | Causes severe cognitive fatigue, eye strain, and motion sickness during real 8-hour engineering sessions. Severely degrades text legibility and graph scanability. | Strictly enforce **subtle, high-contrast, functional aesthetics**. Use crisp hairline borders, static dot matrices, and snappy (150ms) micro-transitions. Keep CRT scanlines and chromatic aberration strictly disabled or tucked under an opt-in accessibility toggle. |
| **Heavy 3D Skeuomorphic Textures & Giant Bitmap Assets** | Creating realistic metal brushing, rust, or photo-real plastic textures using heavy PNG/WebP textures. | Bloats bundle sizes, breaks color theming (cannot dynamically recolor bitmap textures), and slows initial render time on slower networks. | Implement skeuomorphic depth entirely via **pure CSS gradients** (`linear-gradient`, `radial-gradient`), procedural box-shadows (`inset 0 1px 0 rgba(255,255,255,0.1)`), and inline vector SVGs. Zero external image assets required. |
| **Inaccessible Non-Standard Switch Controls** | Building custom toggle switches using non-semantic `<div>` elements without ARIA roles. | Screen readers cannot detect switch state; keyboard navigation ([Tab], [Space], [Enter]) breaks completely. | Always back `MechanicalToggle` with a hidden native `<input type="checkbox">` or standard `<button role="switch" aria-checked="...">` with full keyboard handlers. |

---

## Detailed Structural Component Specifications

### 1. `PolygonTab` (Asymmetric Cut Navigation Tabs)
- **Geometry:** 45° diagonal cut on bottom-right or top-right corner.
- **Formulas:**
  - `cutCorner="bottom-right"`: `clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, 0 100%)`
  - `cutCorner="top-right"`: `clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%)`
- **Telemetry Notch:** Optional trailing tag box displaying index numbers (`[01]`), mode tags (`[AG]`), or status dots.
- **States:**
  - *Default:* Muted surface fill, subtle border.
  - *Hover:* Slides up 1px (`transform: translateY(-1px)`), border illuminates with theme accent.
  - *Active:* Solid high-contrast fill (e.g. Wipeout Red `#ff001e` or CAD Cyan `#64ffda`), text inverts to pure contrast white/black, accompanied by a subtle drop-glow.
- **Sound:** Emits `'nav'` audio pulse on activation.

### 2. `ChamferCard` (Bordered Precision Cut Containers)
- **Geometry:** Supports 4 corner cut configurations: `bottom-right`, `top-right`, `both` (dual-diagonal), and `all` (octagonal).
- **Border Architecture:**
  ```html
  <div class="chamfer-card-outer" style="clip-path: var(--polygon); background: var(--border-color); padding: 1px;">
    <div class="chamfer-card-inner" style="clip-path: var(--polygon); background: var(--bg-surface); padding: 16px;">
      <!-- Content Zone -->
    </div>
  </div>
  ```
- **Hazard Stripes Bar (`stripe-hazard`):** Optional top or bottom accent bar with repeating 45° warning stripes (`repeating-linear-gradient(45deg, var(--accent) 0 8px, transparent 8px 16px)`).
- **Applications:** Kanban cards, Plan Inspector Drawer sections, Health diagnostic report cards, Modal containers.

### 3. `MechanicalToggle` (Tactile 3D Rocker Switch)
- **Visual Structure:**
  - *Chassis Faceplate:* Linear gradient metallic frame with inset drop shadow and 4 corner countersunk hex screws (`.hex-screw`).
  - *Recessed Trench:* Dark sunken bevel (`box-shadow: inset 0 4px 8px rgba(0,0,0,0.8)`).
  - *Rocker Paddle:* Two-tone angled paddle with 3 horizontal grip ridges.
  - *LED Jewel Lamp:* Circular indicator with radial gradient glow (red when unpowered, glowing emerald/cyan when active).
- **Physical Dynamics:**
  - Checked State: `transform: perspective(600px) rotateX(18deg)`
  - Unchecked State: `transform: perspective(600px) rotateX(-18deg)`
  - Active Press: `transform: perspective(600px) scale(0.96)`
- **Audio Linkage:** Plays mechanical relay snap (`'click'`) on toggle.

### 4. `HudFrame` & `CadCrosshairs` (Corner Brackets & Calipers)
- **Brackets (`HudFrame`):** Renders L-shaped technical brackets on all 4 corners or opposite diagonal corners (top-left + bottom-right). Supports configurable bracket size (6px–16px), line width (1px–3px), and dynamic color binding.
- **Crosshair Calipers (`CadCrosshairs`):** Renders precision SVG crosshair reticles with center circles, coordinate leader lines, and technical datum labels (`X-DATUM`, `CAL-01`).
- **Applications:** Blueprint CAD view panels, Drawer headers, Terminal HUD framing, 2D DAG background overlays.

### 5. `DiagnosticCallout` (Sci-Fi Leader Line & Status Flag)
- **Structure:** Anchor dot on target element $\rightarrow$ 45° angled leader line $\rightarrow$ horizontal extension $\rightarrow$ floating telemetry flag box.
- **Telemetry Readouts:** Displays target entity ID, register address (`0x7F2A`), status badge (`VERIFIED` / `FAIL`), and monospace metadata.
- **Applications:** Graph node anomaly inspection, Git provenance author flags, Health Station drift indicators.

---

## Theme Geometry Profile Mapping

All 11 existing themes in `gsd-viz` are mapped to one of the 3 morphological geometry profiles:

| Geometry Profile | Themes Included | Corner Treatment | Borders | Controls Style | Framing Accents |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Standard (Rounded)** | `obsidian`, `paper`, `cyberpunk` (standard) | `rounded-lg` / `rounded-xl` (6px–12px radius) | Subtle 1px solid hairline (`--border-subtle`) | Smooth rounded pill toggles, standard buttons | Soft ambient drop shadows, flat clean elevation |
| **Chamfered (45° Cut)** | `wipeout_light`, `wipeout_dark`, `tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza` | 45° polygon chamfers (8px–12px cut) on tabs & cards | High-contrast 1px/2px solid borders following cut geometry | Angular cut buttons, mechanical rocker switches | Dot matrix patterns, hazard warning bars, speed lines |
| **Technical / CAD (Right-Angle)** | `blueprint_cad`, `blueprint`, `terminal` | Precision 0px / 90° right angles (zero radius) | 1px precision drafting lines, dashed divider rules | Square CAD checkboxes with 'X' checks, industrial toggles | Corner brackets (`┌ ┘`), crosshair reticles, dimension leader lines |

---

## Feature Dependencies

The following dependency graph dictates the implementation sequence for Milestone v1.4:

```
[Morphological CSS & Token Schema] (Phase 24)
    │
    ├──requires──> [Polymorphic Structural Primitives] (Phase 25)
    │                  ├── PolygonTab
    │                  ├── ChamferCard
    │                  ├── MechanicalToggle
    │                  ├── HudFrame & CadCrosshairs
    │                  └── DiagnosticCallout
    │                        │
    │                        ├──enhances──> [Pervasive Shell Adoption] (Phase 26)
    │                        │                  ├── Header & ViewModeTabs
    │                        │                  ├── PlanInspectorDrawer
    │                        │                  ├── BottomTelemetryBar
    │                        │                  └── Modals (Health, Command Palette, Workbench)
    │                        │                        │
    │                        └───────────────requires─┴──> [Theme Customizer & Preview Station] (Phase 27)
    │                                                          ├── Live Geometry Sandbox
    │                                                          ├── Real-Time Cut & Angle Sliders
    │                                                          └── CSS Token Export Engine
```

### Dependency Notes

- **Primitives require CSS & Token Schema:** Structural components (`PolygonTab`, `ChamferCard`, etc.) rely on CSS variables (`--geo-corner-cut`, `--geo-border-width`, etc.) and root `[data-geometry]` attributes to render correct styles without hardcoded theme branching.
- **Shell Adoption requires Primitives:** Header tabs, drawers, and modals cannot be refactored until the underlying polymorphic primitives are fully tested and support zero-layout-shift behavior.
- **Theme Customizer requires Shell & Primitives:** The interactive Geometry Preview Station tests and visualizes all components across all 11 themes, serving as the capstone verification station for the entire milestone.

---

## MVP Definition (Milestone v1.4 Scope)

### Launch With (v1.4 Core MVP)

The minimum set of deliverables required to complete Milestone v1.4:

- [ ] **Morphological Token Architecture:** Define root CSS geometry variables and `ThemeGeometry` types (`'standard' | 'chamfered' | 'technical'`) across all 11 theme definitions.
- [ ] **`PolygonTab` Primitive:** Asymmetric cut navigation tab component with safe text insets, active status fills, and telemetry audio trigger.
- [ ] **`ChamferCard` Primitive:** Twin-layer clipped border container supporting single-cut, dual-cut, and hazard stripe variants with 100% crisp border rendering.
- [ ] **`MechanicalToggle` Primitive:** 3D tactile rocker switch with grip ridges, hex screws, LED jewel indicator, full keyboard accessibility, and sound effect linkage.
- [ ] **`HudFrame` & `CadCrosshairs`:** Precision corner brackets and crosshair calipers for CAD and terminal themes.
- [ ] **`DiagnosticCallout`:** Angled vector leader line and floating telemetry flag component for graph/drawer anomalies.
- [ ] **Pervasive Shell Adoption:** Refactor `ViewModeTabs`, `Header`, `PlanInspectorDrawer`, `BottomTelemetryBar`, and modals (`HealthStationModal`, `CommandPalette`, `CreatePhaseModal`) to use the new structural primitives.
- [ ] **Theme Customizer / Geometry Preview Station:** Interactive playground modal/tab to test all components, toggle geometry overrides, tweak chamfer cut sizes, and verify audio feedback across all 11 themes.

### Add After Validation (v1.4.x Polish)

Features to add once core primitives and shell adoption are stable:

- [ ] **2D Graph Node Chamfering:** Apply chamfered cards and HUD brackets to custom React Flow / G6 node cards in the 2D DAG.
- [ ] **Kanban Card Geometric Morphing:** Morph individual Kanban task cards according to the active theme geometry.
- [ ] **User Preset Geometry Storage:** Persist user-customized cut depths (e.g. 14px chamfers) in `localStorage`.

### Future Consideration (v1.5+ / v2)

- [ ] **3D Spatial HUD Brackets in Cosmos View:** Three.js-rendered 3D billboarded brackets framing nodes in the 3D Cosmos view.
- [ ] **Holographic Mouse-Tracking Illumination (`Illuminator`):** Interactive cursor-following glow effect for sci-fi and cyberpunk cards.

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority | Rationale |
|---------|------------|---------------------|----------|-----------|
| **Morphological CSS Tokens & Types** | HIGH | LOW | **P1** | Essential foundation; eliminates technical debt and enables all primitives. |
| **`PolygonTab` (Asymmetric Cut Tabs)** | HIGH | MEDIUM | **P1** | High visual impact; primary navigation entry point across all view modes. |
| **`ChamferCard` (Twin-Layer Clipped Borders)** | HIGH | MEDIUM | **P1** | Solves the broken border problem on clipped containers; used throughout drawer and modals. |
| **`MechanicalToggle` (3D Tactile Rocker)** | HIGH | HIGH | **P1** | Core tactile differentiator for Operate mode, sound toggle, and settings switches. |
| **`HudFrame` & `CadCrosshairs`** | MEDIUM | LOW | **P1** | Immediately transforms Blueprint CAD and Terminal themes into precision drafting tools. |
| **Pervasive Shell Adoption (Header, Drawer, Bar)** | HIGH | HIGH | **P1** | Delivers complete consistency across the app, replacing legacy ad-hoc code. |
| **Theme Customizer / Preview Station** | HIGH | MEDIUM | **P1** | Primary verification and demonstration station for Milestone v1.4. |
| **`DiagnosticCallout` (Leader Lines)** | MEDIUM | MEDIUM | **P2** | Excellent for health anomalies and graph callouts; non-blocking for shell launch. |
| **2D Graph & Kanban Node Chamfering** | MEDIUM | HIGH | **P2** | Deepens visual immersion inside canvas views; scheduled for wave 2 of adoption. |
| **3D Spatial Billboard Brackets (Cosmos)** | LOW | HIGH | **P3** | Future polish candidate; 3D view is already visually rich. |

---

## Competitor Feature Analysis

| Dimension | Standard Dashboards (Linear, GitHub, Vercel) | Sci-Fi UI Frameworks (Arwes) | Video Game / Telemetry HUDs (Wipeout, CP2077) | `gsd-viz` (Milestone v1.4 Approach) |
| :--- | :--- | :--- | :--- | :--- |
| **Geometry Archetypes** | 100% Rounded Rectangle (`rounded-md`, `rounded-lg`). Zero physical variety. | Octagonal / Sci-Fi frames only. No standard or CAD modes. | High-speed chamfers, angled HUD brackets, military telemetry. | **Tri-Modal Morphological Engine:** Seamlessly transitions between Standard, Chamfered, and CAD profiles across 11 themes. |
| **Border Handling on Cut Corners** | N/A (Standard CSS borders only). | SVG-based frames with fixed viewBox, prone to scaling quirks. | Game engine mesh/shader rendering (not web DOM). | **Twin-Layer Clip-Path Wrapper & SVG Masking:** Crisp, hardware-accelerated 1px/2px borders with zero blur. |
| **Tactile Controls** | Flat CSS toggle pills (iOS style). | Glowing holographic buttons with SVG borders. | Mechanical switches, illuminated pushblocks, tactile latches. | **3D Skeuomorphic Rocker Switch:** CSS 3D perspective tilt, grip ridges, hex bolts, LED jewel lamp, and mechanical click SFX. |
| **Accessibility & Keyboard Nav** | High (standard browser controls). | Poor (custom divs, incomplete ARIA roles, inconsistent focus rings). | N/A (Controller / Gamepad oriented). | **Fully Accessible Semantic DOM:** Native `<button>` and `<input role="switch">` wrappers, conforming focus rings, and full keyboard navigation. |
| **Audio-Visual Telemetry** | Silent (zero audio feedback). | High-tech bleeps and clicks via custom sound manager. | Synchronized racing audio cues, relay clacks, radar sweeps. | **Built-in Web Audio Telemetry Engine:** Polymorphic components automatically trigger synthesized clicks, nav pulses, and relay clacks. |
| **Developer Customization** | Light / Dark mode toggle only. | Static theme provider. | Hardcoded game HUD assets. | **Theme Customizer & Preview Station:** Interactive sandbox to override geometry profiles, tweak cut angles, and audit CSS variables. |

---

## Sources & Verification

- **W3C CSS Shapes & Masking Module Level 1:** `clip-path` polygon syntax, border-box clipping limitations, and CSS mask gradient techniques (HIGH confidence, verified against W3C specification).
- **CSS-Tricks / MDN Web Docs:** *Clipping and Masking in CSS*, *Creating Non-Rectangular Shapes with Borders* (HIGH confidence).
- **Arwes Sci-Fi UI Framework (`@arwes/react`, `@arwes/frames`):** Analysis of procedural sci-fi SVG frames, animator state lifecycles, and audio synchronization patterns (MEDIUM confidence).
- **The Designers Republic & Darren Wall (*WipEout: The Official History*):** Anti-gravity racing UI design language, 45° asymmetric chamfered box geometry, high-contrast racing telemetry typography, and status notch badges (HIGH confidence).
- **Industrial CAD & SCADA Standards (ISO 128 / ANSI Y14.5):** Architectural drafting conventions, hairline precision borders, crosshair calipers, dimension leader lines, and Diazo blueprint grids (HIGH confidence).
- **`gsd-viz` Codebase Audit:** Analysis of `index.css`, `theme-types.ts`, `ViewModeTabs.tsx`, `Header.tsx`, `PlanInspectorDrawer.tsx`, `sample_themes/wipeout_enterprise_dashboard.html`, `sample_themes/architectural_blueprint_cad_spec_sheet.html`, and `sample_themes/tactile-hardware-rackmount.html` (HIGH confidence, first-party codebase inspection).

---
*Feature research for: gsd-viz Milestone v1.4 (Morphological Theme Engine & Structural Component Geometry)*  
*Document written: 2026-11-24*
