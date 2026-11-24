# Project Research Summary: Morphological Theme Engine & Structural Component Geometry

**Project:** `gsd-viz` (Milestone v1.4)  
**Domain:** Physical & Morphological Web Theme Engine, Structural Component Geometry, Developer Cockpit & Telemetry HUD  
**Researched:** 2026-11-24  
**Confidence:** HIGH  

---

## Executive Summary

Through milestones v1.0 to v1.3, `gsd-viz` matured into a multi-theme developer telemetry station featuring 10 dynamic view modes, 11 color palettes, telemetry audio feedback, a GSD Health Station, Command Palette, Flight Recorder, and Phase Workbench. However, styling across all 11 themes remained strictly surface-level: themes altered CSS color variables (`--bg-surface`, `--accent-primary`), but structurally relied on generic rectangular Tailwind cards with rounded corners (`rounded-lg`, `rounded-xl`). Where physical geometries existed (Wipeout chamfers and HudBrackets), they were isolated in fragile, hardcoded component branches (`if (activeTheme.startsWith('wipeout'))`), leaving Tokyo Trilogy and Blueprint CAD themes trapped in generic rounded layouts. Crucially, standard CSS borders were clipped away on diagonal cuts, exposing raw, broken edges.

Milestone v1.4 transforms `gsd-viz` into a true **physical and morphological design system** under a strict **zero-external-dependency architectural mandate**. By leveraging native browser primitives (CSS `clip-path: polygon()`, dual-layer pseudo-element insets, non-scaling SVG overlays, and procedural Web Audio synthesis), the system decouples structural geometry from color tokens. Themes are classified into four distinct morphological families (`standard`, `chamfered`, `technical`, and `cad`) synchronized via root-level `data-geometry` attributes and CSS custom properties (`--geo-radius`, `--geo-chamfer`, `--geo-clip-card`, `--geo-border-width`). To render continuous, razor-sharp 1px/2px borders along cut edges without GPU rasterization drops, the engine introduces the **Twin-Layer Nested Clip-Path Engine**. Structural interactions are encapsulated in a centralized polymorphic primitive suite in `packages/web/src/components/ui/morph/` (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`).

Transitioning web applications into physical, non-rectangular forms introduces severe browser traps: Cumulative Layout Shift (CLS) during geometry morphing, destroyed `:focus-visible` outlines violating WCAG 2.4.7/2.4.13, diagonal text truncation, WebKit/Blink compositing crashes when combining `backdrop-filter` with `clip-path`, and Web Audio API thread saturation. These risks are systematically neutralized through: (1) invariant bounding envelopes with internal safe-area padding reservations, (2) polygon-conforming `:focus-visible::before` pseudo-rings, (3) strict layer isolation decoupling background blurs from clipped frames, (4) native Web Audio scheduling with a 60ms hover debounce and 4-voice polyphony cap in `telemetry-sound.ts`, and (5) fully accessible semantic DOM elements (`<button role="switch">`).

---

## Key Findings

### Recommended Stack

The milestone requires **zero new runtime npm dependencies**. All capabilities are built on modern web standards and utilities already installed in `@gsd-viz/web` (React 19, Tailwind CSS v4, TypeScript 5.8, `clsx`, `tailwind-merge`, and `lucide-react`). Heavy external UI frameworks (Arwes) and audio middleware (Tone.js, Howler.js) were evaluated and rejected due to bundle bloat, React 19 incompatibilities, and frame rate contention.

**Core technologies:**
- **CSS `clip-path: polygon()`**: Fluid structural shape cutout engine for cards and tabs; native GPU compositor execution with `calc(100% - 10px)` preserving mathematically exact 45° cuts without SVG coordinate distortion.
- **Twin-Layer Nested Clip-Path Inset Stack**: Solves the classic CSS diagonal border clipping defect by pairing an outer border carrier with an inner surface layer inset by 1px/2px; zero JS ResizeObservers, 60fps scrolling.
- **Polymorphic UI Primitives Suite (`packages/web/src/components/ui/morph/`)**: React 19 primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`) that dynamically react to root `data-geometry` tokens or accept variant overrides.
- **Tailwind CSS v4 & CSS Custom Properties Engine**: Exposes morphological tokens directly to the DOM (`--geo-radius`, `--geo-chamfer`, `--geo-clip-card`, `--geo-border-width`, `--geo-bracket-display`) with zero runtime overhead.
- **Native Web Audio API Synth Singleton (`telemetry-sound.ts`)**: Sub-16ms tactile mechanical switch audio synchronization on `pointerdown`/`pointerup`, zero network latency, and zero audio asset downloads.

### Expected Features

**Must have (table stakes):**
- **Zero-Layout-Shift Geometry Morphing:** Standardized CSS box-sizing and uniform height envelopes prevent layout shifts during theme switching.
- **Continuous Crisp Border Rendering on Clipped Shapes:** Twin-layer nested clip-path wrapper renders crisp 1px/2px borders along 45° cuts without blur.
- **Accessible Focus Rings on Non-Rectangular Elements:** Polygon-matching `:focus-visible` pseudo-rings adhering to WCAG 2.4.7/2.4.13.
- **Semantic Morphological Token Contract:** Root `[data-geometry="standard|chamfered|technical|cad"]` attributes and CSS variables decoupling geometry from colors.
- **Polymorphic UI Primitives:** Standard tabs, cards, and toggles automatically project appropriate physical geometry based on the active theme.
- **Responsive Safe Insets & Content Clamping:** Safe padding zones prevent text and status badges from being sliced by diagonal cuts.
- **Synchronized Mechanical Audio Linkage:** Web Audio API integration for tactile feedback on pointer events.

**Should have (competitive differentiators):**
- **Tri-Modal / 4-Family Morphological Profiles across All 11 Themes:** Unifies all themes into Standard, Chamfered, Technical, and CAD profiles (Tokyo Trilogy gets chamfers; Blueprint CAD gets calipers).
- **Asymmetric Polygon Tabs (`PolygonTab`):** 45° cut racing navigation tabs with trailing status notches (`[AG]`, `[01]`), active neon pips, and slide micro-interactions.
- **Multi-Style Chamfered Cards (`ChamferCard`):** Single, dual-diagonal, or octagonal cut containers with optional hazard stripe accent bars (`stripe-hazard`).
- **3D Skeuomorphic Mechanical Rocker Switch (`MechanicalToggle`):** 3D perspective rocker (`rotateX(18deg)`), grip ridges, recessed bevel trough, hex screws, LED jewel indicator, and clack sound.
- **Dynamic HUD Corner Brackets & Calipers (`HudFrame` & `CadCrosshairs`):** 4-corner targeting brackets (`┌ ┘`), dimension leader lines, and precision crosshairs.
- **Sci-Fi Diagnostic Callouts (`DiagnosticCallout`):** 45° angled vector leader lines connecting target elements to floating telemetry flags with hex register addresses (`0x7F2A`).
- **Theme Customizer & Geometry Preview Station (`GeometryPreviewStation.tsx`):** Interactive sandbox station with live component testbenches, real-time cut/angle sliders, and CSS export.
- **Pervasive Shell Adoption:** Refactoring Header, Drawer, Telemetry Bar, Command Palette, Health Modal, and Workbench.

**Defer (v2+):**
- **2D Canvas Graph Node Chamfering & Kanban Card Geometric Morphing:** Scheduled for Wave 2 after core primitives and shell adoption stabilize.
- **3D Spatial HUD Brackets in Cosmos View:** Three.js billboarded brackets in 3D galaxy view.
- **Holographic Mouse-Tracking Illumination (`Illuminator`):** Interactive cursor-following glow shader.

### Architecture Approach

The architecture decouples component geometry from theme colors. The project store synchronizes `data-theme` and `data-geometry` attributes onto the `<html>` root element. `packages/web/src/index.css` defines the CSS custom property contract scoped by `[data-geometry]`. Primitives in `packages/web/src/components/ui/morph/` consume these tokens automatically. For modals and drawers, the **Decoupled Visual Shell Pattern** separates background clipping masks from internal scrolling content, ensuring popovers and tooltips are never truncated.

**Major components:**
1. **Morphological Token Engine & `useThemeSync`:** Reactive synchronization of root `data-theme` and `data-geometry` attributes with CSS custom property contracts in `index.css`.
2. **Polymorphic Morph Primitives Suite (`packages/web/src/components/ui/morph/`):** `PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout`.
3. **Hardened Telemetry Audio Engine (`telemetry-sound.ts`):** Singleton Web Audio synthesizer with 60ms debouncing, 4-voice polyphony cap, and native `osc.onended` lifecycle teardown.
4. **Pervasive Shell Architecture:** MasterLayout, Header, ViewModeTabs, PlanInspectorDrawer, and Modals wrapped in theme-reactive visual shells.
5. **Geometry Preview Station & Theme Customizer:** Interactive verification sandbox and live geometry testbench.

### Critical Pitfalls

1. **CSS `clip-path` Border Severance:** Borders are drawn on the bounding box and severed by `clip-path`.  
   *Mitigation:* Use the **Twin-Layer Nested Clip-Path Engine** (`morph-card-carrier` + `morph-card-inner`) where the outer container provides the border stroke and the inner container holds the content inset by 1px/2px.
2. **`backdrop-filter` and SVG Filter Compositing Collapse:** Combining `backdrop-filter: blur(...)` with `clip-path` or SVG filters crashes WebKit and causes black boxes in Blink.  
   *Mitigation:* Strict layer isolation: never place `backdrop-filter` on the same DOM element carrying a `clip-path` or SVG filter; decouple into separate sibling/pseudo-element layers with semi-opaque fallbacks.
3. **Pointer-Event Deadzones & Oversized Cuts:** Naive chamfers leave transparent deadzones that intercept clicks or violate minimum hit target sizes.  
   *Mitigation:* Apply `clip-path` directly to interactive elements, clamp cut depth (`clamp(4px, cut, 16px)`), and portal floating menus to `document.body`.
4. **Cumulative Layout Shift (CLS) on Theme Transitions:** Switching themes shifts headers and cards due to differing border thicknesses and font metrics.  
   *Mitigation:* Enforce strict bounding envelopes (`h-14`, `h-10`), internal padding reservations for border widths, and `scrollbar-gutter: stable both-edges`.
5. **Focus Ring Invisibility (WCAG 2.4.7 / 2.4.13):** Native `outline` draws rectangular boxes outside cut corners, leading developers to set `outline: none`.  
   *Mitigation:* Provide an accessible `:focus-visible::before` pseudo-element matching the exact polygon geometry with ≥ 3:1 contrast ratio.
6. **Audio Thread Saturation and GC Stutter:** Rapid mouse hover events spawn dozens of AudioNodes, triggering latency lag, crackling, and GC pauses.  
   *Mitigation:* Throttle hover sounds to 1 per 60ms, cap polyphony at 4 concurrent voices with oldest-voice steal, and teardown nodes via native `osc.onended` rather than `setTimeout`.

---

## Implications for Roadmap

Based on the research findings and dependency DAG, the recommended implementation for Milestone v1.4 consists of **5 sequential phases**:

### Phase 1: Morphological Token Engine & CSS Geometry Foundation
**Rationale:** The token foundation must be established first. Centralizing `data-geometry` attributes and CSS custom properties in `index.css` enables all downstream components to consume geometry tokens without hardcoded branches.  
**Delivers:** `ThemeGeometryType` in `theme-types.ts`, `useThemeSync` hook in `App.tsx`, root `data-geometry` bindings (`standard`, `chamfered`, `technical`, `cad`) across all 11 themes, base CSS variables in `index.css`, spatial layout envelopes (`scrollbar-gutter: stable`, height locks), contrast-audited tokens.  
**Addresses:** Semantic Morphological Token Contract, Tri-Modal Geometry Mapping across all 11 themes, Zero-Layout-Shift base rules.  
**Avoids:** Pitfall 4 (CLS storms), Pitfall 9 (contrast failures), Anti-Pattern 2 (hardcoded theme branches).

### Phase 2: Polymorphic Structural Primitives Suite (`packages/web/src/components/ui/morph/`)
**Rationale:** Core UI building blocks must be constructed and verified in isolation before retrofitting existing shell views and modals.  
**Delivers:** `PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `CadCrosshairs`, `DiagnosticCallout` in `packages/web/src/components/ui/morph/`. Twin-layer nested clip-path implementation, accessible `:focus-visible` polygon pseudo-rings, WCAG 2.2 compliant `<button role="switch">` semantics, safe-area corner padding slots.  
**Addresses:** Asymmetric Polygon Tabs, Multi-Style Chamfered Cards, 3D Mechanical Rocker, HUD Corner Brackets, Diagnostic Callouts.  
**Avoids:** Pitfall 1 (clip-path border severance), Pitfall 3 (pointer deadzones), Pitfall 5 (corner text truncation), Pitfall 6 (invisible focus outlines), Pitfall 8 (toggle inaccessibility).

### Phase 3: Telemetry Audio Engine Hardening & Tactile Synchronization
**Rationale:** Audio feedback must be hardened against high-frequency event spamming and memory leaks before wiring it to interactive tabs, toggles, and shell controls.  
**Delivers:** Refactored `telemetry-sound.ts` with 60ms event debounce on hover, 4-voice polyphony concurrency limiter with oldest-voice steal, native `osc.onended` lifecycle cleanup (zero `setTimeout`), visibility-aware muting, sub-16ms `pointerdown` tactile click scheduling, mechanical relay clack voice.  
**Addresses:** Synchronized Mechanical Audio Linkage, Tactile State Transitions.  
**Avoids:** Pitfall 7 (audio thread saturation, GC stutter, latency lag), browser Autoplay Policy warnings.

### Phase 4: Pervasive Shell & View-Mode Component Adoption
**Rationale:** With primitives and audio verified, refactor the application shell to systematically adopt the new morphology, eliminating legacy ad-hoc theme checks.  
**Delivers:** Refactored `MasterLayout.tsx`, `Header.tsx`, `ViewModeTabs.tsx`, `Sidebar.tsx`, `BottomTelemetryBar.tsx`, `PlanInspectorDrawer.tsx`, `MarkdownDrawer.tsx`, `HealthStationModal.tsx`, `CommandPalette.tsx`, `CreatePhaseModal.tsx`. Adoption of the Decoupled Visual Shell Pattern for modals and drawers (tooltips/popovers portaled to `document.body`).  
**Addresses:** Pervasive Shell Adoption, Decoupled Modal Shells, Drawer Inner Corner Chamfers.  
**Avoids:** Pitfall 2 (backdrop-filter / clip-path collapse), Pitfall 4 (CLS during navigation), Pitfall 5 (badge slicing in drawers/modals).

### Phase 5: Geometry Preview Station, Theme Customizer & Cross-Browser Verification
**Rationale:** Capstone phase providing user-facing controls, real-time testing sandbox, and final verification across evergreen browsers, high-DPI scaling, and accessibility standards.  
**Delivers:** `GeometryPreviewStation.tsx` (interactive sandbox modal/tab with tab matrix, card gallery, switchboard, caliper workbench, real-time cut/angle sliders, CSS token export), cross-browser validation (Chromium, Safari WebKit, Firefox), automated WCAG 2.1 AA / 2.2 contrast and focus audits, 125%/150% display scaling tests.  
**Addresses:** Theme Customizer & Geometry Preview Station, Looks-Done-But-Isn't verification checklist.  
**Avoids:** Pitfall 2 (WebKit Safari rendering bugs), Pitfall 6 (focus visibility), Pitfall 9 (contrast regressions).

---

### Phase Ordering Rationale

- **Dependency Order:** Tokens (Phase 1) $\rightarrow$ Primitives (Phase 2) $\rightarrow$ Audio Hardening (Phase 3) $\rightarrow$ Shell Integration (Phase 4) $\rightarrow$ Customizer & Verification (Phase 5).
- **Zero Regression:** Primitives are developed and validated in isolation before modifying critical application shell components (`Header`, `ViewModeTabs`, `PlanInspectorDrawer`).
- **Safety Gates:** Audio latency and GC leaks are addressed before wiring audio to dense shell events.

### Research Flags

- **Phases needing deeper research during planning:** None. The research across STACK.md, FEATURES.md, ARCHITECTURE.md, and PITFALLS.md is exhaustive, backed by W3C specs, browser bug trackers, and codebase audits.
- **Phases with standard patterns (skip research-phase):**
  - **Phases 1–5:** All phases use established browser primitives, standard CSS custom properties, and React 19 component patterns documented in detail.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Verified zero-dependency architecture; CSS Masking Module Level 1, React 19, Tailwind v4, Web Audio API standard. |
| Features | HIGH | Complete specification of tri-modal mapping across all 11 themes, structural primitives, and shell adoption targets. |
| Architecture | HIGH | Concrete implementation specs for dual-layer border engine, token cascade, decoupled modal shells, and component contracts. |
| Pitfalls | HIGH | Deep technical analysis of clip-path border severance, backdrop-filter bugs, CLS layout shifts, focus rings, and audio thread bottlenecks with verified mitigations. |

**Overall confidence:** HIGH

### Gaps to Address

- **Safari WebKit Sub-Pixel Border Alignment:** Under certain non-integer DPRs (e.g. 1.25x or 1.5x on Windows, or pinch-zoom on macOS), sub-pixel rendering on `clip-path` can occasionally show a 0.5px hairline gap between the outer carrier and inner surface. Validate with sub-pixel padding tuning (`calc(var(--cut) - 0.5px)`) during Phase 2.
- **Portal Tooltip Positioning:** Ensuring third-party or custom tooltips in modals always portal to `document.body` so that parent `clip-path` containers do not slice them off. Validate in Phase 4.

---

## Sources

### Primary (HIGH confidence)
- **W3C CSS Masking Module Level 1:** Specification for `clip-path`, `polygon()`, and coordinate resolution.
- **W3C Web Audio API Recommendation:** AudioContext lifecycle, node scheduling, and voice release envelopes.
- **W3C Web Content Accessibility Guidelines (WCAG) 2.2:** SC 1.4.3 (Contrast Minimum), SC 1.4.11 (Non-text Contrast), SC 2.4.7 (Focus Visible), SC 2.4.13 (Focus Appearance), SC 2.5.8 (Target Size Minimum).
- **Chromium Issue Tracker (Blink / Skia):** Issues 1171852, 1092008, 1125219 (backdrop-filter and clip-path compositing).
- **WebKit Bugzilla:** Bug 216782 (hardware acceleration dropouts with complex masks).
- **`gsd-viz` Codebase Inspection:** `packages/web/src/index.css`, `theme-types.ts`, `telemetry-sound.ts`, `WipeoutCutBox.tsx`, `ViewModeTabs.tsx`, `Header.tsx`.

### Secondary (MEDIUM confidence)
- **Arwes Sci-Fi UI Framework:** Procedural sci-fi SVG frames and animator lifecycles.
- **The Designers Republic & Darren Wall (*WipEout: The Official History*):** Anti-gravity racing UI design language, 45° asymmetric chamfered box geometry, racing telemetry typography.
- **Industrial CAD & SCADA Standards (ISO 128 / ANSI Y14.5):** Drafting conventions, hairline precision borders, crosshair calipers, dimension leader lines.

---
*Research completed: 2026-11-24*  
*Ready for roadmap: yes*  
