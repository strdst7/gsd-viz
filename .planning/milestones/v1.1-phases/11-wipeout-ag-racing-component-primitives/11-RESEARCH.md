# Phase 11: Wipeout AG-Racing Component Primitives - Research

**Researched:** 2026-11-11
**Domain:** Wipeout Sci-Fi Design System, Geometric CSS/SVG HUD Primitives, Web Audio API Sound Synthesizer, React UI Components
**Confidence:** HIGH

## Summary

Phase 11 implements the reusable Wipeout AG-Racing component primitives (`WipeoutCutBox`, `HudBrackets`, `TechBorderCorners`, `DottedMeter`, `DashedProgressBar`, and `telemetry-sound.ts`) inside `packages/web/src/components/wipeout/`. These primitives faithfully replicate the visual aesthetics, geometric clipping formulas, micro-interactions, and mechanical audio cues specified in `sample_themes/wipeout_enterprise_dashboard.html` [VERIFIED: sample_themes/wipeout_enterprise_dashboard.html:15-135, 793-827].

The design system is heavily inspired by Psygnosis / Studio Liverpool's *WipEout 2048* / *HD Fury* graphic design (The Designers Republic style): high-contrast technical telemetry, 45-degree chamfered polygon cutouts, monochrome technical typography (`Rajdhani`, `Barlow Condensed`, `Share Tech Mono`), high-density dot matrix progress gauges, segmented acceleration pad bars, and synthesized audio blips.

All component primitives integrate seamlessly with the existing theme engine established in Phase 10 (`data-theme="wipeout"`) [VERIFIED: packages/web/src/index.css:97-118]. Web Audio feedback requires zero external audio assets (0 kB network footprint) and gracefully respects user privacy, autoplay policies, and audio mute preferences.

**Primary recommendation:** Build self-contained, typed React 19 component primitives in `packages/web/src/components/wipeout/` using Tailwind CSS v4 utility classes and CSS variables, with a Web Audio API audio telemetry module (`telemetry-sound.ts`) that is disabled by default or triggered conditionally via project store settings.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Implementation Decisions
- **Scope and Source of Truth (WIP-01, WIP-02, WIP-03):**
  - The visual blueprint is strictly `sample_themes/wipeout_enterprise_dashboard.html`.
  - Phase 11 builds the reusable component primitives that Phase 13 (the layout shell) will compose.
  - The primitives include:
    1. `<WipeoutCutBox />` / `.wo-cut-box`: Chamfered polygon box with clip-path `polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)`. Supports variants (default, active, red, black, dark-blue HUD). Active hover transitions (turns red `#ff001e` with white text and smooth `translateY(-1px)`).
    2. `<HudBrackets />` / `.hud-brackets`: Container wrapper with CSS pseudo-element technical corner brackets (top-left and bottom-right 8x8px 2px solid accents).
    3. `<TechBorderCorners />` / `.tech-border-corners`: Corner tick symbols (`┌` and `┘`) monospace brackets.
    4. `<DottedMeter />` / `.dot-matrix`: Dotted/matrix progress bar component simulating the "OBJECTIVE SPEED" and telemetry meters from the sample dashboard.
    5. `<DashedProgressBar />`: Segmented mechanical dash progress bar simulating the "ACCELERATION PADS" meter from the sample dashboard.
    6. Interactive Feedback & Audio Telemetry: Web Audio API synthesizer for lightweight mechanical clicks/telemetry feedback (toggleable via UI sound state, default silent/opt-in) with 60fps red row glows.
- **File Organization:**
  - Component primitives live under `packages/web/src/components/wipeout/`:
    - `WipeoutCutBox.tsx`
    - `HudBrackets.tsx`
    - `TechBorderCorners.tsx`
    - `DottedMeter.tsx`
    - `DashedProgressBar.tsx`
    - `telemetry-sound.ts` (Web Audio API mechanical clicks synthesizer)
    - `index.ts` (barrel export)
  - Unit tests live under `packages/web/test/wipeout-primitives.test.ts`.
- **Non-Regression & Styling Contract:**
  - Primitives must use Tailwind classes and CSS custom properties mapped to `--wo-red`, `--wo-black`, `--wo-light-gray`, `--wo-row-gray`, `--wo-blue-hud`, and `--wo-green-pass`.
  - Graceful rendering across browser engines without layout shift.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| WIP-01 | Typography & Color tokens established for Wipeout Enterprise: Rajdhani, Barlow Condensed, Share Tech Mono, `--wo-red` (#ff001e), `--wo-black` (#0b0c10), `--wo-light-gray` (#e6e9ed), `--wo-blue-hud` (#002244), and `--wo-green-pass` (#0d8744). | Verified existing color definitions in `sample_themes/wipeout_enterprise_dashboard.html:15-22` and font declarations in `index.html` & `index.css:97-118`. Defined exact CSS custom properties and fallback mappings. |
| WIP-02 | Structural component utilities built: `.wo-cut-box` (chamfered polygon clip-path), `.hud-brackets` (corner bracket lines), `.tech-border-corners` (bracket text symbols), `.tech-grid-bg` (radial grid dots), and `.dot-matrix` / dashed progress indicators. | Extracted exact CSS formulas, pseudo-element coordinates, and SVG/div structures from lines 40-140 and 410-475 of reference dashboard. |
| WIP-03 | Interactive audio and hover telemetry feedback: mechanical transitions, active row red glow, high-contrast hover states matching `sample_themes/wipeout_enterprise_dashboard.html`. | Reverse-engineered `playBeep` Web Audio API sound generator (`sine`, `square`, `triangle`, `sawtooth` oscillators with exponential gain decay). Researched browser audio policy handling and store toggle state. |
</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Chamfered Polygon Geometry (`WipeoutCutBox`) | Browser / Client CSS | React Component Props | Handled via CSS `clip-path` hardware acceleration and SVG mask fallback |
| Corner HUD Brackets & Ticks | Browser / Client CSS | React Wrapper Component | Pseudo-elements `::before` and `::after` with absolute positioning |
| Telemetry Dotted & Dashed Progress Gauges | React Component DOM | CSS Radial Gradient / Flex Segments | Pure vector/CSS rendering for dynamic progress (0-100%) |
| Web Audio API Sound Synthesizer | Browser AudioContext | Zustand UI Settings Store | Direct client audio synthesis without fetching or decoding media files |
| Interactive Hover & Row Active Glows | Browser / Client CSS | Tailwind Transitions & Hover Classes | 60fps transitions using CSS cubic-bezier curves |

---

## Detailed Technical Investigation

### 1. Wipeout Visual Formula & CSS Token Definitions (Lines 15-130)

From `sample_themes/wipeout_enterprise_dashboard.html` [VERIFIED: sample_themes/wipeout_enterprise_dashboard.html:15-130]:

```css
:root {
  --wo-red: #ff001e;
  --wo-black: #0b0c10;
  --wo-light-gray: #e6e9ed;
  --wo-row-gray: #eceff2;
  --wo-blue-hud: #002244;
  --wo-green-pass: #0d8744;
}
```

#### A. Chamfer Cut Box Geometry (`.wo-cut-box`)
- **Formula:** `clip-path: polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%);`
- **Bottom-Right Cutout:** The bottom-right corner cuts inward at a 45-degree angle starting 10px from the bottom and 10px from the right edge.
- **Top Cutout (Navigation Tab Variant):** `clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);` (used for header tabs).
- **Transitions:** `transition: all 0.15s cubic-bezier(0.2, 0.8, 0.2, 1);`
- **Default Hover:**
  ```css
  background-color: #ff001e !important;
  color: #ffffff !important;
  transform: translateY(-1px);
  ```
- **Active State (`.active-cut-box`):**
  ```css
  background-color: #ff001e !important;
  color: #ffffff !important;
  box-shadow: 0 4px 12px rgba(255, 0, 30, 0.35);
  ```

#### B. Technical Corner Brackets (`.hud-brackets`)
- **Container Requirements:** Must have `position: relative`.
- **Top-Left (`::before`):**
  - Dimensions: `width: 8px; height: 8px;`
  - Position: `top: -2px; left: -2px;`
  - Border: `border-top: 2px solid currentColor; border-left: 2px solid currentColor;`
- **Bottom-Right (`::after`):**
  - Dimensions: `width: 8px; height: 8px;`
  - Position: `bottom: -2px; right: -2px;`
  - Border: `border-bottom: 2px solid currentColor; border-right: 2px solid currentColor;`
- **Pointer Events:** `pointer-events: none;`

#### C. Technical Corner Ticks (`.tech-border-corners`)
- Monospace unicode glyphs:
  - Top-left `::before`: Content `'┌'`, `font-family: monospace; font-size: 14px; font-weight: 900;`
  - Bottom-right `::after`: Content `'┘'`, `font-family: monospace; font-size: 14px; font-weight: 900;`

#### D. Telemetry Grid & Dot Matrix Formulas
- **Subtle Background Grid (`.tech-grid-bg`):**
  ```css
  background-image: radial-gradient(rgba(0, 0, 0, 0.08) 1px, transparent 1px);
  background-size: 14px 14px;
  ```
- **Dotted Matrix Progress Bar (`.dot-matrix`):**
  ```css
  background-image: radial-gradient(#ff001e 1.5px, transparent 1.5px);
  background-size: 5px 5px;
  ```

#### E. Segmented Acceleration Pads Formula (Lines 469-475)
- Multi-segment flex meter consisting of 5-8 discrete segments:
  - Total height: 8px (`h-2`).
  - Active segment: `bg-black` or `bg-[#ff001e]` (for peak/turbo segment).
  - Inactive segment: `bg-gray-200`.
  - Border radius: `rounded-sm` (2px).
  - Gap: `space-x-1.5` (6px).

---

### 2. Web Audio API Telemetry Synthesizer Architecture

From lines 793-816 in `sample_themes/wipeout_enterprise_dashboard.html`:

```javascript
function playBeep(freq = 600, type = 'sine', duration = 0.08) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Graceful fallback
  }
}
```

#### Audio Sound Profile Map
The dashboard uses specific frequencies and wave forms for distinct user actions [VERIFIED: sample_themes/wipeout_enterprise_dashboard.html:885, 915, 929, 947, 963, 989, 994]:

| Event | Wave Type | Frequency | Duration | Purpose |
|-------|-----------|-----------|----------|---------|
| `click` (standard button / cut box) | `sine` | 600 Hz | 0.05s | Crisp tactile selection |
| `tab` (navigation mode switch) | `square` | 700 Hz | 0.06s | Sharp digital mode change |
| `select` (row or item selection) | `sine` | 520 Hz | 0.05s | Subtle item highlight |
| `sidebar` (sidebar navigation) | `sine` | 620 Hz | 0.05s | Menu item switch |
| `filter` (filter button toggle) | `triangle` | 640 Hz | 0.04s | Soft filter trigger |
| `alert` / `modal` (notification) | `sine` | 900 Hz | 0.10s | Clear alert cue |
| `boost` / `overdrive` (action) | `sawtooth` | 1200 Hz | 0.18s | Futuristic mechanical burst |
| `cycle` / `randomize` | `sawtooth` | 800 Hz | 0.07s | Data refresh tick |

#### Browser Autoplay Policy & AudioContext Lifecycle
- **Policy:** Modern browsers (Chrome, Firefox, Safari) prevent audio playback before user interaction (click, keypress). Calling `new AudioContext()` or `osc.start()` before interaction throws or leaves the context in `'suspended'` state.
- **Lazy Initialization:** Initialize `audioCtx` only on the first user interaction, and call `audioCtx.resume()` if suspended.
- **Opt-in / Mute State:** The sound system should default to `false` (muted) or respect user preference persisted in `localStorage`. A sound toggle button with indicator icon enables instant muting.

---

### 3. React Component Architecture (`packages/web/src/components/wipeout/`)

The components must be modular, highly performant, accessible, and fully compatible with React 19.

#### A. Component Hierarchy & Barrel Export
```
packages/web/src/components/wipeout/
├── WipeoutCutBox.tsx        # Chamfered container/button with variants
├── HudBrackets.tsx          # Corner accent bracket wrapper
├── TechBorderCorners.tsx    # Monospace corner ticks container
├── DottedMeter.tsx          # Dot-matrix progress indicator
├── DashedProgressBar.tsx    # Segmented mechanical acceleration pad bar
├── telemetry-sound.ts       # Zero-dependency Web Audio synthesizer
└── index.ts                 # Clean barrel export
```

#### B. Component Specifications

##### 1. `WipeoutCutBox`
- **Props:**
  ```typescript
  export interface WipeoutCutBoxProps extends React.HTMLAttributes<HTMLDivElement> {
    as?: 'div' | 'button' | 'section' | 'article' | 'span';
    variant?: 'black' | 'red' | 'gray' | 'dark-blue' | 'ghost' | 'outline';
    cutCorner?: 'bottom-right' | 'top-right' | 'both';
    cutSize?: number; // default 10px
    active?: boolean;
    disabled?: boolean;
    soundType?: 'click' | 'tab' | 'select' | 'alert' | 'boost';
  }
  ```
- **Features:**
  - Dynamic inline or class-based `clipPath` calculation.
  - Optional sound trigger on `onClick`.
  - Accessible keyboard focus and ARIA roles.

##### 2. `HudBrackets`
- **Props:**
  ```typescript
  export interface HudBracketsProps extends React.HTMLAttributes<HTMLDivElement> {
    bracketColor?: string; // default 'currentColor' or '#0b0c10'
    bracketSize?: number;  // default 8px
    bracketWidth?: number; // default 2px
    active?: boolean;
  }
  ```
- **Features:**
  - Lightweight wrapper that sets CSS variables or Tailwind pseudo-classes (`before:`, `after:`).

##### 3. `TechBorderCorners`
- **Props:**
  ```typescript
  export interface TechBorderCornersProps extends React.HTMLAttributes<HTMLDivElement> {
    tickColor?: string;
    showTopLeft?: boolean;
    showBottomRight?: boolean;
  }
  ```
- **Features:**
  - Wraps children in a relative container with `'┌'` and `'┘'` technical markers.

##### 4. `DottedMeter`
- **Props:**
  ```typescript
  export interface DottedMeterProps extends React.HTMLAttributes<HTMLDivElement> {
    value: number; // 0 to 100
    max?: number;
    color?: string; // default '#ff001e'
    dotSize?: number; // default 5px
    height?: number | string; // default '12px'
    showValue?: boolean;
    label?: string;
  }
  ```
- **Features:**
  - Renders a container with an inner bar whose width equals `(value / max) * 100%`.
  - Inner bar has CSS `background-image: radial-gradient(...)`.

##### 5. `DashedProgressBar`
- **Props:**
  ```typescript
  export interface DashedProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
    value: number; // Current value
    segments?: number; // default 5 (matching sample dashboard)
    max?: number;
    colorScheme?: 'racing' | 'monochrome' | 'hazard';
    height?: number | string;
    turboPeak?: boolean; // Last segment glows red if filled
  }
  ```
- **Features:**
  - Renders discrete rounded-sm rectangular segments.
  - Automatically calculates which segments are filled, active, or peak (red).

##### 6. `telemetry-sound.ts`
- **API:**
  ```typescript
  export type TelemetrySoundType = 'click' | 'tab' | 'select' | 'filter' | 'alert' | 'boost' | 'cycle';

  export interface TelemetryAudioController {
    play: (type?: TelemetrySoundType) => void;
    setMuted: (muted: boolean) => void;
    isMuted: () => boolean;
    toggleMute: () => boolean;
  }
  ```

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Audio Clicks & FX | Don't load external `.mp3` or `.wav` files via `fetch()` or `<audio>` elements | Web Audio API `OscillatorNode` + `GainNode` | 0 KB bundle weight, 0 network latency, guaranteed offline availability, zero MIME-type or CORS issues. |
| Chamfer Cut Corners | Don't use heavy SVG background images or complex canvas overlays | CSS `clip-path: polygon(...)` | Native GPU rendering, automatic responsive scaling, crisp edges at any DPR/zoom level. |
| Dot Matrix Progress Pattern | Don't render dozens of individual DOM `<span className="dot" />` elements | CSS `radial-gradient` pattern with `background-size: 5px 5px` | 1 single DOM node vs 100+ DOM nodes; 0 layout thrashing during animation. |

---

## Common Pitfalls

### Pitfall 1: Browser Autoplay Policy Blocking Audio
- **What goes wrong:** Calling `new AudioContext()` immediately at script load logs an error in console: *"The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page."*
- **How to avoid:** Instantiate the `AudioContext` lazily on the first user interaction event (`pointerdown`, `click`, `keydown`), and call `audioCtx.resume()` if it is `'suspended'`.

### Pitfall 2: `clip-path` Clipping Border Outlines and Shadows
- **What goes wrong:** Standard CSS `border` and `box-shadow` are clipped off by `clip-path`, making cut corners look unfinished or omitting borders along the chamfer angle.
- **How to avoid:** Use an outer wrapper or inner pseudo-element with SVG polygon stroke or drop-shadow filters (`filter: drop-shadow(...)`), or apply background colors directly to the cut-box as seen in the Wipeout reference (`background-color: #0b0c10` with high-contrast text).

### Pitfall 3: Audio Memory Leak from Unclosed Oscillators
- **What goes wrong:** Creating multiple `OscillatorNode` instances without scheduling `stop()` and unhooking causes memory consumption in high-interaction sessions.
- **How to avoid:** Always set `osc.stop(audioCtx.currentTime + duration)` and let garbage collection reclaim the disconnected node graph.

---

## Code Examples

### 1. `telemetry-sound.ts` Implementation Pattern
```typescript
class TelemetrySoundSynthesizer {
  private ctx: AudioContext | null = null;
  private muted: boolean = true; // default silent

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(type: TelemetrySoundType = 'click'): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      let freq = 600;
      let oscType: OscillatorType = 'sine';
      let duration = 0.05;

      switch (type) {
        case 'tab':
          freq = 700;
          oscType = 'square';
          duration = 0.06;
          break;
        case 'select':
          freq = 520;
          oscType = 'sine';
          duration = 0.05;
          break;
        case 'filter':
          freq = 640;
          oscType = 'triangle';
          duration = 0.04;
          break;
        case 'alert':
          freq = 900;
          oscType = 'sine';
          duration = 0.10;
          break;
        case 'boost':
          freq = 1200;
          oscType = 'sawtooth';
          duration = 0.18;
          break;
        case 'cycle':
          freq = 800;
          oscType = 'sawtooth';
          duration = 0.07;
          break;
        default:
          freq = 600;
          oscType = 'sine';
          duration = 0.05;
          break;
      }

      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Graceful silence on blocked audio policy
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.play('select');
    }
    return this.muted;
  }
}

export const telemetryAudio = new TelemetrySoundSynthesizer();
```

### 2. `WipeoutCutBox.tsx` Implementation Pattern
```tsx
import React from 'react';
import { telemetryAudio, TelemetrySoundType } from './telemetry-sound';

export interface WipeoutCutBoxProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'button' | 'span' | 'section';
  variant?: 'black' | 'red' | 'gray' | 'dark-blue' | 'outline';
  cutCorner?: 'bottom-right' | 'top-right' | 'both';
  cutSize?: number;
  active?: boolean;
  soundType?: TelemetrySoundType;
  children?: React.ReactNode;
}

export const WipeoutCutBox: React.FC<WipeoutCutBoxProps> = ({
  as: Component = 'div',
  variant = 'black',
  cutCorner = 'bottom-right',
  cutSize = 10,
  active = false,
  soundType,
  className = '',
  style,
  onClick,
  children,
  ...props
}) => {
  let clipPath = `polygon(0 0, 100% 0, 100% calc(100% - ${cutSize}px), calc(100% - ${cutSize}px) 100%, 0 100%)`;
  if (cutCorner === 'top-right') {
    clipPath = `polygon(0 0, calc(100% - ${cutSize}px) 0, 100% ${cutSize}px, 100% 100%, 0 100%)`;
  } else if (cutCorner === 'both') {
    clipPath = `polygon(0 0, calc(100% - ${cutSize}px) 0, 100% ${cutSize}px, 100% calc(100% - ${cutSize}px), calc(100% - ${cutSize}px) 100%, 0 100%)`;
  }

  const variantClasses = {
    black: active
      ? 'bg-[#ff001e] text-white shadow-[0_4px_12px_rgba(255,0,30,0.35)]'
      : 'bg-[#0b0c10] text-white hover:bg-[#ff001e] hover:text-white',
    red: 'bg-[#ff001e] text-white shadow-[0_4px_12px_rgba(255,0,30,0.35)]',
    gray: active
      ? 'bg-[#ff001e] text-white'
      : 'bg-[#eceff2] text-black hover:bg-[#dbe0e6]',
    'dark-blue': active
      ? 'bg-[#ff001e] text-white'
      : 'bg-[#002244] text-white hover:bg-[#ff001e]',
    outline: 'border border-[#0b0c10] bg-transparent text-[#0b0c10] hover:bg-[#ff001e] hover:text-white',
  }[variant];

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (soundType) {
      telemetryAudio.play(soundType);
    }
    onClick?.(e);
  };

  return (
    <Component
      style={{ clipPath, ...style }}
      className={`transition-all duration-150 ease-out select-none ${variantClasses} ${className}`}
      onClick={handleClick}
      {...props}
    >
      {children}
    </Component>
  );
};
```

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js built-in test runner (`node:test` + `node:assert/strict`) |
| Config file | `packages/web/package.json` (`npm test -w @gsd-viz/web`) |
| Quick run command | `npm test -w @gsd-viz/web` |
| Full suite command | `npm test -w @gsd-viz/web` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| WIP-01 | Wipeout CSS custom properties and color variables match specification (`#ff001e`, `#0b0c10`, etc.) | Unit | `node --import tsx --test packages/web/test/wipeout-primitives.test.ts` | ❌ Wave 0 Gap |
| WIP-02 | Primitives render valid clip-paths, corner bracket coordinates, dot matrix formulas, and dashed segments | Unit | `node --import tsx --test packages/web/test/wipeout-primitives.test.ts` | ❌ Wave 0 Gap |
| WIP-03 | Telemetry sound synthesizer produces correct oscillator configurations and handles muted state | Unit | `node --import tsx --test packages/web/test/wipeout-primitives.test.ts` | ❌ Wave 0 Gap |

### Sampling Rate
- **Per task commit:** `npm test -w @gsd-viz/web`
- **Phase gate:** Full suite green (all 92+ tests passing) before milestone progression.

### Wave 0 Gaps
- [ ] `packages/web/test/wipeout-primitives.test.ts` — covers WIP-01, WIP-02, WIP-03 verification.

---

## Security Domain (ASVS & STRIDE)

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | yes | Clamp meter progress percentages strictly between 0 and 100. Disallow invalid numeric bounds that could distort CSS dimensions. |
| V14 Configuration | yes | Enforce audio mute by default to prevent unwanted auditory disturbance or autoplay policy violations. |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| CSS injection via custom styles | Tampering | Sanitize and constrain inline styles in primitives; clamp numeric properties (`cutSize`, `segments`, `value`). |
| Unhandled AudioContext exception | Denial of Service | Wrap `AudioContext` invocation in `try...catch` blocks to protect against environments where Web Audio is disabled or restricted. |

---

## Sources

### Primary (HIGH confidence)
- `sample_themes/wipeout_enterprise_dashboard.html` [VERIFIED: lines 15-140, 400-600, 770-830]
- `packages/web/src/index.css` [VERIFIED: lines 97-118]
- W3C Web Audio API Specification (`OscillatorNode`, `GainNode`, `AudioContext` lifecycle) [VERIFIED: developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API]

### Secondary (MEDIUM confidence)
- React 19 Component Typing standards for polymorphic components (`React.HTMLAttributes<HTMLElement>`).

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Pure TypeScript, React 19, Tailwind v4, Web Audio API
- Architecture: HIGH - Fully derived from reference dashboard and existing component tree
- Pitfalls: HIGH - Addressed Web Audio autoplay constraints and clip-path border caveats

**Research date:** 2026-11-11
**Valid until:** 2026-12-31

---

## Open Questions (RESOLVED)

1. **How should Web Audio be toggled across views?**
   - *Resolution:* Encapsulate in `telemetry-sound.ts` with a singleton controller and wire into the project store or component props. Default is muted (silent) to respect user accessibility and browser policies, with instant unmuting via UI controls.
2. **How to support flexible HTML element tags (`as="button" | "div"`) on `WipeoutCutBox`?**
   - *Resolution:* Implement polymorphic element rendering (`as?: 'div' | 'button' | 'span' | 'section'`) so cut boxes can be semantic buttons or structural container cards.
