import { describe, it } from 'node:test';
import assert from 'node:assert';
import type { Annotation } from '@gsd-viz/shared';
import {
  resolveAnchor,
  computeContextFingerprint,
  generateAnchorFingerprint,
  slugifyHeading,
} from '../src/collab/anchor-engine.js';

describe('4-Tier AST anchor cascade engine (anchor-engine.ts)', () => {
  const sampleMarkdown = `---
phase: 07-collab
plan: 02
id: 07-02
---

# Collaborative Sidecar Architecture

This section describes the core database architecture.

## Decisions Locked

We locked SQLite in WAL mode for robust concurrent access.

<tasks>
<task id="task-1" type="auto">
  <name>Build Anchor Cascade Engine</name>
  <action>Implement 4 tiers of resolution</action>
</task>
<task id="task-2" type="auto">
  <name>Implement Collab API</name>
  <action>Build Fastify endpoints</action>
</task>
</tasks>

## Performance Guarantees

All queries must resolve within 5 milliseconds.
`;

  it('1. Exact node ID match succeeds at Tier 1 (frontmatter and task blocks)', () => {
    // Frontmatter node match
    const annotation1: Annotation = {
      id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      file_path: 'test.md',
      anchor_type: 'node',
      anchor_target: '07-02',
      text: 'Frontmatter target',
      author: 'alice',
      created_at: new Date().toISOString(),
    };

    const res1 = resolveAnchor(annotation1, sampleMarkdown);
    assert.strictEqual(res1.status, 'resolved');
    assert.strictEqual(res1.tier, 1);
    assert.strictEqual(res1.confidence, 1.0);
    assert.strictEqual(res1.lineNumber, 4);

    // Task block match
    const annotationTask: Annotation = {
      id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
      file_path: 'test.md',
      anchor_type: 'node',
      anchor_target: '#task-2',
      text: 'Comment on task 2',
      author: 'bob',
      created_at: new Date().toISOString(),
    };

    const resTask = resolveAnchor(annotationTask, sampleMarkdown);
    assert.strictEqual(resTask.status, 'resolved');
    assert.strictEqual(resTask.tier, 1);
    assert.strictEqual(resTask.confidence, 1.0);
    assert.ok(resTask.lineNumber !== null && resTask.lineNumber > 15);
  });

  it('2. Markdown edit changing line numbers preserves anchor via Tier 2 (heading slug)', () => {
    // Target was originally at line 12 (Decisions Locked)
    const annotation: Annotation = {
      id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
      file_path: 'test.md',
      anchor_type: 'heading',
      anchor_target: 'decisions-locked',
      anchor_offset: 12,
      text: 'Great decision on WAL mode',
      author: 'carol',
      created_at: new Date().toISOString(),
    };

    // Prepend 10 new lines before the heading
    const shiftedMarkdown = `# New Intro Header\n\nSome text inserted here.\n\nExtra line 1.\nExtra line 2.\nExtra line 3.\n\n` + sampleMarkdown;

    const res = resolveAnchor(annotation, shiftedMarkdown);
    assert.strictEqual(res.status, 'resolved');
    assert.strictEqual(res.tier, 2);
    assert.strictEqual(res.confidence, 0.95);
    // Line number shifted downwards from 12
    assert.ok(res.lineNumber !== null && res.lineNumber > 12);
  });

  it('3. Renamed heading preserves anchor via Tier 3 (context fingerprint)', () => {
    // Generate context fingerprint for the paragraph under Decisions Locked
    const paragraphText = 'We locked SQLite in WAL mode for robust concurrent access.';
    const fp = computeContextFingerprint(paragraphText);

    const annotation: Annotation = {
      id: 'd4e5f6a7-b8c9-0123-def1-234567890123',
      file_path: 'test.md',
      anchor_type: 'fingerprint',
      anchor_target: fp,
      text: paragraphText,
      author: 'dan',
      created_at: new Date().toISOString(),
    };

    // Markdown where heading is renamed from "## Decisions Locked" to "## Architectural Choices"
    const modifiedMarkdown = sampleMarkdown.replace('## Decisions Locked', '## Architectural Choices');

    const res = resolveAnchor(annotation, modifiedMarkdown);
    assert.strictEqual(res.status, 'resolved');
    assert.strictEqual(res.tier, 3);
    assert.strictEqual(res.confidence, 0.8);
    assert.ok(res.lineNumber !== null);
  });

  it('4. Drastic modifications fall back to Tier 4 with re-anchored flag', () => {
    const annotation: Annotation = {
      id: 'e5f6a7b8-c9d0-1234-ef12-345678901234',
      file_path: 'test.md',
      anchor_type: 'line',
      anchor_target: '5',
      anchor_offset: 5,
      text: 'Some completely scrambled text that no longer exists',
      author: 'eve',
      created_at: new Date().toISOString(),
    };

    // Completely new content where node id, heading, and text are absent, but line 5 exists
    const rewrittenMarkdown = `Line 1: Brand new file\nLine 2: Totally different content\nLine 3: Completely overhauled\nLine 4: Without old tasks\nLine 5: Still valid line number\nLine 6: Footer\n`;

    const res = resolveAnchor(annotation, rewrittenMarkdown);
    assert.strictEqual(res.status, 're-anchored');
    assert.strictEqual(res.tier, 4);
    assert.strictEqual(res.lineNumber, 5);
    assert.strictEqual(res.confidence, 0.5);
    assert.strictEqual(res.notice, 'Line fallback');
  });

  it('5. Complete content deletion quarantines annotation as orphaned without crashing', () => {
    const annotation: Annotation = {
      id: 'f6a7b8c9-d0e1-2345-f123-456789012345',
      file_path: 'test.md',
      anchor_type: 'node',
      anchor_target: 'non-existent-task-id',
      text: 'Target completely removed',
      author: 'frank',
      created_at: new Date().toISOString(),
    };

    // Empty document
    const resEmpty = resolveAnchor(annotation, '');
    assert.strictEqual(resEmpty.status, 'orphaned');
    assert.strictEqual(resEmpty.tier, null);
    assert.strictEqual(resEmpty.lineNumber, null);
    assert.strictEqual(resEmpty.confidence, 0.0);

    // Drastic modification where offset is out of bounds
    const shortAnnotation: Annotation = {
      ...annotation,
      anchor_offset: 999, // Line 999 does not exist
    };
    const resOrphan = resolveAnchor(shortAnnotation, 'Short two\nlines.\n');
    assert.strictEqual(resOrphan.status, 'orphaned');
    assert.strictEqual(resOrphan.tier, null);
    assert.strictEqual(resOrphan.lineNumber, null);
    assert.strictEqual(resOrphan.confidence, 0.0);
  });

  it('6. generateAnchorFingerprint helper extracts heading slug, line index, and fingerprint', () => {
    const target = 'All queries must resolve within 5 milliseconds.';
    const fpData = generateAnchorFingerprint(target, target, sampleMarkdown);

    assert.ok(fpData.fingerprint.length === 32);
    assert.strictEqual(fpData.headingSlug, 'performance-guarantees');
    assert.ok(fpData.lineIndex > 10);
  });
});
