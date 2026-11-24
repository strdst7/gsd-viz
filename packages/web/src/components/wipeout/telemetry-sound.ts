/**
 * Analog Synthwave Telemetry Sound Synthesizer (SNT-01 through SNT-04)
 *
 * Procedural Web Audio API analog synthwave synthesizer delivering:
 * - Dual-oscillator detuning (warm sawtooth + sine/triangle body with +/- 7 cent detune).
 * - Biquad resonant low-pass filter decay envelopes.
 * - Distinct contextual cues:
 *   - 'click': Quick resonant analog pluck (< 150ms).
 *   - 'nav': Two-tone resonant chime (< 200ms).
 *   - 'phase': Ascending synth triad arpeggio (~350ms).
 *   - 'victory': Synthwave chord swell with filter opening and smooth decay (~600ms).
 *   - 'alert': Dual-tone retro warning sweep (~300ms).
 *   - 'hover': Ultra-subtle gentle tick (~25ms).
 * - Persistent mute state and master volume control in localStorage.
 *
 * Mitigations:
 * - STRIDE T-11-03 (DoS): Maximum short decay times (under 600ms) and short oscillators preventing node leaks.
 * - STRIDE T-11-04 (Autoplay / EoP): Default disabled/muted; lazy context creation on user interaction; graceful error catching.
 */

export type TelemetrySoundType = 'click' | 'hover' | 'nav' | 'phase' | 'victory' | 'alert' | 'pass' | 'error';

let audioCtx: AudioContext | null = null;
const STORAGE_KEY_ENABLED = 'gsd_viz_sound_enabled';
const STORAGE_KEY_VOLUME = 'gsd_viz_sound_volume';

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
}

/**
 * Returns whether telemetry sound effects are currently active.
 */
export function isSoundEnabled(): boolean {
  return soundEnabled;
}

/**
 * Enable or disable telemetry procedural audio cues.
 */
export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY_ENABLED, String(enabled));
  }
}

/**
 * Toggle the audio state between enabled and disabled.
 * Returns the updated boolean state.
 */
export function toggleSound(): boolean {
  setSoundEnabled(!soundEnabled);
  if (soundEnabled) {
    playTelemetrySound('nav');
  }
  return soundEnabled;
}

/**
 * Gets the current master audio gain volume (0.0 to 1.0).
 */
export function getSoundVolume(): number {
  return soundVolume;
}

/**
 * Sets the master audio gain volume (clamped between 0.0 and 1.0) and persists.
 */
export function setSoundVolume(volume: number): void {
  soundVolume = Math.max(0, Math.min(1, volume));
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY_VOLUME, String(soundVolume));
  }
}

/**
 * Safely resolves or instantiates the singleton AudioContext.
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxClass) {
      return null;
    }

    // Re-instantiate if null or if window.AudioContext changed (mocking in tests)
    if (!audioCtx || audioCtx.constructor !== AudioCtxClass) {
      audioCtx = new AudioCtxClass();
    }

    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays an analog synthwave telemetry sound event.
 */
export function playTelemetrySound(type: TelemetrySoundType = 'click'): void {
  if (!soundEnabled) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(soundVolume * 0.15, now);
    masterGain.connect(ctx.destination);

    switch (type) {
      case 'click': {
        // Percussive analog synth pluck (440Hz -> 220Hz decay, 120ms)
        playSynthVoice(ctx, masterGain, now, 440, 0.12, 'sawtooth', 1200, 300);
        break;
      }
      case 'hover': {
        // Soft subtle high tick (880Hz, 30ms)
        playSynthVoice(ctx, masterGain, now, 880, 0.03, 'sine', 1500, 800, 0.3);
        break;
      }
      case 'nav': {
        // Two-tone ascending chime (523Hz then 659Hz, 180ms)
        playSynthVoice(ctx, masterGain, now, 523, 0.12, 'triangle', 2000, 600);
        playSynthVoice(ctx, masterGain, now + 0.06, 659, 0.14, 'sawtooth', 2400, 800);
        break;
      }
      case 'phase': {
        // Triad synth arpeggio (C5 -> E5 -> G5, 300ms)
        playSynthVoice(ctx, masterGain, now, 523.25, 0.14, 'sawtooth', 1800, 400);
        playSynthVoice(ctx, masterGain, now + 0.07, 659.25, 0.14, 'sawtooth', 2000, 400);
        playSynthVoice(ctx, masterGain, now + 0.14, 783.99, 0.22, 'triangle', 2400, 500);
        break;
      }
      case 'victory':
      case 'pass': {
        // Lush synthwave chord swell with resonant filter sweep (~600ms)
        // D major / synth chord (D4, F#4, A4, D5)
        playSynthVoice(ctx, masterGain, now, 293.66, 0.55, 'sawtooth', 3000, 400, 0.8);
        playSynthVoice(ctx, masterGain, now + 0.02, 369.99, 0.55, 'sawtooth', 3200, 400, 0.8);
        playSynthVoice(ctx, masterGain, now + 0.04, 440.00, 0.58, 'triangle', 3500, 500, 0.9);
        playSynthVoice(ctx, masterGain, now + 0.06, 587.33, 0.60, 'sine', 4000, 600, 1.0);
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

    // Cleanup master gain after maximum sound duration
    setTimeout(() => {
      try {
        masterGain.disconnect();
      } catch {}
    }, 700);
  } catch {
    // Suppress audio policy and node initialization exceptions safely
  }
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
    osc2.detune.setValueAtTime(7, startTime); // +7 cents detune for rich analog chorus

    // 2. Resonant Low-pass Filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(4.0, startTime); // Resonant peak
    filter.frequency.setValueAtTime(filterStartFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(filterEndFreq, startTime + duration);

    // 3. Amplitude Envelope (Quick attack, exponential decay)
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

    // 6. Disconnect nodes after voice lifecycle
    setTimeout(() => {
      try {
        osc1.disconnect();
        osc2.disconnect();
        filter.disconnect();
        voiceGain.disconnect();
      } catch {}
    }, Math.ceil((duration + 0.05) * 1000));
  } catch {}
}

export const telemetrySound = {
  play: playTelemetrySound,
  isEnabled: isSoundEnabled,
  setEnabled: setSoundEnabled,
  toggle: toggleSound,
  getVolume: getSoundVolume,
  setVolume: setSoundVolume,
};
