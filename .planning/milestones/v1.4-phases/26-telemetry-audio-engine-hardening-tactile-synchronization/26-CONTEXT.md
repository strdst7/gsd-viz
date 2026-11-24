# Phase 26 Context: Telemetry Audio Engine Hardening & Tactile Synchronization

**Phase:** 26
**Goal:** Harden the Web Audio telemetry engine against rapid event spamming and memory leaks while synchronizing dual-tone mechanical actuation with the new toggle controls.
**Date:** 2026-11-24

---

## 1. Locked Decisions

### Concurrency Cap & Voice Stealing
- Enforce a 4-voice polyphony cap in `telemetry-sound.ts`.
- When more than 4 concurrent audio events fire, steal the oldest active voice by ramping its gain to 0 over 5ms (`exponentialRampToValueAtTime(0.0001, now + 0.005)`) and disconnecting its nodes.
- Attach native `osc.onended` cleanup callbacks to disconnect all nodes immediately when playback ends, eliminating garbage collection memory leaks.

### Hover Event Debouncing
- Apply a 60ms sliding window debounce on hover (`hover`) sound triggers.
- Prevents audio thread congestion and acoustic popping when the user scrubs rapidly across dense tab bars, graph nodes, or list items.

### Dual-Tone Mechanical Switch Acoustic Profile
- Introduce two dedicated sound profiles for physical switches in `telemetry-sound.ts`:
  1. `switch_press`: Snappy, bright dual-frequency mechanical relay strike (800Hz base oscillator paired with a 1200Hz high-frequency metallic ping, 25ms total duration with fast decay). Triggered on `onPointerDown`.
  2. `switch_release`: Heavy, damp latch clack (300Hz filtered square/triangle wave with lowpass cutoff at 600Hz, 35ms total duration). Triggered on `onPointerUp`.
- Synchronized directly in `MechanicalToggle.tsx`.

---

## 2. Deferred Ideas
- Dynamic equalizer (EQ) filtering based on active theme (deferred to future milestone).

## 3. Scope Boundaries
- Phase 26 focuses exclusively on hardening `telemetry-sound.ts`, implementing voice stealing, hover debouncing, mechanical sound profiles, and wiring `MechanicalToggle.tsx`.
- General view and layout adoption is owned by Phase 27.
