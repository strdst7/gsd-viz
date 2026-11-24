# Requirements: Milestone v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine

## 1. Unified Master Shell Architecture (SHL)

- **SHL-01**: **Unified Shell Container** — Consolidate the dual-shell branches in `App.tsx` into a single, cohesive layout shell that adapts structurally and stylistically per active theme.
- **SHL-02**: **Global Navigation & View Parity** — Ensure all primary navigation views (`fleet` (Fleet Overview), `graph` (2D DAG), `3d` (3D Universe), `macro` (Macro DAG), `kanban`, `gantt`, `workload`, `tree`, `list`) are accessible across all themes without regressions.
- **SHL-03**: **Universal Plan/Vessel HUD Inspector** — Make the dedicated plan/task telemetry inspector drawer accessible across all themes, toggleable via `[Tab]` or header action, styled appropriately in each theme.
- **SHL-04**: **Global Telemetry Status Strip** — Universal bottom telemetry strip providing real-time SSE connection health, packet counters, active theme badge, audio status toggle, and keyboard shortcut legends.
- **SHL-05**: **Universal Workspace Scanner Trigger** — Accessible trigger for the Multi-Project Root Scanner modal available across header/navbar in every theme.

## 2. Advanced Geometric Themes (THM)

- **THM-01**: **Architectural Blueprint CAD Theme Tokens** — Register `blueprint_cad` with technical drafting cyan/navy palette (`#081220`, `#0d223a`, `#64ffda`, `#38bdf8`), CSS grid background pattern, precision crosshair markers, and CAD dimension brackets.
- **THM-02**: **Architectural Blueprint CAD Layout & Typography** — Apply CAD drafting styling to HUD boxes, technical borders, monospace coordinates, and uppercase drafting typography.
- **THM-03**: **Neon Tokyo Theme Tokens** — Register `neon_tokyo` with Shinjuku midnight palette (`#080811`, `#14142b`, `#ff007f`, `#00f5ff`, `#ffe600`), neon glow drop-shadows, and high-contrast dark surfaces.
- **THM-04**: **Neon Tokyo Geometric Layout & Accents** — Apply angular cyber chamfers, subtle katakana/kanji telemetry badges, and neon illuminated borders complying with `THEME_GUIDELINE.md`.
- **THM-05**: **Theme Selector Updates** — Expand `ThemeSelector` to feature `blueprint_cad` and `neon_tokyo` with authentic preview swatches and descriptions.

## 3. Synthwave Telemetry & Web Audio Synthesizer (SNT)

- **SNT-01**: **Synthwave Audio Engine** — Implement an analog-style Web Audio synthesis engine (dual-oscillator detune, low-pass filter envelope, warm saturation/chorus feel) replacing basic clicks.
- **SNT-02**: **Contextual Audio Events** — Provide distinctive synthwave acoustic cues for:
  - Navigation tab switches (warm analog pluck / resonant beep)
  - Phase selection and milestone switching (ascending synth arpeggio)
  - Critical/Warning alerts (retro sweep / dual-tone siren)
  - Task/Phase completion (retro chord swell / victory chime)
- **SNT-03**: **Volume & Audio Control Persistence** — Retain mute state and add volume slider/gain control persisted in `localStorage`.
- **SNT-04**: **Audio Toggle in Global Header/Footer** — Expose a clear, interactive sound indicator with mute/unmute hotkey (`[M]`) across all themes.

## 4. Verification & Non-Regression (VER)

- **VER-01**: **Unit & Component Tests** — Full test coverage for unified shell components, theme switching, and audio synthesizer state.
- **VER-02**: **Theme Contrast & WCAG Compliance** — Validate contrast ratios for `blueprint_cad` and `neon_tokyo` in both Read and Operate modes per `THEME_GUIDELINE.md`.
- **VER-03**: **Zero Planning Mutation** — Guarantee that audio telemetry, UI state, and theme switching perform zero writes to `.planning/` directories.
