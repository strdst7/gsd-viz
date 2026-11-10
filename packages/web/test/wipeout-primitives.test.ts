import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  WipeoutCutBox,
  HudBrackets,
  TechBorderCorners,
} from '../src/components/wipeout/index.ts';

describe('Wipeout AG-Racing Primitives (WIP-01, WIP-02)', () => {
  describe('WipeoutCutBox', () => {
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

  describe('HudBrackets', () => {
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
  });

  describe('TechBorderCorners', () => {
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
});
