import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { analyticsApiRoutes } from '../src/routes/analytics-api.js';
import type { PlanningParserEngine } from '../src/parser/engine.js';
import type { ProjectSnapshot } from '@gsd-viz/shared';

describe('GET /api/analytics/alerts route integration', () => {
  const mockSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test/workspace',
    projectName: 'analytics-test',
    milestones: [
      {
        id: 'M1',
        name: 'v1.0',
        status: 'in-progress',
        phases: [],
      },
    ],
    phases: [
      {
        number: 1,
        name: 'Core Infra',
        slug: '01-core-infra',
        status: 'in-progress',
        requirements: ['REQ-01'],
        plans: [
          {
            id: '01-01',
            phase: '01',
            plan: 1,
            wave: 1,
            depends_on: [],
            requirements: ['REQ-01'],
            files_modified: [],
            tasks: [],
            status: 'completed',
          },
          {
            id: '01-02',
            phase: '01',
            plan: 2,
            wave: 2,
            depends_on: ['01-01'],
            requirements: ['REQ-01'],
            files_modified: [],
            tasks: [],
            status: 'in-progress',
          },
          {
            id: '01-03',
            phase: '01',
            plan: 3,
            wave: 3,
            depends_on: ['01-02'],
            requirements: ['REQ-01'],
            files_modified: [],
            tasks: [],
            status: 'planned',
          },
        ],
      },
    ],
    requirements: [
      {
        id: 'REQ-01',
        title: 'Core Requirement',
        status: 'in-progress',
        phase: '1',
      },
      {
        id: 'REQ-02',
        title: 'Unmapped Requirement',
        status: 'pending',
      },
    ],
    state: {
      activePhase: '1',
      activePlan: '01-02',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 1,
        completedPhases: 0,
        totalPlans: 3,
        completedPlans: 1,
        totalRequirements: 2,
        completedRequirements: 0,
        percentComplete: 33,
      },
    },
    lastUpdated: '2026-11-10T00:00:00.000Z',
  };

  const mockParserEngine = {
    parseWorkspace: async () => mockSnapshot,
  } as unknown as PlanningParserEngine;

  it('serves GET /api/analytics/alerts returning 200 OK with correct payload structure', async () => {
    const fastify = Fastify();
    await fastify.register(analyticsApiRoutes, {
      workspaceRoot: '/test/workspace',
      parserEngine: mockParserEngine,
    });

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/analytics/alerts',
    });

    assert.equal(response.statusCode, 200);
    assert.match(response.headers['content-type'] || '', /application\/json/);

    const body = JSON.parse(response.body);
    assert.ok(body.timestamp);
    assert.ok(body.summary);
    assert.equal(typeof body.summary.total, 'number');
    assert.equal(typeof body.summary.critical, 'number');
    assert.equal(typeof body.summary.warning, 'number');
    assert.equal(typeof body.summary.info, 'number');

    assert.ok(Array.isArray(body.anomalies));
    assert.ok(Array.isArray(body.bottlenecks));

    // Verify unmapped requirement REQ-02 is caught in anomalies
    const unmapped = body.anomalies.find((a: any) => a.type === 'unmapped_requirement');
    assert.ok(unmapped);
    assert.ok(unmapped.affectedNodes.includes('REQ-02'));

    // Verify 01-02 is analyzed as bottleneck (between 01-01 and 01-03)
    const bottleneck0102 = body.bottlenecks.find((b: any) => b.nodeId === '01-02');
    assert.ok(bottleneck0102);
    assert.equal(bottleneck0102.score, 1);
    assert.equal(bottleneck0102.normalizedScore, 1);

    await fastify.close();
  });

  it('serves cached response on identical snapshot hash (mitigation T-06-03)', async () => {
    const fastify = Fastify();
    await fastify.register(analyticsApiRoutes, {
      workspaceRoot: '/test/workspace',
      parserEngine: mockParserEngine,
    });

    const res1 = await fastify.inject({ method: 'GET', url: '/api/analytics/alerts' });
    const res2 = await fastify.inject({ method: 'GET', url: '/api/analytics/alerts' });

    assert.equal(res1.statusCode, 200);
    assert.equal(res2.statusCode, 200);
    assert.deepEqual(JSON.parse(res1.body), JSON.parse(res2.body));

    await fastify.close();
  });
});
