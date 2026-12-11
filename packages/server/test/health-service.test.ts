import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { HealthService } from '../src/services/health-service.js';
import { createServer } from '../src/server.js';

describe('HealthService & Diagnostics Engine', () => {
  it('reports missing .planning directory as critical with 0 score', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-health-test-'));
    try {
      const service = new HealthService(tmpDir);
      const report = await service.getDiagnostics();
      assert.equal(report.score, 0);
      assert.equal(report.status, 'critical');
      assert.equal(report.summary.criticalCount, 1);
      assert.equal(report.issues[0].id, 'missing-planning-dir');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('audits valid .planning directory and computes high health score', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-health-valid-'));
    try {
      const planningDir = path.join(tmpDir, '.planning');
      fs.mkdirSync(planningDir);
      fs.writeFileSync(path.join(planningDir, 'PROJECT.md'), '# Test Project');
      fs.writeFileSync(path.join(planningDir, 'ROADMAP.md'), '# Test Roadmap');
      fs.writeFileSync(path.join(planningDir, 'STATE.md'), '---\nstatus: ready\n---');

      const service = new HealthService(tmpDir);
      const report = await service.getDiagnostics();
      assert.equal(report.score, 100);
      assert.equal(report.status, 'healthy');
      assert.equal(report.summary.criticalCount, 0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('detects missing core files and orphan phase directories', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-health-orphan-'));
    try {
      const planningDir = path.join(tmpDir, '.planning');
      fs.mkdirSync(planningDir);
      fs.writeFileSync(path.join(planningDir, 'PROJECT.md'), '# Test Project');
      // Intentionally missing ROADMAP.md and STATE.md
      const phasesDir = path.join(planningDir, 'phases');
      fs.mkdirSync(phasesDir);
      fs.mkdirSync(path.join(phasesDir, '99-empty-phase'));

      const service = new HealthService(tmpDir);
      const report = await service.getDiagnostics();
      assert.ok(report.score < 100);
      assert.ok(report.issues.some((i) => i.id === 'missing-roadmap.md'));
      assert.ok(report.issues.some((i) => i.id === 'empty-phase-dir-99-empty-phase'));

      // Test remediation of empty phase dir
      const remediateRes = await service.remediate('clean-empty-phase-dir', '.planning/phases/99-empty-phase');
      assert.equal(remediateRes.success, true);
      assert.equal(fs.existsSync(path.join(phasesDir, '99-empty-phase')), false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serves GET /api/health/diagnostics via fastify server', async () => {
    const { server } = await createServer({
      workspaceRoot: process.cwd(),
      enableWatcher: false,
    });

    try {
      const res = await server.inject({
        method: 'GET',
        url: '/api/health/diagnostics',
      });
      assert.equal(res.statusCode, 200);
      const payload = JSON.parse(res.payload);
      assert.ok(typeof payload.score === 'number');
      assert.ok(Array.isArray(payload.issues));
      assert.ok(payload.summary);
    } finally {
      await server.close();
    }
  });
});
