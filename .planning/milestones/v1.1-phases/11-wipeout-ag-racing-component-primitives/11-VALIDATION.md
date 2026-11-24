# Phase 11 — Validation Strategy: Wipeout AG-Racing Component Primitives

## Overview
Phase 11 delivers the core geometric and interactive component primitives for the Wipeout AG-Racing theme (`<WipeoutCutBox />`, `<HudBrackets />`, `<TechBorderCorners />`, `<DottedMeter />`, `<DashedProgressBar />`, and the zero-dependency Web Audio API synthesizer `telemetry-sound.ts`). This document maps all phase requirements to automated tests.

---

## Requirements to Verification Matrix

| Requirement | Description | Test Type | Automated Verification Command |
|-------------|-------------|-----------|--------------------------------|
| **WIP-01** | Wipeout typography & color tokens established (Rajdhani, Barlow Condensed, Share Tech Mono, `--wo-red`, `--wo-black`, `--wo-light-gray`) | DOM / CSS Unit | `node --import tsx --test packages/web/test/wipeout-primitives.test.ts` |
| **WIP-02** | Structural component utilities built (`.wo-cut-box`, `.hud-brackets`, `.tech-border-corners`, `.tech-grid-bg`, dot-matrix & dashed meters) | Component / Unit | `node --import tsx --test packages/web/test/wipeout-primitives.test.ts` |
| **WIP-03** | Interactive feedback, active red row glow, and Web Audio API telemetry sound synthesizer | Unit / Web Audio mock | `node --import tsx --test packages/web/test/wipeout-primitives.test.ts` |

---

## Validation Architecture
- Test suite: `packages/web/test/wipeout-primitives.test.ts`
- Automated pass across workspace: `npm --prefix packages/web test`
- Verification assertions:
  1. `<WipeoutCutBox />` renders polygon clip-path styling and handles active/variant states.
  2. `<HudBrackets />` and `<TechBorderCorners />` apply pseudo-element and unicode bracket decorators.
  3. `<DottedMeter />` renders dot-matrix gradient and calculates correct fill percentage.
  4. `<DashedProgressBar />` renders segmented mechanical progress blocks with active glow.
  5. `telemetry-sound.ts` instantiates Web Audio synthesizer, handles muted/enabled state, and triggers oscillators safely without throwing.
