import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Layout Invariance & Zero Cumulative Layout Shift (REQ-GEO-03, D-03)', () => {
  it('REQ-GEO-03: Header enforces h-14 and min-h-[3.5rem] spatial envelope', () => {
    const filePath = path.resolve(process.cwd(), 'src/components/layout/Header.tsx');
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
    const filePath = path.resolve(process.cwd(), 'src/components/layout/MasterLayout.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('h-10 min-h-[40px] max-h-10'), 'MasterLayout must lock view mode tabbar to h-10 min-h-[40px] max-h-10');
  });

  it('REQ-GEO-03 & REQ-SHL-01: ViewModeTabs uses PolygonTab and enforces invariant h-8 height container', () => {
    const filePath = path.resolve(process.cwd(), 'src/components/layout/ViewModeTabs.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('PolygonTab'), 'ViewModeTabs must adopt PolygonTab');
    assert.ok(content.includes('h-8 min-h-[32px] max-h-8'), 'ViewModeTabs nav container must enforce h-8 min-h-[32px] max-h-8');
    assert.ok(!content.includes('activeTheme === \'wipeout\''), 'ViewModeTabs must not have hardcoded theme-specific conditionals');
  });

  it('REQ-GEO-03: BottomTelemetryBar enforces h-10 min-h-[40px] spatial envelope', () => {
    const filePath = path.resolve(process.cwd(), 'src/components/layout/BottomTelemetryBar.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('h-10 min-h-[40px] max-h-10'), 'BottomTelemetryBar must enforce h-10 min-h-[40px] max-h-10');
  });

  it('REQ-GEO-03: index.css defines scrollbar-gutter: stable both-edges on html', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('scrollbar-gutter: stable both-edges;'), 'index.css must configure scrollbar-gutter on html');
  });
});
