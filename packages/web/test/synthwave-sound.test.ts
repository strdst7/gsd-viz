import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  telemetrySound,
  isSoundEnabled,
  setSoundEnabled,
  toggleSound,
  getSoundVolume,
  setSoundVolume,
  playTelemetrySound,
  type TelemetrySoundType,
} from '../src/components/wipeout/telemetry-sound.ts';

describe('Analog Synthwave Telemetry Engine Tests (SNT-01 through SNT-04, VER-01, VER-03)', () => {
  beforeEach(() => {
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
    ];

    for (const evt of soundEvents) {
      assert.doesNotThrow(() => {
        playTelemetrySound(evt);
      }, `Sound event ${evt} should execute safely`);
    }
  });

  it('SNT-01: safely handles mock WebAudio API with dual oscillators and biquad filter', () => {
    setSoundEnabled(true);

    let createdOscillators = 0;
    let createdFilters = 0;
    let createdGains = 0;

    const mockOscillator = {
      type: 'sawtooth',
      frequency: { setValueAtTime: () => {} },
      detune: { setValueAtTime: () => {} },
      connect: () => {},
      disconnect: () => {},
      start: () => {},
      stop: () => {},
    };

    const mockFilter = {
      type: 'lowpass',
      Q: { setValueAtTime: () => {} },
      frequency: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
      disconnect: () => {},
    };

    const mockGain = {
      gain: {
        setValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
      disconnect: () => {},
    };

    const mockContext = {
      currentTime: 100,
      state: 'running',
      createOscillator: () => {
        createdOscillators++;
        return { ...mockOscillator };
      },
      createBiquadFilter: () => {
        createdFilters++;
        return { ...mockFilter };
      },
      createGain: () => {
        createdGains++;
        return { ...mockGain };
      },
      destination: {},
    };

    // Inject mock into global window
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
      playTelemetrySound('click');
      assert.ok(createdOscillators >= 2, 'Should create at least 2 oscillators (dual-osc detune)');
      assert.ok(createdFilters >= 1, 'Should create resonant biquad lowpass filter');
      assert.ok(createdGains >= 2, 'Should create master and voice gain nodes');
    } finally {
      (globalThis as any).window = originalWindow;
    }
  });
});
