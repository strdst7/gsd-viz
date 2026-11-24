# Phase 32 Context — Bespoke Themed UI Controls & Tactile Elements

## Phase Overview
- **Phase**: 32
- **Name**: Bespoke Themed UI Controls & Tactile Elements
- **Milestone**: v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine
- **Target Components**:
  1. `VuMeter` / `AnalogMeter` (REQ-CTRL-01)
  2. `AuditStampBadge` (REQ-CTRL-02)
  3. `ChevronTicker` / `StatusTrack` (REQ-CTRL-03)
  4. `SpeakerGrille` & `RockerSwitch` (REQ-CTRL-04)

---

## Component Specifications

### 1. `VuMeter` (REQ-CTRL-01)
- **Origin**: `sample_themes/analog_audio_mastering_tape_deck_simulator.html`
- **Location**: `packages/web/src/components/tactile/VuMeter.tsx`
- **Features**:
  - Curved dial arc with calibrated dB scale (-20, -10, -7, -5, -3, -1, 0, +1, +2, +3 dB).
  - High-precision SVG pointer needle swinging from -45° to +45°.
  - Peak overload LED indicator lamp (green under 0dB, yellow at 0dB, red when clipping > +1dB).
  - `value`: normalized 0..100 or dB scale input.
  - `animated`: boolean flag enabling simulated momentum bounce.
  - Backlight illumination styling (warm amber in `analog_audio`, green in `terminal`).

### 2. `AuditStampBadge` (REQ-CTRL-02)
- **Origin**: `sample_themes/brutalist_financial_audit_ledger.html`
- **Location**: `packages/web/src/components/tactile/AuditStampBadge.tsx`
- **Features**:
  - Double hairline border box with slightly weathered/rough stroke.
  - Monospaced all-caps typography (`JetBrains Mono` or `Chivo Mono`).
  - Subtle stamp rotation (-3° default, customizable).
  - Presets:
    - `PASSED`: green ink border and text (`#15803d`)
    - `AUDITED`: ink blue border and text (`#0284c7`)
    - `CONFIDENTIAL`: crimson wax red border and text (`#b91c1c`)
    - `DRAFT`: muted charcoal border and text (`#475569`)
  - Custom label and date stamp sub-caption (`[DATE: 2026-11-25]`).

### 3. `ChevronTicker` (REQ-CTRL-03)
- **Origin**: `sample_themes/imperial_bridge_tactical_console.html`
- **Location**: `packages/web/src/components/tactile/ChevronTicker.tsx`
- **Features**:
  - Repeating directional glyph tracks (`▲▼▲▼▲▼`, `››››››`, `░▒▓█▓▒░`).
  - Animated left/right marquee scroll or pulse mode.
  - Color styling adapted to active theme (`--accent-primary` or `--accent-secondary`).
  - Use cases: tactical consoles, milestone phase dividers, streaming data monitors.

### 4. `SpeakerGrille` & `RockerSwitch` (REQ-CTRL-04)
- **Origin**: `sample_themes/neo-brutalist-dieter-rams.html`
- **Location**:
  - `packages/web/src/components/tactile/SpeakerGrille.tsx`
  - `packages/web/src/components/tactile/RockerSwitch.tsx`
- **Features**:
  - `SpeakerGrille`: Perforated matrix grille with precision circular apertures (Braun radio aesthetic), customizable grid size and dot pitch.
  - `RockerSwitch`: Physical mechanical rocker toggle switch with debossed bezel, dual-angle depression shadow, and active status indicator dot (Signal Orange `#eb8008` in Rams theme).
  - Audio Telemetry: Integrates with `playTelemetrySound` on click (`'toggle'` or `'click'`).
