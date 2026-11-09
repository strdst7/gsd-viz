import { describe, it } from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { assertSafeWorkspacePath, PathTraversalError } from '../src/security/sandbox.js';

describe('assertSafeWorkspacePath', () => {
  const tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-sandbox-test-')));
  const planningDir = path.join(tmpDir, '.planning');
  fs.mkdirSync(planningDir, { recursive: true });

  const testFile = path.join(planningDir, 'ROADMAP.md');
  fs.writeFileSync(testFile, '# Roadmap content');

  it('resolves valid paths within canonical workspace root', () => {
    const resolved = assertSafeWorkspacePath(testFile, tmpDir);
    assert.strictEqual(resolved, testFile);

    const relativeTarget = path.join('.planning', 'ROADMAP.md');
    const resolvedRelative = assertSafeWorkspacePath(relativeTarget, tmpDir);
    assert.strictEqual(resolvedRelative, testFile);
  });

  it('rejects relative path traversal attempting to escape root', () => {
    assert.throws(
      () => assertSafeWorkspacePath('../../etc/passwd', tmpDir),
      (err: any) => {
        return err instanceof PathTraversalError && err.code === 'ERR_PATH_TRAVERSAL';
      }
    );

    assert.throws(
      () => assertSafeWorkspacePath(path.join(tmpDir, '..', 'outside.txt'), tmpDir),
      (err: any) => {
        return err instanceof PathTraversalError && err.code === 'ERR_PATH_TRAVERSAL';
      }
    );
  });

  it('rejects symlinks pointing outside the workspace boundary', () => {
    const outsideDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-outside-test-')));
    const outsideFile = path.join(outsideDir, 'secret.txt');
    fs.writeFileSync(outsideFile, 'secret data');

    const symlinkPath = path.join(planningDir, 'symlink-outside.txt');
    try {
      fs.symlinkSync(outsideFile, symlinkPath, 'file');
      assert.throws(
        () => assertSafeWorkspacePath(symlinkPath, tmpDir),
        (err: any) => {
          return err instanceof PathTraversalError && err.code === 'ERR_PATH_TRAVERSAL';
        }
      );
    } catch (e: any) {
      // In Windows without developer mode/admin rights, symlink creation might fail with EPERM.
      // If symlink cannot be created due to OS permission, verify non-existent target or error.
      if (e.code !== 'EPERM') {
        throw e;
      }
    }
  });
});
