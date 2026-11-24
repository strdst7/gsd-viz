import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  WipeoutCutBox,
  HudBrackets,
  TechBorderCorners,
  DottedMeter,
  DashedProgressBar,
  telemetrySound,
  playTelemetrySound,
  setSoundEnabled,
  isSoundEnabled,
  toggleSound,
  resetAudioContextForTesting,
} from '../src/components/wipeout/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cssPath = path.resolve(__dirname, '../src/index.css');

describe('Wipeout AG-Racing Primitives & Telemetry Systems (WIP-01, WIP-02, WIP-03)', () => {
  describe('CSS Tokens & Utility Classes (WIP-01, WIP-02)', () => {
    it('defines Wipeout AG-Racing color tokens in index.css', () => {
      const css = fs.readFileSync(cssPath, 'utf8');
      assert.ok(css.includes('--wo-red: #ff001e'), 'Must define --wo-red');
      assert.ok(css.includes('--wo-black: #0b0c10'), 'Must define --wo-black');
      assert.ok(css.includes('--wo-light-gray: #e6e9ed'), 'Must define --wo-light-gray');
      assert.ok(css.includes('--wo-blue-hud: #002244'), 'Must define --wo-blue-hud');
      assert.ok(css.includes('--wo-green-pass: #0d8744'), 'Must define --wo-green-pass');
    });

    it('defines HUD and structural geometry classes in index.css', () => {
      const css = fs.readFileSync(cssPath, 'utf8');
      assert.ok(css.includes('.wo-cut-box'), 'Must define .wo-cut-box');
      assert.ok(css.includes('.hud-brackets'), 'Must define .hud-brackets');
      assert.ok(css.includes('.tech-border-corners'), 'Must define .tech-border-corners');
      assert.ok(css.includes('.dot-matrix'), 'Must define .dot-matrix');
    });
  });

  describe('WipeoutCutBox Primitive (WIP-02)', () => {
    it('renders chamfered polygon clip-path geometry by default (bottom-right cut)', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutCutBox, { cutSize: 10 }, 'Telemetry Box')
      );
      assert.ok(html.includes('wo-cut-box'), 'Should include wo-cut-box base class');
      assert.ok(
        html.includes('clip-path:polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)'),
        'Should render correct inline clipPath for bottom-right chamfer'
      );
      assert.ok(html.includes('Telemetry Box'), 'Should render child text');
    });

    it('renders top-right cut corner variant when requested', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          WipeoutCutBox,
          { cutCorner: 'top-right', cutSize: 12, variant: 'tab' },
          'Nav Tab'
        )
      );
      assert.ok(html.includes('wo-cut-box-top'), 'Should use wo-cut-box-top class for top cut');
      assert.ok(
        html.includes('clip-path:polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)'),
        'Should render correct top-right clipPath'
      );
    });

    it('supports polymorphic rendering as button or article with attributes', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          WipeoutCutBox,
          { as: 'button', type: 'submit', disabled: true, variant: 'red' },
          'Boost Action'
        )
      );
      assert.ok(html.startsWith('<button'), 'Should render as button element');
      assert.ok(html.includes('type="submit"'), 'Should preserve button type');
      assert.ok(html.includes('disabled=""') || html.includes('disabled'), 'Should preserve disabled attribute');
      assert.ok(html.includes('bg-[#ff001e]'), 'Should apply red variant class');
    });
  });

  describe('HudBrackets & TechBorderCorners Primitives (WIP-02)', () => {
    it('renders corner bracket pseudo-accents with customizable width/size', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          HudBrackets,
          { bracketSize: 8, bracketWidth: 2, bracketColor: '#ff001e' },
          React.createElement('span', null, 'Target Lock')
        )
      );
      assert.ok(html.includes('hud-brackets'), 'Should render container with hud-brackets class');
      assert.ok(html.includes('width:8px'), 'Should style bracket size');
      assert.ok(html.includes('border-top:2px solid #ff001e'), 'Should style bracket width and color');
      assert.ok(html.includes('Target Lock'), 'Should render children inside');
    });

    it('renders monospace corner tick characters ┌ and ┘', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          TechBorderCorners,
          null,
          React.createElement('div', null, 'Terminal HUD Grid')
        )
      );
      assert.ok(html.includes('tech-border-corners'), 'Should include tech-border-corners class');
      assert.ok(html.includes('┌'), 'Should include top-left corner tick ┌');
      assert.ok(html.includes('┘'), 'Should include bottom-right corner tick ┘');
      assert.ok(html.includes('Terminal HUD Grid'), 'Should render inner children');
    });
  });

  describe('DottedMeter Progress Indicator (WIP-02)', () => {
    it('renders dot matrix background and active width percentage accurately', () => {
      const html = renderToStaticMarkup(
        React.createElement(DottedMeter, {
          value: 78,
          max: 100,
          showPercentageText: true,
          activeColor: '#ff001e',
        })
      );
      assert.ok(html.includes('role="progressbar"'), 'Must have role=progressbar');
      assert.ok(html.includes('aria-valuenow="78"'), 'Aria value now must reflect 78');
      assert.ok(html.includes('width:78%'), 'Inner active fill must have width:78%');
      assert.ok(html.includes('78%</span>'), 'Percentage text must render');
      assert.ok(html.includes('radial-gradient'), 'Must utilize radial-gradient for dot matrix');
    });

    it('clamps progress safely at lower and upper boundaries', () => {
      const htmlLow = renderToStaticMarkup(
        React.createElement(DottedMeter, { value: -25, max: 100 })
      );
      assert.ok(htmlLow.includes('aria-valuenow="0"'), 'Low value must clamp to 0');
      assert.ok(htmlLow.includes('width:0%'), 'Low width must clamp to 0%');

      const htmlHigh = renderToStaticMarkup(
        React.createElement(DottedMeter, { value: 150, max: 100 })
      );
      assert.ok(htmlHigh.includes('aria-valuenow="100"'), 'High value must clamp to 100');
      assert.ok(htmlHigh.includes('width:100%'), 'High width must clamp to 100%');
    });
  });

  describe('DashedProgressBar Telemetry Blocks (WIP-02)', () => {
    it('renders discrete mechanical dash segments according to active count', () => {
      const html = renderToStaticMarkup(
        React.createElement(DashedProgressBar, {
          segments: 5,
          activeSegments: 3,
          glow: true,
          activeColor: '#ff001e',
        })
      );
      assert.ok(html.includes('role="progressbar"'), 'Must have role=progressbar');
      assert.ok(html.includes('aria-valuenow="3"'), 'Must have aria-valuenow="3"');
      assert.ok(html.includes('aria-valuemax="5"'), 'Must have aria-valuemax="5"');

      // Count occurrences of data-active="true" vs "false"
      const activeMatches = (html.match(/data-active="true"/g) || []).length;
      const inactiveMatches = (html.match(/data-active="false"/g) || []).length;
      assert.equal(activeMatches, 3, 'Must render exactly 3 active segments');
      assert.equal(inactiveMatches, 2, 'Must render exactly 2 inactive segments');
      assert.ok(html.includes('box-shadow:0 0 8px #ff001e'), 'Must apply glow style to active segments');
    });

    it('calculates active segments from percentage accurately', () => {
      const html = renderToStaticMarkup(
        React.createElement(DashedProgressBar, {
          segments: 10,
          percentage: 40,
        })
      );
      const activeMatches = (html.match(/data-active="true"/g) || []).length;
      assert.equal(activeMatches, 4, '40% of 10 segments must yield 4 active segments');
    });
  });

  describe('Web Audio Telemetry Sound Synthesizer (WIP-03)', () => {
    it('defaults to sound disabled to prevent unsolicited playback (T-11-04)', () => {
      // Clean test state
      setSoundEnabled(false);
      assert.equal(isSoundEnabled(), false, 'Sound should default to disabled');
      assert.equal(telemetrySound.isEnabled(), false, 'Object accessor reflects state');
    });

    it('toggles sound enabled state reliably', () => {
      setSoundEnabled(false);
      const newState = toggleSound();
      assert.equal(newState, true, 'toggleSound should turn sound on');
      assert.equal(isSoundEnabled(), true, 'isSoundEnabled should report true');

      const toggledOff = toggleSound();
      assert.equal(toggledOff, false, 'toggleSound should turn sound off');
      assert.equal(isSoundEnabled(), false, 'isSoundEnabled should report false');
    });

    it('executes playTelemetrySound safely in server / non-browser environment without throwing', () => {
      setSoundEnabled(true);
      // In Node.js environment without window.AudioContext, calls must safely no-op without error
      assert.doesNotThrow(() => {
        playTelemetrySound('click');
        playTelemetrySound('nav');
        playTelemetrySound('alert');
        playTelemetrySound('hover');
        playTelemetrySound('pass');
        playTelemetrySound('error');
        playTelemetrySound(880, 'sine', 0.05);
      }, 'playTelemetrySound must never throw even when Web Audio is missing');
      setSoundEnabled(false);
    });

    it('safely handles mock Web Audio API context during playback', () => {
      let createdOscillator = false;
      let createdGain = false;
      let oscStarted = false;
      let oscStopped = false;

      const mockGainNode = {
        gain: {
          setValueAtTime: () => {},
          linearRampToValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
        disconnect: () => {},
      };

      const mockFilterNode = {
        type: 'lowpass',
        Q: { setValueAtTime: () => {} },
        frequency: {
          setValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
        disconnect: () => {},
      };

      const mockOscillator = {
        type: 'sine',
        frequency: {
          setValueAtTime: () => {},
        },
        detune: {
          setValueAtTime: () => {},
        },
        connect: () => {},
        disconnect: () => {},
        start: () => {
          createdOscillator = true;
          oscStarted = true;
        },
        stop: () => {
          oscStopped = true;
        },
      };

      const mockAudioContext = function () {
        return {
          currentTime: 0,
          state: 'running',
          destination: {},
          createGain: () => {
            createdGain = true;
            return { ...mockGainNode };
          },
          createOscillator: () => ({ ...mockOscillator }),
          createBiquadFilter: () => ({ ...mockFilterNode }),
          resume: async () => {},
        };
      };

      // Temporarily mock window.AudioContext
      const originalWindow = (globalThis as unknown as { window?: unknown }).window;
      (globalThis as unknown as { window: unknown }).window = {
        AudioContext: mockAudioContext,
      };

      try {
        resetAudioContextForTesting();
        setSoundEnabled(true);
        playTelemetrySound('alert');
        assert.ok(createdGain, 'Must create gain node');
        assert.ok(createdOscillator, 'Must create oscillator node');
        assert.ok(oscStarted, 'Must start oscillator');
        assert.ok(oscStopped, 'Must stop oscillator within duration');
      } finally {
        setSoundEnabled(false);
        (globalThis as unknown as { window?: unknown }).window = originalWindow;
      }
    });
  });
});
