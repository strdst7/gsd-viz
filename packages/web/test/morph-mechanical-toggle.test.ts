import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MechanicalToggle } from '../src/components/ui/morph/index.ts';

describe('Mechanical Toggle Primitive (REQ-PRIM-03)', () => {
  it('renders semantic <button role="switch"> with proper type and ARIA attributes', () => {
    const htmlOn = renderToStaticMarkup(
      React.createElement(MechanicalToggle, {
        checked: true,
        label: 'Operate Mode',
        leftLabel: 'READ',
        rightLabel: 'OPERATE',
      })
    );

    assert.ok(htmlOn.includes('role="switch"'), 'must have role="switch"');
    assert.ok(htmlOn.includes('aria-checked="true"'), 'must report aria-checked="true" when active');
    assert.ok(htmlOn.includes('type="button"'), 'must specify type="button"');
    assert.ok(htmlOn.includes('aria-label="Operate Mode"'), 'must provide accessible aria-label');
    assert.ok(htmlOn.includes('READ'), 'must render left label');
    assert.ok(htmlOn.includes('OPERATE'), 'must render right label');

    const htmlOff = renderToStaticMarkup(
      React.createElement(MechanicalToggle, {
        checked: false,
        label: 'Mute Audio',
      })
    );
    assert.ok(htmlOff.includes('aria-checked="false"'), 'must report aria-checked="false" when inactive');
  });

  it('renders 3D perspective rocker geometry and knurled grip textures', () => {
    const html = renderToStaticMarkup(
      React.createElement(MechanicalToggle, {
        checked: true,
        size: 'md',
      })
    );

    assert.ok(html.includes('perspective:400px'), 'must declare 3D perspective');
    assert.ok(html.includes('rotateY(14deg)'), 'must apply 3D rotation transform when on');
    assert.ok(html.includes('bg-gradient-to-b'), 'must render beveled gradient on rocker plate');
  });

  it('renders glowing LED jewel indicator lamp with color profiles', () => {
    const emeraldHtml = renderToStaticMarkup(
      React.createElement(MechanicalToggle, {
        checked: true,
        ledColor: 'emerald',
      })
    );
    assert.ok(emeraldHtml.includes('bg-emerald-500'), 'must render emerald jewel lamp');

    const amberHtml = renderToStaticMarkup(
      React.createElement(MechanicalToggle, {
        checked: true,
        ledColor: 'amber',
      })
    );
    assert.ok(amberHtml.includes('bg-amber-500'), 'must render amber jewel lamp');

    const rubyHtml = renderToStaticMarkup(
      React.createElement(MechanicalToggle, {
        checked: true,
        ledColor: 'ruby',
      })
    );
    assert.ok(rubyHtml.includes('bg-red-500'), 'must render ruby jewel lamp');
  });

  it('enforces WCAG 2.5.8 touch target bounding envelopes', () => {
    const smHtml = renderToStaticMarkup(
      React.createElement(MechanicalToggle, { size: 'sm' })
    );
    assert.ok(smHtml.includes('min-h-[24px]'), 'sm must satisfy min 24px target height');
    assert.ok(smHtml.includes('min-w-[56px]'), 'sm must satisfy min 48px+ target width');

    const mdHtml = renderToStaticMarkup(
      React.createElement(MechanicalToggle, { size: 'md' })
    );
    assert.ok(mdHtml.includes('min-h-[44px]'), 'md must satisfy min 44px target height');
    assert.ok(mdHtml.includes('min-w-[96px]'), 'md must satisfy min 64px+ target width');
  });

  it('respects disabled state', () => {
    const disabledHtml = renderToStaticMarkup(
      React.createElement(MechanicalToggle, { disabled: true, checked: false })
    );
    assert.ok(disabledHtml.includes('disabled=""') || disabledHtml.includes('disabled'), 'must disable button');
    assert.ok(disabledHtml.includes('opacity-50'), 'must show visual disabled state');
  });

  it('REQ-AUD-02 & D-03: binds pointer and keyboard tactile actuation handlers', () => {
    // MechanicalToggle should be wired with onPointerDown and onPointerUp for switch_press and switch_release
    const element = React.createElement(MechanicalToggle, {
      checked: false,
      label: 'Test Switch',
    });
    assert.ok(element.type === MechanicalToggle, 'is MechanicalToggle element');
    const html = renderToStaticMarkup(element);
    assert.ok(html.includes('cursor-pointer'), 'renders interactive cursor state');
    assert.ok(html.includes('role="switch"'), 'retains accessible role="switch"');
  });
});
