import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Dockerfile & Docker Security Structure (DEPLOY-01)', () => {
  const rootDir = path.resolve(__dirname, '../../..');
  const dockerfilePath = path.join(rootDir, 'Dockerfile');
  const dockerignorePath = path.join(rootDir, '.dockerignore');

  it('Dockerfile exists and is non-empty', () => {
    assert.ok(fs.existsSync(dockerfilePath), 'Dockerfile must exist at root');
    const content = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(content.length > 50, 'Dockerfile should not be empty');
  });

  it('.dockerignore exists and excludes sensitive directories and files', () => {
    assert.ok(fs.existsSync(dockerignorePath), '.dockerignore must exist at root');
    const ignoreContent = fs.readFileSync(dockerignorePath, 'utf8');
    const patterns = ignoreContent
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));

    const requiredPatterns = ['node_modules', '.git', '.planning', '.env', 'dist', '*.db', '*.sqlite'];
    for (const req of requiredPatterns) {
      assert.ok(
        patterns.some((p) => p === req || p.startsWith(req)),
        `.dockerignore missing required pattern: ${req}`
      );
    }
  });

  it('uses node:22-bookworm-slim base image for glibc & native node:sqlite compatibility', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    const fromLines = dockerfile
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('FROM '));

    assert.ok(fromLines.length >= 3, 'Must define at least 3 stages');
    for (const fromLine of fromLines) {
      assert.ok(
        fromLine.includes('node:22-bookworm-slim'),
        `Each stage must use node:22-bookworm-slim, but found: ${fromLine}`
      );
    }
  });

  it('declares 3 multi-stage targets: deps, builder, runner', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    assert.match(dockerfile, /FROM\s+node:22-bookworm-slim\s+AS\s+deps/i);
    assert.match(dockerfile, /FROM\s+node:22-bookworm-slim\s+AS\s+builder/i);
    assert.match(dockerfile, /FROM\s+node:22-bookworm-slim\s+AS\s+runner/i);
  });

  it('enforces non-root USER node execution before CMD entrypoint', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    const userIndex = dockerfile.indexOf('USER node');
    const cmdIndex = dockerfile.indexOf('CMD ');

    assert.ok(userIndex !== -1, 'USER node must be explicitly declared');
    assert.ok(cmdIndex !== -1, 'CMD entrypoint must be declared');
    assert.ok(
      userIndex < cmdIndex,
      'USER node must precede CMD to enforce non-root runtime privilege'
    );
  });

  it('configures permissions and sandbox directories for /app and /workspace', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(
      dockerfile.includes('/workspace'),
      'Dockerfile must reference /workspace mounting point'
    );
    assert.ok(
      dockerfile.includes('.gsd-viz'),
      'Dockerfile must create /app/.gsd-viz for persistent SQLite data'
    );
    assert.ok(
      dockerfile.includes('chown') && dockerfile.includes('node:node'),
      'Dockerfile must set ownership to node:node'
    );
  });

  it('specifies EXPOSE 3001 and robust HEALTHCHECK instruction', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(dockerfile.includes('EXPOSE 3001'), 'Must expose port 3001');
    assert.ok(dockerfile.includes('HEALTHCHECK'), 'Must include HEALTHCHECK instruction');
    assert.ok(
      dockerfile.includes('/api/health'),
      'Healthcheck must target /api/health endpoint'
    );
  });

  it('sets production environment variables', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(
      dockerfile.includes('NODE_ENV=production'),
      'Must set NODE_ENV=production'
    );
    assert.ok(
      dockerfile.includes('PORT=3001'),
      'Must set PORT=3001'
    );
  });

  it('invokes production entrypoint with node packages/server/dist/index.js', () => {
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(
      dockerfile.includes('"packages/server/dist/index.js"'),
      'CMD must invoke compiled server dist entrypoint'
    );
  });
});
