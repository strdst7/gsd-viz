/**
 * Telemetry Sound Synthesizer (WIP-03)
 *
 * Zero-dependency Web Audio API procedural sound synthesizer mimicking Wipeout AG-Racing HUD audio.
 * Sourced from `playBeep` in `sample_themes/wipeout_enterprise_dashboard.html` (lines 793-827).
 *
 * Mitigations:
 * - STRIDE T-11-03 (DoS): Maximum short decay times (under 100ms) and short oscillators preventing node leaks.
 * - STRIDE T-11-04 (Autoplay / EoP): Default disabled/muted; lazy context creation on user interaction; graceful error catching.
 */

export type TelemetrySoundType = 'click' | 'hover' | 'nav' | 'alert' | 'pass' | 'error';

export interface SoundProfile {
  freq: number;
  type: OscillatorType;
  duration: number; // in seconds
  gain?: number;
}

const SOUND_PROFILES: Record<TelemetrySoundType, SoundProfile> = {
  click: { freq: 880, type: 'triangle', duration: 0.04, gain: 0.06 },
  hover: { freq: 440, type: 'sine', duration: 0.02, gain: 0.02 },
  nav: { freq: 650, type: 'triangle', duration: 0.05, gain: 0.05 },
  alert: { freq: 1200, type: 'sawtooth', duration: 0.08, gain: 0.07 },
  pass: { freq: 950, type: 'sine', duration: 0.06, gain: 0.05 },
  error: { freq: 220, type: 'sawtooth', duration: 0.09, gain: 0.08 },
};

let audioCtx: AudioContext | null = null;
let soundEnabled = false; // Default disabled to prevent unsolicited autoplay per T-11-04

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
}

/**
 * Toggle the audio state between enabled and disabled.
 * Returns the updated boolean state.
 */
export function toggleSound(): boolean {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    playTelemetrySound('nav');
  }
  return soundEnabled;
}

/**
 * Safely resolves or instantiates the singleton AudioContext.
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    if (!audioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }

    if (audioCtx && audioCtx.state === 'suspended') {
      // Resume on gesture if suspended by browser autoplay policy
      audioCtx.resume().catch(() => {
        // Silently catch suspended policy rejections
      });
    }

    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a short synthesized telemetry sound micro-cue.
 * Zero external MP3 or media assets required (0 kB network payload).
 */
export function playTelemetrySound(
  typeOrFreq: TelemetrySoundType | number = 'click',
  waveform: OscillatorType = 'sine',
  durationSec = 0.05
): void {
  if (!soundEnabled) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    let freq = 600;
    let wave: OscillatorType = waveform;
    let duration = durationSec;
    let peakGain = 0.05;

    if (typeof typeOrFreq === 'string') {
      const profile = SOUND_PROFILES[typeOrFreq] || SOUND_PROFILES.click;
      freq = profile.freq;
      wave = profile.type;
      duration = profile.duration;
      peakGain = profile.gain ?? 0.05;
    } else if (typeof typeOrFreq === 'number' && Number.isFinite(typeOrFreq)) {
      freq = Math.max(20, Math.min(20000, typeOrFreq));
      duration = Math.max(0.01, Math.min(0.2, durationSec));
    }

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    // Exponential ramp down to eliminate speaker pop/click artifacts
    gainNode.gain.setValueAtTime(peakGain, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);

    // Clean up node references automatically after playback duration
    setTimeout(() => {
      try {
        osc.disconnect();
        gainNode.disconnect();
      } catch {
        // Ignore disconnection race conditions
      }
    }, Math.ceil((duration + 0.02) * 1000));
  } catch {
    // Suppress audio policy and node initialization exceptions safely
  }
}

export const telemetrySound = {
  play: playTelemetrySound,
  isEnabled: isSoundEnabled,
  setEnabled: setSoundEnabled,
  toggle: toggleSound,
};
