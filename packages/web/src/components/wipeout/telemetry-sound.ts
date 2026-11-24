/**
 * Analog Synthwave Telemetry Sound Synthesizer (SNT-01 through SNT-04, REQ-AUD-01, REQ-AUD-02)
 *
 * Procedural Web Audio API analog synthwave synthesizer delivering:
 * - 4-Voice Polyphony Concurrency Limiting with 5ms exponential oldest-voice stealing (REQ-AUD-01, D-01).
 * - 60ms sliding-window hover event debouncing (REQ-AUD-01, D-02).
 * - Native `osc.onended` lifecycle teardown for zero-memory-leak node disposal without setTimeout.
 * - Dual-oscillator detuning (warm sawtooth + sine/triangle body with +/- 7 cent detune).
 * - Resonant low-pass filter decay envelopes.
 * - Dedicated contextual cues:
 *   - 'click': Quick resonant analog pluck (< 150ms).
 *   - 'nav': Two-tone resonant chime (< 200ms).
 *   - 'phase': Ascending synth triad arpeggio (~350ms).
 *   - 'victory': Synthwave chord swell with filter opening and smooth decay (~600ms).
 *   - 'alert': Dual-tone retro warning sweep (~300ms).
 *   - 'hover': Ultra-subtle gentle tick (~25ms, debounced 60ms).
 *   - 'switch_press': Snappy 800Hz base + 1200Hz metallic ping relay strike (25ms) (REQ-AUD-02, D-03).
 *   - 'switch_release': Damp 300Hz latch clack with 600Hz lowpass filter (35ms) (REQ-AUD-02, D-03).
 */

export type TelemetrySoundType =
  | 'click'
  | 'hover'
  | 'nav'
  | 'phase'
  | 'victory'
  | 'alert'
  | 'pass'
  | 'error'
  | 'switch_press'
  | 'switch_release';

let audioCtx: AudioContext | null = null;
const STORAGE_KEY_ENABLED = 'gsd_viz_sound_enabled';
const STORAGE_KEY_VOLUME = 'gsd_viz_sound_volume';

const MAX_POLYPHONY = 4;
const HOVER_DEBOUNCE_MS = 60;

interface ActiveVoice {
  id: number;
  gainNode: GainNode;
  nodes: (AudioNode | { disconnect: () => void })[];
  stopVoice: (fadeDuration?: number) => void;
}

let voiceCounter = 0;
const activeVoices: ActiveVoice[] = [];
let lastHoverTimestamp = 0;

// Lazy initialize state from localStorage if available in browser
let soundEnabled = (() => {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem(STORAGE_KEY_ENABLED) === 'true';
  }
  return false;
})();

let soundVolume = (() => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const saved = window.localStorage.getItem(STORAGE_KEY_VOLUME);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed;
      }
    }
  }
  return 0.7; // Default 70% master gain
})();

export function resetAudioContextForTesting(): void {
  audioCtx = null;
  activeVoices.length = 0;
  lastHoverTimestamp = 0;
}

export function getActiveVoiceCount(): number {
  return activeVoices.length;
}

export function resetTelemetryAudioEngine(): void {
  resetAudioContextForTesting();
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_ENABLED, String(enabled));
    }
  } catch {}
}

export function toggleSound(): boolean {
  const next = !soundEnabled;
  setSoundEnabled(next);
  return next;
}

export function getSoundVolume(): number {
  return soundVolume;
}

export function setSoundVolume(vol: number): void {
  const clamped = Math.max(0, Math.min(1, vol));
  soundVolume = clamped;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_VOLUME, String(clamped));
    }
  } catch {}
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }

  // Resume suspended audio context on user gesture
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

/**
 * Enforces the 4-voice concurrency limit by stealing the oldest active voice with a 5ms exponential ramp (REQ-AUD-01, D-01).
 */
function allocateVoiceSlot(_ctx: AudioContext): void {
  while (activeVoices.length >= MAX_POLYPHONY) {
    const oldest = activeVoices.shift();
    if (oldest) {
      try {
        oldest.stopVoice(0.005);
      } catch {}
    }
  }
}

/**
 * Registers an active voice in the polyphony tracker and hooks native osc.onended for garbage collection.
 */
function registerVoice(
  ctx: AudioContext,
  voiceGain: GainNode,
  oscillators: OscillatorNode[],
  nodes: (AudioNode | { disconnect: () => void })[]
): void {
  allocateVoiceSlot(ctx);

  const voiceId = ++voiceCounter;
  const voice: ActiveVoice = {
    id: voiceId,
    gainNode: voiceGain,
    nodes,
    stopVoice: (fadeDuration = 0.005) => {
      try {
        const now = ctx.currentTime;
        voiceGain.gain.cancelScheduledValues?.(now);
        voiceGain.gain.setValueAtTime?.(voiceGain.gain.value || 0.1, now);
        voiceGain.gain.exponentialRampToValueAtTime?.(0.0001, now + fadeDuration);
        for (const osc of oscillators) {
          try {
            osc.stop(now + fadeDuration);
          } catch {}
        }
      } catch {}
    },
  };

  activeVoices.push(voice);

  // Hook primary oscillator's native onended for clean, leak-free teardown
  let ended = false;
  const handleEnded = () => {
    if (ended) return;
    ended = true;
    const idx = activeVoices.findIndex((v) => v.id === voiceId);
    if (idx !== -1) {
      activeVoices.splice(idx, 1);
    }
    for (const node of nodes) {
      try {
        (node as AudioNode).disconnect();
      } catch {}
    }
  };

  if (oscillators.length > 0) {
    const primary = oscillators[0];
    primary.onended = handleEnded;
  }
}

/**
 * Main procedural audio playback trigger.
 */
export function playTelemetrySound(type: TelemetrySoundType): void {
  if (!soundEnabled) return;

  // 60ms sliding window debounce on hover triggers (REQ-AUD-01, D-02)
  if (type === 'hover') {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastHoverTimestamp < HOVER_DEBOUNCE_MS) {
      return;
    }
    lastHoverTimestamp = now;
  }

  // Document visibility check: skip synthesis when tab is hidden
  if (typeof document !== 'undefined' && document.hidden) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(soundVolume, now);
    masterGain.connect(ctx.destination);

    switch (type) {
      case 'hover': {
        // Subtle tick (25ms)
        playSynthVoice(ctx, masterGain, now, 1200, 0.025, 'sine', 2000, 800, 0.15);
        break;
      }
      case 'click': {
        // Quick resonant analog pluck (< 150ms)
        playSynthVoice(ctx, masterGain, now, 440, 0.12, 'sawtooth', 2500, 200, 0.8);
        break;
      }
      case 'switch_press': {
        // Dual-tone mechanical relay strike: 800Hz base + 1200Hz metallic ping (25ms) (REQ-AUD-02, D-03)
        playMechanicalStrike(ctx, masterGain, now);
        break;
      }
      case 'switch_release': {
        // Damp 300Hz latch clack with 600Hz lowpass filter (35ms) (REQ-AUD-02, D-03)
        playMechanicalLatch(ctx, masterGain, now);
        break;
      }
      case 'nav': {
        // Two-tone resonant chime (< 200ms)
        playSynthVoice(ctx, masterGain, now, 523.25, 0.09, 'sawtooth', 3200, 400, 0.7);
        playSynthVoice(ctx, masterGain, now + 0.05, 659.25, 0.11, 'triangle', 2800, 300, 0.8);
        break;
      }
      case 'phase': {
        // Ascending triad arpeggio (~350ms)
        playSynthVoice(ctx, masterGain, now, 440, 0.1, 'sawtooth', 2400, 300, 0.7);
        playSynthVoice(ctx, masterGain, now + 0.08, 554.37, 0.1, 'sawtooth', 2800, 300, 0.75);
        playSynthVoice(ctx, masterGain, now + 0.16, 659.25, 0.14, 'triangle', 3200, 400, 0.85);
        break;
      }
      case 'victory':
      case 'pass': {
        // Lush chord swell with resonant filter sweep (~600ms)
        playSynthVoice(ctx, masterGain, now, 293.66, 0.55, 'sawtooth', 3000, 400, 0.8);
        playSynthVoice(ctx, masterGain, now + 0.02, 369.99, 0.55, 'sawtooth', 3200, 400, 0.8);
        playSynthVoice(ctx, masterGain, now + 0.04, 440.0, 0.58, 'triangle', 3500, 500, 0.9);
        playSynthVoice(ctx, masterGain, now + 0.06, 587.33, 0.6, 'sine', 4000, 600, 1.0);
        break;
      }
      case 'alert':
      case 'error': {
        // Retro dual-tone warning sweep (300ms)
        playSynthVoice(ctx, masterGain, now, 880, 0.25, 'sawtooth', 2800, 200, 1.1);
        playSynthVoice(ctx, masterGain, now + 0.12, 440, 0.25, 'sawtooth', 2000, 150, 1.1);
        break;
      }
    }
  } catch {}
}

/**
 * Mechanical switch press: Snappy 800Hz base paired with 1200Hz metallic ping (25ms).
 */
function playMechanicalStrike(ctx: AudioContext, destination: AudioNode, startTime: number): void {
  try {
    const duration = 0.025;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(800, startTime);
    osc2.frequency.setValueAtTime(1200, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(5.0, startTime);
    filter.frequency.setValueAtTime(3000, startTime);
    filter.frequency.exponentialRampToValueAtTime(800, startTime + duration);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(0.4, startTime + 0.002);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(destination);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);

    registerVoice(ctx, voiceGain, [osc1, osc2], [osc1, osc2, filter, voiceGain]);
  } catch {}
}

/**
 * Mechanical switch release: Damp 300Hz latch clack with 600Hz lowpass filter (35ms).
 */
function playMechanicalLatch(ctx: AudioContext, destination: AudioNode, startTime: number): void {
  try {
    const duration = 0.035;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.0, startTime);
    filter.frequency.setValueAtTime(600, startTime);
    filter.frequency.exponentialRampToValueAtTime(200, startTime + duration);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(0.3, startTime + 0.002);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(destination);

    osc.start(startTime);
    osc.stop(startTime + duration);

    registerVoice(ctx, voiceGain, [osc], [osc, filter, voiceGain]);
  } catch {}
}

/**
 * Synthesizes an analog voice with dual-oscillator detuning and a resonant low-pass filter.
 */
function playSynthVoice(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  baseFreq: number,
  duration: number,
  wave: OscillatorType = 'sawtooth',
  filterStartFreq = 2000,
  filterEndFreq = 300,
  relativeGain = 1.0
): void {
  try {
    // 1. Dual Oscillators (Primary + 7 cents detuned secondary)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = wave;
    osc2.type = wave === 'sawtooth' ? 'triangle' : 'sawtooth';
    osc1.frequency.setValueAtTime(baseFreq, startTime);
    osc2.frequency.setValueAtTime(baseFreq, startTime);
    osc2.detune.setValueAtTime(7, startTime);

    // 2. Resonant Low-pass Filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(4.0, startTime);
    filter.frequency.setValueAtTime(filterStartFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(filterEndFreq, startTime + duration);

    // 3. Amplitude Envelope
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(0.3 * relativeGain, startTime + 0.01);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    // 4. Connect graph
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(destination);

    // 5. Start and stop
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);

    // 6. Register voice for polyphony limit and leak-free onended teardown
    registerVoice(ctx, voiceGain, [osc1, osc2], [osc1, osc2, filter, voiceGain]);
  } catch {}
}

export const telemetrySound = {
  play: playTelemetrySound,
  isEnabled: isSoundEnabled,
  setEnabled: setSoundEnabled,
  toggle: toggleSound,
  getVolume: getSoundVolume,
  setVolume: setSoundVolume,
  getActiveVoiceCount,
  reset: resetTelemetryAudioEngine,
};
