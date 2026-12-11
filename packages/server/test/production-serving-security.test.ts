import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createServer } from '../src/server.js';
import { scrubSecrets } from '../src/security/secret-scrubber.js';

describe('Production Serving & Security Hardening (DEPLOY-01)', () => {
  let tempDir: string;
  let distDir: string;
  let workspaceDir: string;

  before(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gsd-viz-deploy-test-'));
    workspaceDir = path.join(tempDir, 'workspace');
    distDir = path.join(tempDir, 'dist');

    await fs.mkdir(workspaceDir, { recursive: true });
    await fs.mkdir(path.join(workspaceDir, '.planning'), { recursive: true });
    await fs.mkdir(path.join(distDir, 'assets'), { recursive: true });

    // Dummy index.html and client asset
    await fs.writeFile(
      path.join(distDir, 'index.html'),
      '<!DOCTYPE html><html><head><title>GSD Viz App</title></head><body><div id="root">App</div></body></html>'
    );
    await fs.writeFile(
      path.join(distDir, 'assets', 'main.js'),
      'console.log("vite bundle loaded");'
    );

    // Markdown file containing secrets for content-api testing
    await fs.writeFile(
      path.join(workspaceDir, '.planning', 'CONFIG.md'),
      `# Project Configuration
aws_key: "AKIAIOSFODNN7EXAMPLE"
github_token: 'ghp_111122223333444455556666777788889999'
openai_api_key: "sk-abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUV"
admin_password = 'SuperSecretPassword123!'
auth_header: Bearer my-secret-jwt-token-string-12345

\`\`\`
-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA0Y12345fakekeydata
-----END RSA PRIVATE KEY-----
\`\`\`

Normal non-sensitive markdown content continues here.
`
    );
  });

  after(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('production serving and SPA fallback', () => {
    it('serves static assets and falls back to index.html for client routes', async () => {
      const { server } = await createServer({
        workspaceRoot: workspaceDir,
        staticClientPath: distDir,
        enableStaticServe: true,
        enableWatcher: false,
      });

      try {
        // GET / should serve index.html
        const rootRes = await server.inject({
          method: 'GET',
          url: '/',
        });
        assert.equal(rootRes.statusCode, 200);
        assert.match(rootRes.headers['content-type'] || '', /text\/html/);
        assert.ok(rootRes.body.includes('GSD Viz App'));

        // GET /assets/main.js should serve the exact static asset
        const assetRes = await server.inject({
          method: 'GET',
          url: '/assets/main.js',
        });
        assert.equal(assetRes.statusCode, 200);
        assert.ok(assetRes.body.includes('vite bundle loaded'));

        // GET client SPA routes (e.g. /milestones/1 or /phases/3) should fallback to index.html
        const spaRouteRes = await server.inject({
          method: 'GET',
          url: '/milestones/1',
        });
        assert.equal(spaRouteRes.statusCode, 200);
        assert.match(spaRouteRes.headers['content-type'] || '', /text\/html/);
        assert.ok(spaRouteRes.body.includes('GSD Viz App'));

        // API routes should NOT fall back to index.html, non-existent API routes should return 404 JSON
        const api404Res = await server.inject({
          method: 'GET',
          url: '/api/non-existent-endpoint',
        });
        assert.equal(api404Res.statusCode, 404);
        const json = JSON.parse(api404Res.body);
        assert.equal(json.error, 'Not Found');

        // Existing API endpoint should return JSON
        const healthRes = await server.inject({
          method: 'GET',
          url: '/api/health',
        });
        assert.equal(healthRes.statusCode, 200);
        assert.equal(JSON.parse(healthRes.body).status, 'ok');
      } finally {
        await server.close();
      }
    });
  });

  describe('secret scrubbing and content sanitization', () => {
    it('scrubSecrets cleans credentials and preserves harmless markdown', () => {
      const sample = `
# Title
AWS: AKIA1234567890ABCDEF
Github: ghp_123456789012345678901234567890123456
OpenAI: sk-123456789012345678901234567890123456789012345678
Config: secret_key = "my-secret-key-value"
Config 2: password: 'super-hard-password'
Auth: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature

-----BEGIN OPENSSH PRIVATE KEY-----
b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAABlwAAAAdzc2gtcn
-----END OPENSSH PRIVATE KEY-----

Safe text: This is safe content with a key concept and secret recipe.
`;

      const scrubbed = scrubSecrets(sample);

      assert.ok(!scrubbed.includes('AKIA1234567890ABCDEF'), 'AWS key not scrubbed');
      assert.ok(!scrubbed.includes('ghp_123456789012345678901234567890123456'), 'GitHub PAT not scrubbed');
      assert.ok(!scrubbed.includes('sk-123456789012345678901234567890123456789012345678'), 'OpenAI key not scrubbed');
      assert.ok(!scrubbed.includes('my-secret-key-value'), 'Secret key not scrubbed');
      assert.ok(!scrubbed.includes('super-hard-password'), 'Password not scrubbed');
      assert.ok(!scrubbed.includes('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'), 'Bearer token payload not scrubbed');
      assert.ok(!scrubbed.includes('b3BlbnNzaC1rZXktdjE'), 'SSH private key not scrubbed');

      // Preserves harmless markdown
      assert.ok(scrubbed.includes('Safe text: This is safe content with a key concept and secret recipe.'));
    });

    it('/api/content and /api/file mask secrets before delivering content', async () => {
      const { server } = await createServer({
        workspaceRoot: workspaceDir,
        enableWatcher: false,
      });

      try {
        const res = await server.inject({
          method: 'GET',
          url: '/api/content?path=.planning/CONFIG.md',
        });

        assert.equal(res.statusCode, 200);
        const data = JSON.parse(res.body);

        assert.ok(!data.content.includes('AKIAIOSFODNN7EXAMPLE'), 'AWS key disclosed');
        assert.ok(!data.content.includes('ghp_111122223333444455556666777788889999'), 'GitHub token disclosed');
        assert.ok(!data.content.includes('SuperSecretPassword123!'), 'Password disclosed');
        assert.ok(!data.content.includes('fakekeydata'), 'Private key disclosed');
        assert.ok(!data.content.includes('my-secret-jwt-token-string-12345'), 'Bearer token disclosed');
        assert.ok(data.content.includes('Normal non-sensitive markdown content continues here.'));

        // Test alias /api/file as well
        const fileRes = await server.inject({
          method: 'GET',
          url: '/api/file?path=.planning/CONFIG.md',
        });
        assert.equal(fileRes.statusCode, 200);
        const fileData = JSON.parse(fileRes.body);
        assert.ok(!fileData.content.includes('AKIAIOSFODNN7EXAMPLE'));
      } finally {
        await server.close();
      }
    });
  });

  describe('security headers and hardened CSP', () => {
    it('applies Content-Security-Policy and OWASP security headers in production', async () => {
      const { server } = await createServer({
        workspaceRoot: workspaceDir,
        enableStaticServe: true,
        enableWatcher: false,
      });

      try {
        const res = await server.inject({
          method: 'GET',
          url: '/api/health',
        });

        assert.equal(res.statusCode, 200);
        const headers = res.headers;

        // X-Content-Type-Options: nosniff
        assert.equal(headers['x-content-type-options'], 'nosniff');

        // X-Frame-Options: DENY
        assert.equal(headers['x-frame-options'], 'DENY');

        // Content-Security-Policy
        const csp = headers['content-security-policy'];
        assert.ok(csp, 'CSP header should be present');
        assert.ok(csp.includes("default-src 'self'"), 'default-src mismatch');
        assert.ok(csp.includes("worker-src 'self' blob:"), 'worker-src mismatch');
        assert.ok(csp.includes("connect-src 'self' ws: wss:"), 'connect-src mismatch');
        assert.ok(csp.includes("script-src 'self' 'unsafe-inline'"), 'script-src mismatch');
      } finally {
        await server.close();
      }
    });
  });
});
