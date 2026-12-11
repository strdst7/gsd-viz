# Phase 19: Synthwave Telemetry & Web Audio Synthesizer - Context & Decisions

## 1. Overview & Decisions

Phase 19 enhances the Web Audio telemetry engine with an **Analog Synthwave Synthesizer**:
- **Timbre & Architecture**:
  - Dual-oscillator structure (warm detuned sawtooth + sine/triangle body).
  - Low-pass biquad filter with exponential decay envelope (2000Hz down to 200Hz).
  - Subtle analog chorusing / stereo detune (+/- 7 cents).
- **Sound Events**:
  - `click` / UI selection: Quick resonant pluck (< 150ms) replacing raw square beep.
  - `nav` / View tab switch: Ascending two-tone analog chirp (< 200ms).
  - `phase` / Phase select: Warm triad synth arpeggio (C-E-G or D-F#-A, ~350ms).
  - `victory` / Phase complete: Lush synthwave chord swell with resonant filter sweep (~600ms).
  - `alert` / Anomaly trigger: Downward retro filter sweep with gentle harmonic buzz.
- **Controls & Persistence**:
  - Global mute state and volume control persisted in `localStorage`.
  - Hotkey `[M]` toggles audio with instant UI feedback in the bottom telemetry bar and header.

## 2. Requirements Mapped
- `SNT-01`: Dual-oscillator analog synthwave Web Audio architecture.
- `SNT-02`: Distinct contextual synthwave cues (click, nav, phase, victory, alert).
- `SNT-03`: Persistent mute state and master gain control.
- `SNT-04`: Interactive volume indicator and hotkey `[M]` across all themes.
- `VER-01`, `VER-03`: Automated unit test coverage & zero `.planning` mutation.
