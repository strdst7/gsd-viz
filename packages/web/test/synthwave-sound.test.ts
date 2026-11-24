import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  isSoundEnabled,
  setSoundEnabled,
  toggleSound,
  getSoundVolume,
  setSoundVolume,
  playTelemetrySound,
  getActiveVoiceCount,
  resetTelemetryAudioEngine,
  type TelemetrySoundType,
} from '../src/components/wipeout/telemetry-sound.ts';

describe('Analog Synthwave Telemetry Engine Tests (SNT-01 through SNT-04, REQ-AUD-01, REQ-AUD-02)', () => {
  beforeEach(() => {
    resetTelemetryAudioEngine();
    setSoundEnabled(false);
    setSoundVolume(0.7);
  });

  it('SNT-03: manages sound enabled state and toggle', () => {
    assert.equal(isSoundEnabled(), false);
    const toggled = toggleSound();
    assert.equal(toggled, true);
    assert.equal(isSoundEnabled(), true);

    setSoundEnabled(false);
    assert.equal(isSoundEnabled(), false);
  });

  it('SNT-03: manages master volume setting and bounds checking (0.0 to 1.0)', () => {
    assert.equal(getSoundVolume(), 0.7);

    setSoundVolume(0.5);
    assert.equal(getSoundVolume(), 0.5);

    // Clamps below 0
    setSoundVolume(-0.2);
    assert.equal(getSoundVolume(), 0);

    // Clamps above 1
    setSoundVolume(1.5);
    assert.equal(getSoundVolume(), 1);
  });

  it('SNT-01 & SNT-02: executes all contextual sound events safely without throwing in node environment', () => {
    setSoundEnabled(true);

    const soundEvents: TelemetrySoundType[] = [
      'click',
      'hover',
      'nav',
      'phase',
      'victory',
      'alert',
      'pass',
      'error',
      'switch_press',
      'switch_release',
    ];

    for (const evt of soundEvents) {
      assert.doesNotThrow(() => {
        playTelemetrySound(evt);
      }, `Sound event ${evt} should execute safely`);
    }
  });

  it('REQ-AUD-01 & D-01: caps active voices at 4 and steals oldest voice with exponential ramp', () => {
    setSoundEnabled(true);

    let createdOscillators = 0;
    const ramps: Array<{ value: number; time: number }> = [];

    const mockOscillator = () => ({
      type: 'sawtooth',
      frequency: { setValueAtTime: () => {} },
      detune: { setValueAtTime: () => {} },
      connect: () => {},
      disconnect: () => {},
      start: () => {},
      stop: () => {},
      onended: null as (() => void) | null,
    });

    const mockGain = () => ({
      gain: {
        value: 0.3,
        setValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
        exponentialRampToValueAtTime: (val: number, time: number) => {
          ramps.push({ value: val, time });
        },
        cancelScheduledValues: () => {},
      },
      connect: () => {},
      disconnect: () => {},
    });

    const mockContext = {
      currentTime: 100,
      state: 'running',
      createOscillator: () => {
        createdOscillators++;
        return mockOscillator();
      },
      createBiquadFilter: () => ({
        type: 'lowpass',
        Q: { setValueAtTime: () => {} },
        frequency: {
          setValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
        disconnect: () => {},
      }),
      createGain: () => mockGain(),
      destination: {},
    };

    const originalWindow = (globalThis as any).window;
    (globalThis as any).window = {
      AudioContext: function () {
        return mockContext;
      },
      localStorage: {
        getItem: () => null,
        setItem: () => {},
      },
    };

    try {
      // Trigger 6 sounds in rapid succession
      for (let i = 0; i < 6; i++) {
        playTelemetrySound('click');
      }

      // Polyphony must never exceed 4
      assert.ok(getActiveVoiceCount() <= 4, `Active voices (${getActiveVoiceCount()}) must not exceed 4`);

      // Verify that voice stealing triggered exponential ramps down to 0.0001
      const stealRamps = ramps.filter((r) => Math.abs(r.value - 0.0001) < 0.00001);
      assert.ok(stealRamps.length >= 2, 'Must steal oldest voices when cap exceeded');
    } finally {
      (globalThis as any).window = originalWindow;
    }
  });

  it('REQ-AUD-01 & D-02: debounces hover triggers with 60ms sliding window', () => {
    setSoundEnabled(true);

    let hoverVoices = 0;
    const mockContext = {
      currentTime: 100,
      state: 'running',
      createOscillator: () => {
        hoverVoices++;
        return {
          type: 'sine',
          frequency: { setValueAtTime: () => {} },
          detune: { setValueAtTime: () => {} },
          connect: () => {},
          disconnect: () => {},
          start: () => {},
          stop: () => {},
          onended: null,
        };
      },
      createBiquadFilter: () => ({
        type: 'lowpass',
        Q: { setValueAtTime: () => {} },
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
      }),
      createGain: () => ({
        gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
      }),
      destination: {},
    };

    const originalWindow = (globalThis as any).window;
    (globalThis as any).window = {
      AudioContext: function () {
        return mockContext;
      },
      localStorage: { getItem: () => null, setItem: () => {} },
    };

    try {
      // Rapid hover triggers in same window
      playTelemetrySound('hover');
      playTelemetrySound('hover');
      playTelemetrySound('hover');
      playTelemetrySound('hover');

      // Only the first hover should spawn oscillator nodes (2 oscillators per synth voice)
      assert.equal(hoverVoices, 2, 'Subsequent hover calls within 60ms must be throttled');
    } finally {
      (globalThis as any).window = originalWindow;
    }
  });

  it('REQ-AUD-02 & D-03: synthesizes switch_press and switch_release profiles with exact parameters', () => {
    setSoundEnabled(true);

    const freqs: number[] = [];
    const mockContext = {
      currentTime: 100,
      state: 'running',
      createOscillator: () => ({
        type: 'sawtooth',
        frequency: {
          setValueAtTime: (val: number) => {
            freqs.push(val);
          },
        },
        detune: { setValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
        start: () => {},
        stop: () => {},
        onended: null,
      }),
      createBiquadFilter: () => ({
        type: 'lowpass',
        Q: { setValueAtTime: () => {} },
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
      }),
      createGain: () => ({
        gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
      }),
      destination: {},
    };

    const originalWindow = (globalThis as any).window;
    (globalThis as any).window = {
      AudioContext: function () {
        return mockContext;
      },
      localStorage: { getItem: () => null, setItem: () => {} },
    };

    try {
      playTelemetrySound('switch_press');
      assert.ok(freqs.includes(800), 'switch_press must include 800Hz base oscillator');
      assert.ok(freqs.includes(1200), 'switch_press must include 1200Hz metallic ping');

      freqs.length = 0;
      playTelemetrySound('switch_release');
      assert.ok(freqs.includes(300), 'switch_release must include 300Hz latch frequency');
    } finally {
      (globalThis as any).window = originalWindow;
    }
  });
});
