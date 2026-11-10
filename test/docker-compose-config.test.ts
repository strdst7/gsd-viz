import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

describe('Docker Compose Configuration Validation (DEPLOY-02, DEPLOY-03)', () => {
  const composePath = path.resolve(process.cwd(), 'docker-compose.yml');
  const readmePath = path.resolve(process.cwd(), 'README.md');

  it('verifies docker-compose.yml exists and parses as valid YAML', () => {
    assert.ok(fs.existsSync(composePath), 'docker-compose.yml must exist');
    const content = fs.readFileSync(composePath, 'utf8');
    const doc = YAML.parse(content);
    assert.ok(doc && typeof doc === 'object', 'compose config must be an object');
    assert.ok(doc.services && doc.services['gsd-viz'], 'gsd-viz service must be defined');
  });

  it('enforces read-only (:ro) workspace mount for zero-mutation safety (T-09-07, DEPLOY-02)', () => {
    const content = fs.readFileSync(composePath, 'utf8');
    const doc = YAML.parse(content);
    const service = doc.services['gsd-viz'];
    const volumes: string[] = service.volumes || [];

    const workspaceMount = volumes.find(
      (v) => typeof v === 'string' && (v.includes('/workspace') || v.includes(':/workspace:ro'))
    );
    assert.ok(workspaceMount, 'Must have a volume mapping for /workspace');
    assert.ok(
      workspaceMount.endsWith(':ro'),
      `Workspace volume must strictly enforce read-only (:ro) mount. Found: ${workspaceMount}`
    );
  });

  it('persists sidecar SQLite database in named volume gsd_viz_data (T-09-08, DEPLOY-03)', () => {
    const content = fs.readFileSync(composePath, 'utf8');
    const doc = YAML.parse(content);
    const service = doc.services['gsd-viz'];
    const volumes: string[] = service.volumes || [];

    // Check service volume mount
    const dataMount = volumes.find(
      (v) => typeof v === 'string' && v.startsWith('gsd_viz_data:')
    );
    assert.ok(dataMount, 'Must mount gsd_viz_data named volume');
    assert.ok(
      dataMount.includes('/app/.gsd-viz'),
      `Named volume must mount to /app/.gsd-viz. Found: ${dataMount}`
    );

    // Check top-level volumes declaration
    assert.ok(doc.volumes && ('gsd_viz_data' in doc.volumes), 'Named volume gsd_viz_data must be declared in root volumes');
  });

  it('configures security options with no-new-privileges:true (T-09-09)', () => {
    const content = fs.readFileSync(composePath, 'utf8');
    const doc = YAML.parse(content);
    const service = doc.services['gsd-viz'];
    const secOpts: string[] = service.security_opt || [];

    assert.ok(
      secOpts.includes('no-new-privileges:true'),
      'Must configure security_opt: no-new-privileges:true'
    );
  });

  it('configures healthcheck probe on /api/health with non-zero retries', () => {
    const content = fs.readFileSync(composePath, 'utf8');
    const doc = YAML.parse(content);
    const service = doc.services['gsd-viz'];
    const healthcheck = service.healthcheck;

    assert.ok(healthcheck, 'Healthcheck must be defined');
    const testCmd = Array.isArray(healthcheck.test)
      ? healthcheck.test.join(' ')
      : String(healthcheck.test);
    assert.ok(
      testCmd.includes('/api/health'),
      `Healthcheck must test /api/health. Found: ${testCmd}`
    );
    assert.ok(healthcheck.retries > 0, 'Healthcheck retries must be > 0');
  });

  it('verifies README.md documents Docker Compose deployment instructions', () => {
    assert.ok(fs.existsSync(readmePath), 'README.md must exist');
    const content = fs.readFileSync(readmePath, 'utf8');

    assert.ok(
      content.includes('docker compose') || content.includes('docker-compose'),
      'README.md must contain docker compose commands'
    );
    assert.ok(
      content.includes('WORKSPACE_PATH') || content.includes('/workspace'),
      'README.md must document workspace mounting'
    );
    assert.ok(
      content.includes('gsd_viz_data'),
      'README.md must document gsd_viz_data volume persistence'
    );
    assert.ok(
      content.includes(':ro') || content.includes('read-only'),
      'README.md must emphasize read-only security guarantee'
    );
  });
});
