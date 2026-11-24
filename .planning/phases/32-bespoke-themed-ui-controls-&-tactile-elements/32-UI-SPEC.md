# Phase 32 UI Design Contract — Bespoke Themed UI Controls & Tactile Elements

## 1. Specification Overview
- **Phase**: 32
- **Title**: Bespoke Themed UI Controls & Tactile Elements
- **Scope**: Implement specialized, tactile, and sensory interactive components (`VuMeter`, `AuditStampBadge`, `ChevronTicker`, `SpeakerGrille`, `RockerSwitch`) matching the authentic origins from `sample_themes/`.
- **Target Files**:
  - `packages/web/src/components/tactile/VuMeter.tsx`
  - `packages/web/src/components/tactile/AuditStampBadge.tsx`
  - `packages/web/src/components/tactile/ChevronTicker.tsx`
  - `packages/web/src/components/tactile/SpeakerGrille.tsx`
  - `packages/web/src/components/tactile/RockerSwitch.tsx`
  - `packages/web/src/components/tactile/index.ts`
  - `packages/web/test/bespoke-tactile-controls.test.ts`

---

## 2. Component Design Contracts

### 2.1 `VuMeter`
```typescript
export interface VuMeterProps {
  value: number;            // Normalized 0 to 100 or dB (-20 to +3)
  label?: string;           // E.g. "CH-1 MASTER" or "CPU TELEMETRY"
  scale?: 'percentage' | 'db';
  animated?: boolean;       // Enable simulated needle inertia / jitter
  width?: number | string;  // Defaults to 220px
  height?: number | string; // Defaults to 120px
  className?: string;
}
```
- **Visual Presentation**:
  - Dark or amber backlit gauge face with ivory/cream markings.
  - Needle pivot base with metallic cap.
  - Peak LED indicator: turns amber at 80% (0 dB), crimson red at 95%+ (+2 dB).
  - Subtle needle drop shadow.

### 2.2 `AuditStampBadge`
```typescript
export type AuditStampVariant = 'PASSED' | 'AUDITED' | 'CONFIDENTIAL' | 'DRAFT' | 'CUSTOM';

export interface AuditStampBadgeProps {
  variant?: AuditStampVariant;
  text?: string;            // Custom text override
  subtext?: string;         // E.g. "REV-2026.04" or date
  rotateDeg?: number;       // Default -3deg
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
```
- **Visual Presentation**:
  - Double border line (`border-2 border-double`).
  - Text uppercase with wide letter spacing (`tracking-widest`).
  - Distressed semi-transparent ink overlay.

### 2.3 `ChevronTicker`
```typescript
export interface ChevronTickerProps {
  glyph?: 'chevron' | 'arrow' | 'blocks' | 'dots';
  speed?: 'slow' | 'normal' | 'fast';
  direction?: 'left' | 'right';
  count?: number;           // Number of glyph units
  activeCount?: number;     // Highlighted active progress
  className?: string;
}
```
- **Visual Presentation**:
  - Renders repeating tactical console glyph tracks (`▲▼▲▼▲▼` or `››››››`).
  - Active segments pulse or glow with `--accent-primary`.

### 2.4 `SpeakerGrille` & `RockerSwitch`
```typescript
export interface SpeakerGrilleProps {
  rows?: number;            // Default 6
  cols?: number;            // Default 16
  dotSize?: number;         // Default 4px
  gap?: number;             // Default 6px
  className?: string;
}

export interface RockerSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}
```
- **Visual Presentation**:
  - `SpeakerGrille`: Precision circular holes debossed into appliance surface with inner shadow.
  - `RockerSwitch`: Two-position mechanical rocker switch. Left/top side depressed when OFF, right/bottom side depressed with active signal dot (e.g. `#eb8008`) when ON.
  - Audio: Triggers `playTelemetrySound('toggle')` on user click.

---

## 3. Accessibility & Keyboard Navigation
- `RockerSwitch`: Implements `role="switch"` with `aria-checked`, keyboard operable via `Space` and `Enter`.
- `VuMeter`: Implements `role="meter"` with `aria-valuenow`, `aria-valuemin={0}`, `aria-valuemax={100}`.
- `AuditStampBadge`: Accessible text rendered clearly for screen readers.

---

## 4. Verification Checklist
- [ ] All 5 components export cleanly from `packages/web/src/components/tactile/index.ts`.
- [ ] `VuMeter` calculates needle angles safely for values 0..100.
- [ ] `AuditStampBadge` supports all 4 presets with custom text overrides.
- [ ] `ChevronTicker` renders specified glyphs and counts accurately.
- [ ] `RockerSwitch` toggles state, responds to keyboard inputs, and triggers audio.
- [ ] Unit tests pass with 100% coverage across all 5 components.
