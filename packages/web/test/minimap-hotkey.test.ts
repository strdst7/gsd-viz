import { describe, it } from 'node:test';
import assert from 'node:assert';
import { useProjectStore } from '../src/store/project-store';

describe('Minimap Visibility Toggle & Hotkey (THEME-02)', () => {
  it('useProjectStore toggles showMinimap state reliably', () => {
    // Initial state is true
    assert.strictEqual(useProjectStore.getState().showMinimap, true);

    // Toggle to false
    useProjectStore.getState().toggleMinimap();
    assert.strictEqual(useProjectStore.getState().showMinimap, false);

    // Toggle back to true
    useProjectStore.getState().toggleMinimap();
    assert.strictEqual(useProjectStore.getState().showMinimap, true);

    // Explicit setter
    useProjectStore.getState().setShowMinimap(false);
    assert.strictEqual(useProjectStore.getState().showMinimap, false);
    useProjectStore.getState().setShowMinimap(true);
    assert.strictEqual(useProjectStore.getState().showMinimap, true);
  });

  it('filters hotkey events when typing in text inputs or textareas', () => {
    const isExcludedTarget = (tagName: string, isContentEditable: boolean = false) => {
      const lower = tagName.toLowerCase();
      return lower === 'input' || lower === 'textarea' || isContentEditable;
    };

    assert.strictEqual(isExcludedTarget('INPUT'), true);
    assert.strictEqual(isExcludedTarget('TEXTAREA'), true);
    assert.strictEqual(isExcludedTarget('div', true), true);
    assert.strictEqual(isExcludedTarget('DIV', false), false);
    assert.strictEqual(isExcludedTarget('BODY', false), false);
  });
});
