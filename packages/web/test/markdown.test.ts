import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { extractHeadingsFromMarkdown, renderAndSanitizeMarkdown } from '../src/components/drawer/markdown-utils.ts';

describe('Markdown Renderer & TOC utilities', () => {
  test('extractHeadingsFromMarkdown extracts h1..h3 headings with clean slugs', () => {
    const markdown = `
# Project Title
Some introduction text.

## Architecture Overview
System details here.

### Data Flow
SSE pipeline.

#### Ignored Deep Heading
Deep detail.

## Security & Mitigations
Threat model.
    `;

    const headings = extractHeadingsFromMarkdown(markdown);
    assert.equal(headings.length, 4);

    assert.deepEqual(headings[0], {
      id: 'project-title',
      title: 'Project Title',
      level: 1,
    });
    assert.deepEqual(headings[1], {
      id: 'architecture-overview',
      title: 'Architecture Overview',
      level: 2,
    });
    assert.deepEqual(headings[2], {
      id: 'data-flow',
      title: 'Data Flow',
      level: 3,
    });
    assert.deepEqual(headings[3], {
      id: 'security-mitigations',
      title: 'Security & Mitigations',
      level: 2,
    });
  });

  test('renderAndSanitizeMarkdown sanitizes XSS vectors with DOMPurify', async () => {
    const maliciousMarkdown = `
# Safe Title
<script>alert("xss")</script>
<img src="x" onerror="alert('hack')" />
<a href="javascript:alert(1)">Click me</a>
[Normal link](https://example.com)
    `;

    const cleanHtml = await renderAndSanitizeMarkdown(maliciousMarkdown);

    assert.ok(!cleanHtml.includes('<script>'), 'Should strip script tags');
    assert.ok(!cleanHtml.includes('onerror='), 'Should strip onerror event handler');
    assert.ok(!cleanHtml.includes('javascript:alert'), 'Should strip javascript: URLs');
    assert.ok(cleanHtml.includes('Normal link'), 'Should preserve safe markdown link');
    assert.ok(cleanHtml.includes('Safe Title'), 'Should preserve safe text');
  });

  test('renderAndSanitizeMarkdown renders code blocks, checklists, and tables', async () => {
    const richMarkdown = `
- [x] Completed task
- [ ] Pending task

| Header 1 | Header 2 |
|---|---|
| Cell 1 | Cell 2 |

\`\`\`typescript
const greeting = "hello";
\`\`\`
    `;

    const html = await renderAndSanitizeMarkdown(richMarkdown);
    assert.ok(html.includes('table') || html.includes('Cell 1'));
    assert.ok(html.includes('code') || html.includes('greeting'));
    assert.ok(html.includes('Completed task'));
  });
});
