import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CreatePhaseModal } from '../src/components/workbench/CreatePhaseModal.tsx';

describe('CreatePhaseModal Component', () => {
  it('renders modal form elements when open', () => {
    const html = renderToString(
      <CreatePhaseModal
        isOpen={true}
        onClose={() => {}}
      />
    );

    assert.ok(html.includes('Create Roadmap Phase'));
    assert.ok(html.includes('Phase Name / Title'));
    assert.ok(html.includes('Append to End'));
    assert.ok(html.includes('Insert At Position'));
    assert.ok(html.includes('Safety Notice'));
    assert.ok(html.includes('Create Phase'));
  });

  it('returns empty when isOpen is false', () => {
    const html = renderToString(
      <CreatePhaseModal
        isOpen={false}
        onClose={() => {}}
      />
    );
    assert.equal(html, '');
  });
});
