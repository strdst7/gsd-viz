import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { UX_MODES, isValidUXMode } from '../src/components/mode/mode-types.ts';
import { useProjectStore, getInitialUXMode, applyUXModeToDOM } from '../src/store/project-store.ts';

describe('Dual UX Operational Modes (Operate vs Read)', () => {
  beforeEach(() => {
    // Reset store UX mode
    useProjectStore.setState({ uxMode: 'operate' });
  });

  it('defines Operate and Read modes with metadata and density specifications', () => {
    assert.equal(UX_MODES.length, 2);
    const modeIds = UX_MODES.map((m) => m.id);
    assert.deepEqual(modeIds, ['operate', 'read']);

    const operateMode = UX_MODES.find((m) => m.id === 'operate');
    assert.ok(operateMode);
    assert.equal(operateMode.label, 'Operate');
    assert.equal(operateMode.density, 'compact');

    const readMode = UX_MODES.find((m) => m.id === 'read');
    assert.ok(readMode);
    assert.equal(readMode.label, 'Read');
    assert.equal(readMode.density, 'comfortable');
  });

  it('validates UX mode values strictly (STRIDE T-05-02 mitigation)', () => {
    assert.equal(isValidUXMode('operate'), true);
    assert.equal(isValidUXMode('read'), true);

    // Reject unknown strings or tampered types
    assert.equal(isValidUXMode(''), false);
    assert.equal(isValidUXMode('admin'), false);
    assert.equal(isValidUXMode('edit'), false);
    assert.equal(isValidUXMode(null), false);
    assert.equal(isValidUXMode(undefined), false);
    assert.equal(isValidUXMode(123), false);
    assert.equal(isValidUXMode({ mode: 'read' }), false);
  });

  it('updates store state on setUXMode with valid modes', () => {
    const store = useProjectStore.getState();
    assert.equal(store.uxMode, 'operate');

    store.setUXMode('read');
    assert.equal(useProjectStore.getState().uxMode, 'read');

    store.setUXMode('operate');
    assert.equal(useProjectStore.getState().uxMode, 'operate');
  });

  it('discards invalid UX mode input and preserves current mode', () => {
    const store = useProjectStore.getState();
    store.setUXMode('operate');

    // @ts-expect-error Testing runtime tampering protection
    store.setUXMode('unauthorized-mode');
    assert.equal(useProjectStore.getState().uxMode, 'operate');
  });

  it('toggles cleanly between Operate and Read modes via toggleUXMode', () => {
    const store = useProjectStore.getState();
    assert.equal(store.uxMode, 'operate');

    store.toggleUXMode();
    assert.equal(useProjectStore.getState().uxMode, 'read');

    store.toggleUXMode();
    assert.equal(useProjectStore.getState().uxMode, 'operate');
  });

  it('getInitialUXMode falls back gracefully in non-browser environments to operate', () => {
    const initial = getInitialUXMode();
    assert.equal(initial, 'operate');
    assert.ok(isValidUXMode(initial));
  });

  it('applyUXModeToDOM executes safely without throwing', () => {
    assert.doesNotThrow(() => {
      applyUXModeToDOM('read');
      applyUXModeToDOM('operate');
    });
  });
});
