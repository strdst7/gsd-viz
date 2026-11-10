import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import type { SSEHub } from '../streaming/sse-hub.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';
import type { DiscoveredProject } from '@gsd-viz/shared';

describe('Dynamic Workspace Switching & Multi-Project API Integration (HUB-03)', () => {
  let testTempDir: string;
  let workspace1Dir: string;
  let workspace2Dir: string;
  let invalidDir: string;

  let serverInstance: FastifyInstance;
  let sseHub: SSEHub;
  let workspaceManager: WorkspaceManager;

  before(async () => {
    testTempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'gsd-viz-switch-test-'));

    // Create Workspace 1 (Alpha Project)
    workspace1Dir = path.join(testTempDir, 'workspace-alpha');
    const planning1 = path.join(workspace1Dir, '.planning');
    await fsp.mkdir(planning1, { recursive: true });

    await fsp.writeFile(
      path.join(planning1, 'PROJECT.md'),
      '# Alpha Autonomous System\n\n**Core Value:** Zero latency robotics navigation.\n',
      'utf8'
    );
    await fsp.writeFile(
      path.join(planning1, 'ROADMAP.md'),
      '# Roadmap: Alpha Autonomous System\n\n## Overview\nAlpha project roadmap.\n',
      'utf8'
    );
    await fsp.writeFile(
      path.join(planning1, 'STATE.md'),
      '---\nmilestone: v1.0\ncurrent_phase: 1\ncurrent_phase_name: Setup\nstatus: active\nprogress:\n  total_phases: 3\n  completed_phases: 1\n  total_plans: 5\n  completed_plans: 2\n  percent: 33\n---\n',
      'utf8'
    );

    // Create Workspace 2 (Beta Project)
    workspace2Dir = path.join(testTempDir, 'workspace-beta');
    const planning2 = path.join(workspace2Dir, '.planning');
    await fsp.mkdir(planning2, { recursive: true });

    await fsp.writeFile(
      path.join(planning2, 'PROJECT.md'),
      '# Beta Distributed Mesh\n\n**Core Value:** Resilient peer-to-peer data sync.\n',
      'utf8'
    );
    await fsp.writeFile(
      path.join(planning2, 'ROADMAP.md'),
      '# Roadmap: Beta Distributed Mesh\n\n## Overview\nBeta project roadmap.\n',
      'utf8'
    );
    await fsp.writeFile(
      path.join(planning2, 'STATE.md'),
      '---\nmilestone: v2.0\ncurrent_phase: 2\ncurrent_phase_name: Mesh Routing\nstatus: active\nprogress:\n  total_phases: 8\n  completed_phases: 4\n  total_plans: 12\n  completed_plans: 6\n  percent: 50\n---\n',
      'utf8'
    );

    // Create invalid directory (no .planning/)
    invalidDir = path.join(testTempDir, 'not-a-planning-dir');
    await fsp.mkdir(invalidDir, { recursive: true });
    await fsp.writeFile(path.join(invalidDir, 'random.txt'), 'hello world', 'utf8');

    // Spin up server with workspace 1 as initial root
    const serverObj = await createServer({
      workspaceRoot: workspace1Dir,
      enableWatcher: true,
      enableStaticServe: false,
    });

    serverInstance = serverObj.server;
    sseHub = serverObj.sseHub;
    workspaceManager = (serverObj as any).workspaceManager;
    await serverInstance.ready();
  });

  after(async () => {
    if (serverInstance) {
      await serverInstance.close();
    }
    if (testTempDir && fs.existsSync(testTempDir)) {
      await fsp.rm(testTempDir, { recursive: true, force: true });
    }
  });

  it('GET /api/projects/current returns initial active workspace metadata', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: '/api/projects/current',
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.name, 'Alpha Autonomous System');
    assert.equal(body.milestone, 'v1.0');
    assert.equal(body.progress.percent, 33);
  });

  it('GET /api/projects/scan lists both test workspaces under testTempDir', async () => {
    const res = await serverInstance.inject({
      method: 'GET',
      url: `/api/projects/scan?root=${encodeURIComponent(testTempDir)}&depth=2`,
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(body.scannedCount >= 2);
    assert.equal(body.projects.length, 2);

    const names = body.projects.map((p: DiscoveredProject) => p.name).sort();
    assert.deepEqual(names, ['Alpha Autonomous System', 'Beta Distributed Mesh']);
  });

  it('POST /api/projects/active rejects invalid, non-existent, or non-planning directories with 400', async () => {
    // 1. Missing body/empty path
    const resEmpty = await serverInstance.inject({
      method: 'POST',
      url: '/api/projects/active',
      payload: { path: '' },
    });
    assert.equal(resEmpty.statusCode, 400);

    // 2. Non-existent path
    const resNonExistent = await serverInstance.inject({
      method: 'POST',
      url: '/api/projects/active',
      payload: { path: path.join(testTempDir, 'does-not-exist') },
    });
    assert.equal(resNonExistent.statusCode, 400);

    // 3. Path exists but lacks .planning directory
    const resNoPlanning = await serverInstance.inject({
      method: 'POST',
      url: '/api/projects/active',
      payload: { path: invalidDir },
    });
    assert.equal(resNoPlanning.statusCode, 400);
  });

  it('POST /api/projects/active successfully switches workspace and updates active context', async () => {
    // Capture broadcast events
    const broadcastEvents: Array<{ type: string; payload: any }> = [];
    const origBroadcast = sseHub.broadcast.bind(sseHub);
    sseHub.broadcast = (type: any, payload: any) => {
      broadcastEvents.push({ type, payload });
      return origBroadcast(type, payload);
    };

    // Perform workspace switch to Beta Project
    const res = await serverInstance.inject({
      method: 'POST',
      url: '/api/projects/active',
      payload: { path: workspace2Dir },
    });

    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.success, true);
    assert.equal(body.project.name, 'Beta Distributed Mesh');
    assert.equal(body.project.milestone, 'v2.0');
    assert.equal(body.project.progress.percent, 50);

    // Verify WorkspaceManager state
    assert.equal(workspaceManager.getWorkspaceRoot(), path.resolve(workspace2Dir));
    const currentProj = workspaceManager.getDiscoveredProject();
    assert.equal(currentProj?.name, 'Beta Distributed Mesh');

    // Verify SSE broadcasts
    const switchedEvent = broadcastEvents.find((e) => e.type === 'project:switched');
    assert.ok(switchedEvent, 'Expected project:switched SSE event');
    assert.equal(switchedEvent.payload.project.name, 'Beta Distributed Mesh');

    const snapshotEvent = broadcastEvents.find((e) => e.type === 'STATE_SNAPSHOT');
    assert.ok(snapshotEvent, 'Expected STATE_SNAPSHOT SSE event');
    assert.equal(snapshotEvent.payload.projectName, 'Beta Distributed Mesh');

    // Verify GET /api/projects/current now returns Beta project
    const currentRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/projects/current',
    });
    assert.equal(currentRes.statusCode, 200);
    const currentBody = JSON.parse(currentRes.body);
    assert.equal(currentBody.name, 'Beta Distributed Mesh');

    // Verify GET /api/project now returns Beta project snapshot
    const projectRes = await serverInstance.inject({
      method: 'GET',
      url: '/api/project',
    });
    assert.equal(projectRes.statusCode, 200);
    const projectBody = JSON.parse(projectRes.body);
    assert.equal(projectBody.projectName, 'Beta Distributed Mesh');

    // Restore original broadcast method
    sseHub.broadcast = origBroadcast;
  });

  it('CollabDatabase isolates sidecar databases across workspace switches', async () => {
    // Current workspace is workspace 2 (Beta)
    // Add comment to Beta project
    const commentRes = await serverInstance.inject({
      method: 'POST',
      url: '/api/comments',
      payload: {
        entity_type: 'plan',
        entity_id: 'plan-mesh-01',
        author: 'engineer-alice',
        content: 'Routing mesh protocol validated.',
      },
    });
    assert.equal(commentRes.statusCode, 201);

    // Verify comment exists in Beta workspace
    const getBetaComments = await serverInstance.inject({
      method: 'GET',
      url: '/api/comments?entityType=plan&entityId=plan-mesh-01',
    });
    assert.equal(getBetaComments.statusCode, 200);
    const betaComments = JSON.parse(getBetaComments.body);
    assert.equal(betaComments.length, 1);
    assert.equal(betaComments[0].content, 'Routing mesh protocol validated.');

    // Switch back to Alpha project
    const switchBackRes = await serverInstance.inject({
      method: 'POST',
      url: '/api/projects/active',
      payload: { path: workspace1Dir },
    });
    assert.equal(switchBackRes.statusCode, 200);

    // In Alpha workspace, query same entity - should be empty (isolated database)
    const getAlphaComments = await serverInstance.inject({
      method: 'GET',
      url: '/api/comments?entityType=plan&entityId=plan-mesh-01',
    });
    assert.equal(getAlphaComments.statusCode, 200);
    const alphaComments = JSON.parse(getAlphaComments.body);
    assert.equal(alphaComments.length, 0, 'Alpha workspace must not contain Beta comments');

    // Verify Beta sidecar database file was created on disk in workspace2/.gsd-viz/
    const betaDbPath = path.join(workspace2Dir, '.gsd-viz', 'collaboration.sqlite');
    assert.ok(fs.existsSync(betaDbPath), 'Beta collaboration.sqlite must exist on disk');
  });

  it('supports consecutive rapid switches without handle leaks or watcher errors', async () => {
    for (let i = 0; i < 5; i++) {
      const target = i % 2 === 0 ? workspace2Dir : workspace1Dir;
      const expectedName = i % 2 === 0 ? 'Beta Distributed Mesh' : 'Alpha Autonomous System';

      const res = await serverInstance.inject({
        method: 'POST',
        url: '/api/projects/active',
        payload: { path: target },
      });

      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.equal(body.project.name, expectedName);
    }
  });
});
