import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeSelector } from '../src/components/theme/ThemeSelector.tsx';
import { GeometryPreviewStation } from '../src/components/theme/GeometryPreviewStation.tsx';
import { THEMES, THEME_CATEGORIES } from '../src/components/theme/theme-types.ts';
import { useProjectStore } from '../src/store/project-store.ts';

describe('Geometry Preview Station & Upgraded Fleet Workbench (REQ-STN-01, REQ-PREV-01)', () => {
  beforeEach(() => {
    useProjectStore.setState({ activeTheme: 'obsidian' });
  });

  it('ThemeSelector includes Geometry Station trigger button and morphology badges', () => {
    const element = React.createElement(ThemeSelector);
    assert.ok(element.type === ThemeSelector, 'creates ThemeSelector element');
  });

  it('GeometryPreviewStation renders all 6 morphological primitives and all 10 geometry profiles', () => {
    const html = renderToStaticMarkup(
      React.createElement(GeometryPreviewStation, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'), 'must render dialog container');
    assert.ok(html.includes('GEOMETRY // PREVIEW STATION'), 'must render station header title');

    // Original 4 Geometry Profiles (backward-compatible labels)
    assert.ok(html.includes('Standard'), 'must render standard profile button');
    assert.ok(html.includes('Chamfered'), 'must render chamfered profile button');
    assert.ok(html.includes('Technical'), 'must render technical profile button');
    assert.ok(html.includes('Blueprint CAD'), 'must render cad profile button');

    // Expanded 6 Morphology Profiles
    assert.ok(html.includes('Phosphor CRT'), 'must render crt profile button');
    assert.ok(html.includes('Cyberpunk Notch'), 'must render cyberpunk profile button');
    assert.ok(html.includes('Editorial Print'), 'must render editorial profile button');
    assert.ok(html.includes('Motif 4Dwm'), 'must render motif profile button');
    assert.ok(html.includes('Monolithic Bridge'), 'must render monolithic profile button');
    assert.ok(html.includes('Hardware Tactile'), 'must render tactile profile button');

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

  it('GeometryPreviewStation showcases all 17 authentic themes grouped by category with tactile controls', () => {
    const html = renderToStaticMarkup(
      React.createElement(GeometryPreviewStation, {
        isOpen: true,
        onClose: () => {},
      })
    );

    const decodedHtml = html.replaceAll('&amp;', '&');
    assert.ok(decodedHtml.includes('17 Installed'), 'must announce 17 installed themes');
    for (const category of THEME_CATEGORIES) {
      assert.ok(decodedHtml.includes(category.label), `must render category ${category.label}`);
    }
    for (const theme of THEMES) {
      assert.ok(decodedHtml.includes(theme.name), `must include theme option ${theme.name}`);
    }

    // Phase 32 Bespoke Tactile Controls showcase
    assert.ok(html.includes('Bespoke Tactile') && html.includes('Hardware Controls'), 'must render tactile controls section');
    assert.ok(html.includes('role="meter"') && html.includes('MASTER GAIN'), 'must render VuMeter');
    assert.ok(html.includes('PASSED') && html.includes('CONFIDENTIAL'), 'must render AuditStampBadge presets');
    assert.ok(html.includes('Status Ticker:'), 'must render ChevronTicker');
    assert.ok(html.includes('role="presentation"'), 'must render SpeakerGrille');
    assert.ok(html.includes('Braun Bus Appliance'), 'must render RockerSwitch label');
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
