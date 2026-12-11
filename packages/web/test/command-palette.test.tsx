import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { PayloadPreviewModal } from '../src/components/palette/PayloadPreviewModal.tsx';
import type { ActionItem } from '../src/lib/actions-api.ts';

describe('PayloadPreviewModal Component', () => {
  const sampleAction: ActionItem = {
    id: 'test-action',
    title: 'Test Command Execution',
    description: 'Runs test execution with parameters',
    command: '/gsd-test-phase 21',
    category: 'workflow',
    priority: 100,
    availableFlags: [
      { name: '--interactive', description: 'Enable interactive prompt mode', type: 'boolean' },
      { name: '--from', description: 'Starting phase', type: 'string' },
    ],
  };

  it('renders payload preview dialog with command and flags', () => {
    const html = renderToString(
      <PayloadPreviewModal
        isOpen={true}
        onClose={() => {}}
        action={sampleAction}
      />
    );

    assert.ok(html.includes('Payload Preview &amp; Parameters') || html.includes('Payload Preview & Parameters'));
    assert.ok(html.includes('Test Command Execution'));
    assert.ok(html.includes('/gsd-test-phase 21'));
    assert.ok(html.includes('--interactive'));
    assert.ok(html.includes('Copy Command'));
  });

  it('returns empty when isOpen is false', () => {
    const html = renderToString(
      <PayloadPreviewModal
        isOpen={false}
        onClose={() => {}}
        action={sampleAction}
      />
    );
    assert.equal(html, '');
  });
});
