import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { readFileWithRetry } from '../src/parser/retry.js';
import { parseFrontmatter } from '../src/parser/frontmatter.js';

describe('Resilient file reader and frontmatter parser', () => {
  it('successfully reads a clean file on first attempt', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'retry-test-'));
    const testFile = path.join(tmpDir, 'clean.md');
    await fs.writeFile(testFile, '# Clean Content', 'utf-8');

    try {
      const content = await readFileWithRetry(testFile);
      assert.strictEqual(content, '# Clean Content');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('retries on simulated EBUSY and EPERM errors and recovers', async () => {
    let attempts = 0;
    const fakeReader = async () => {
      attempts++;
      if (attempts < 3) {
        const err: any = new Error('resource busy or locked');
        err.code = attempts === 1 ? 'EBUSY' : 'EPERM';
        throw err;
      }
      return 'recovered content';
    };

    const content = await readFileWithRetry('virtual-busy.md', 3, fakeReader);
    assert.strictEqual(content, 'recovered content');
    assert.strictEqual(attempts, 3);
  });

  it('throws after exceeding maxRetries on persistent lock error', async () => {
    let attempts = 0;
    const fakeReader = async () => {
      attempts++;
      const err: any = new Error('resource busy or locked');
      err.code = 'EBUSY';
      throw err;
    };

    await assert.rejects(
      async () => {
        await readFileWithRetry('virtual-fail.md', 3, fakeReader);
      },
      (err: any) => {
        assert.strictEqual(err.code, 'EBUSY');
        assert.strictEqual(attempts, 4); // initial + 3 retries
        return true;
      }
    );
  });

  it('parses YAML frontmatter delimiter correctly', () => {
    const raw = `---
phase: 01-test
plan: 02
wave: 1
---
# Hello World
Some body content`;

    const { data, content } = parseFrontmatter<{ phase: string; plan: number; wave: number }>(raw);
    assert.strictEqual(data.phase, '01-test');
    assert.strictEqual(data.plan, 2);
    assert.strictEqual(data.wave, 1);
    assert.match(content, /# Hello World/);
  });

  it('falls back to regex extraction if frontmatter delimiter is malformed or trailing content exists', () => {
    const malformed = `---
title: Malformed Frontmatter
status: in-progress
---some-trailing-noise-that-breaks-standard-parser
# Markdown Body`;

    const { data, content } = parseFrontmatter<{ title: string; status: string }>(malformed);
    assert.strictEqual(data.title, 'Malformed Frontmatter');
    assert.strictEqual(data.status, 'in-progress');
    assert.match(content, /# Markdown Body/);
  });
});
