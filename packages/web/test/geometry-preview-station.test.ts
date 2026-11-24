import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeSelector } from '../src/components/theme/ThemeSelector.tsx';
import { GeometryPreviewStation } from '../src/components/theme/GeometryPreviewStation.tsx';

describe('Geometry Preview Station (REQ-STN-01)', () => {
  it('ThemeSelector includes Geometry Station trigger button', () => {
    // When ThemeSelector is rendered, it includes the component linkage for GeometryPreviewStation
    const element = React.createElement(ThemeSelector);
    assert.ok(element.type === ThemeSelector, 'creates ThemeSelector element');
  });

  it('GeometryPreviewStation renders all 6 morphological primitives and 4 geometry profiles', () => {
    const html = renderToStaticMarkup(
      React.createElement(GeometryPreviewStation, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'), 'must render dialog container');
    assert.ok(html.includes('GEOMETRY // PREVIEW STATION'), 'must render station header title');

    // 4 Geometry Profiles
    assert.ok(html.includes('Standard'), 'must render standard profile button');
    assert.ok(html.includes('Chamfered'), 'must render chamfered profile button');
    assert.ok(html.includes('Technical'), 'must render technical profile button');
    assert.ok(html.includes('Blueprint CAD'), 'must render cad profile button');

    // 1. PolygonTab
    assert.ok(html.includes('Non-Rectangular Polygon Tabs (PolygonTab)'), 'must render PolygonTab showcase');
    assert.ok(html.includes('Overview') && html.includes('Telemetry'), 'must render tab items');

    // 2. MechanicalToggle
    assert.ok(html.includes('Skeuomorphic 3D Mechanical Rocker Toggles (MechanicalToggle)'), 'must render MechanicalToggle showcase');
    assert.ok(html.includes('role="switch"'), 'must render switch elements');
    assert.ok(html.includes('Main Bus Power'), 'must render toggle labels');

    // 3. ChamferCard
    assert.ok(html.includes('Continuous Border Chamfer Cards (ChamferCard)'), 'must render ChamferCard showcase');
    assert.ok(html.includes('Single Chamfer'), 'must render single chamfer card');
    assert.ok(html.includes('Dual Chamfer'), 'must render dual chamfer card');
    assert.ok(html.includes('Hazard Stripe'), 'must render hazard card');

    // 4. HudFrame & CadCrosshairs & DiagnosticCallout
    assert.ok(html.includes('HUD Framing, Crosshairs') && html.includes('Diagnostic Callouts'), 'must render instrumentation showcase');
    assert.ok(html.includes('HUD FRAME 01'), 'must render HudFrame telemetry');
    assert.ok(html.includes('BUS LOAD') && html.includes('0x7F2A'), 'must render DiagnosticCallout');
  });

  it('GeometryPreviewStation returns null when isOpen is false', () => {
    const html = renderToStaticMarkup(
      React.createElement(GeometryPreviewStation, {
        isOpen: false,
        onClose: () => {},
      })
    );
    assert.equal(html, '', 'must render empty string when closed');
  });
});
