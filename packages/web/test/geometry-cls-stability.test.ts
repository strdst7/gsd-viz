import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeChamferPolygon } from '../src/components/ui/morph/ChamferCard.tsx';
import { computeTabPolygon } from '../src/components/ui/morph/PolygonTab.tsx';

describe('Layout Invariance & Zero Cumulative Layout Shift (REQ-GEO-03, REQ-MORPH-03, D-03, D-07)', () => {
  const resolveFilePath = (relPath: string) =>
    fs.existsSync(path.resolve(process.cwd(), relPath))
      ? path.resolve(process.cwd(), relPath)
      : path.resolve(process.cwd(), 'packages/web', relPath);

  it('REQ-GEO-03: Header enforces h-14 and min-h-[3.5rem] spatial envelope', () => {
    const filePath = resolveFilePath('src/components/layout/Header.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('h-14'), 'Header must include h-14');
    assert.ok(content.includes('min-h-[3.5rem]'), 'Header must include min-h-[3.5rem]');
    assert.ok(content.includes('max-h-14'), 'Header must include max-h-14');
    assert.ok(content.includes('overflow-hidden'), 'Header internal container must clip overflow to avoid metric bleeds');
    assert.ok(
      !content.match(/<header[^>]*overflow-hidden/),
      'Header root element must not have overflow-hidden so that ThemeSelector and AlertsCenter dropdowns are not clipped (F-01)'
    );
  });

  it('REQ-GEO-03: MasterLayout navigation tab container enforces h-10 min-h-[40px] envelope', () => {
    const filePath = resolveFilePath('src/components/layout/MasterLayout.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('h-10 min-h-[40px] max-h-10'), 'MasterLayout must lock view mode tabbar to h-10 min-h-[40px] max-h-10');
  });

  it('REQ-GEO-03 & REQ-SHL-01: ViewModeTabs uses PolygonTab and enforces invariant h-8 height container', () => {
    const filePath = resolveFilePath('src/components/layout/ViewModeTabs.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('PolygonTab'), 'ViewModeTabs must adopt PolygonTab');
    assert.ok(content.includes('h-8 min-h-[32px] max-h-8'), 'ViewModeTabs nav container must enforce h-8 min-h-[32px] max-h-8');
    assert.ok(!content.includes('activeTheme === \'wipeout\''), 'ViewModeTabs must not have hardcoded theme-specific conditionals');
  });

  it('REQ-GEO-03: BottomTelemetryBar enforces h-10 min-h-[40px] spatial envelope', () => {
    const filePath = resolveFilePath('src/components/layout/BottomTelemetryBar.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('h-10 min-h-[40px] max-h-10'), 'BottomTelemetryBar must enforce h-10 min-h-[40px] max-h-10');
  });

  it('REQ-GEO-03: index.css defines scrollbar-gutter: stable both-edges on html', () => {
    const cssPath = resolveFilePath('src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('scrollbar-gutter: stable both-edges;'), 'index.css must configure scrollbar-gutter on html');
  });

  it('REQ-MORPH-03: computeChamferPolygon returns geometry-specific polygons for expanded morphologies', () => {
    const cyberpunkPoly = computeChamferPolygon('bottom-right', 10, 'cyberpunk');
    assert.ok(cyberpunkPoly?.includes('calc(100% - 12px)'), 'cyberpunk polygon must have 12px notch');

    const monolithicPoly = computeChamferPolygon('bottom-right', 10, 'monolithic');
    assert.ok(monolithicPoly?.includes('40px 0'), 'monolithic polygon must have 40px cut');

    const chamferedPoly = computeChamferPolygon('bottom-right', 10, 'chamfered');
    assert.ok(chamferedPoly?.includes('calc(100% - 10px)'), 'chamfered polygon must have 10px cut');

    const standardPoly = computeChamferPolygon('none', 10, 'standard');
    assert.equal(standardPoly, null, 'standard geometry must not clip polygon');
  });

  it('REQ-MORPH-03: computeTabPolygon supports geometry-specific polygon tabs', () => {
    const cyberpunkTab = computeTabPolygon('top-right', 8, 'cyberpunk');
    assert.ok(cyberpunkTab?.includes('calc(100% - 8px) 0'), 'cyberpunk tab must notch cut');

    const monolithicTab = computeTabPolygon('top-right', 8, 'monolithic');
    assert.ok(monolithicTab?.includes('12px 0'), 'monolithic tab must angle cut');

    const chamferedTab = computeTabPolygon('top-right', 8, 'chamfered');
    assert.ok(chamferedTab?.includes('calc(100% - 8px) 0'), 'chamfered tab must 45deg cut');
  });
});
