import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { PlanningParserEngine } from '../parser/engine.js';
import {
  buildGraphFromSnapshot,
  detectDependencyCycles,
  auditOrphansAndIntegrity,
  computeBrandesMetrics,
  identifyBottlenecks,
  calculateMilestoneDrift,
} from '../analytics/index.js';
import type { Anomaly, BottleneckMetric, ProjectSnapshot } from '@gsd-viz/shared';
import crypto from 'node:crypto';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface AnalyticsApiOptions {
  workspaceRoot?: string;
  parserEngine?: PlanningParserEngine;
  workspaceManager?: WorkspaceManager;
}

export interface AnalyticsAlertsResponse {
  timestamp: string;
  summary: {
    total: number;
    critical: number;
    warning: number;
    info: number;
  };
  anomalies: Anomaly[];
  bottlenecks: BottleneckMetric[];
}

// In-memory cache for computed analytics results keyed by snapshot hash (Mitigation T-06-03)
interface CacheEntry {
  hash: string;
  result: AnalyticsAlertsResponse;
}
let analyticsCache: CacheEntry | null = null;

export const analyticsApiRoutes: FastifyPluginAsync<AnalyticsApiOptions> = async (
  fastify: FastifyInstance,
  options: AnalyticsApiOptions
) => {
  const { workspaceRoot, workspaceManager } = options;

  const getEngine = () => {
    if (options.parserEngine) return options.parserEngine;
    const root = workspaceManager ? workspaceManager.getWorkspaceRoot() : (workspaceRoot || process.cwd());
    return new PlanningParserEngine(root);
  };

  fastify.get('/api/analytics/alerts', async (_req, reply) => {
    try {
      const engine = getEngine();
      const snapshot: ProjectSnapshot = await engine.parseWorkspace();

      // Compute hash of snapshot data for cache key
      const snapshotHash = crypto
        .createHash('sha256')
        .update(snapshot.lastUpdated + '-' + JSON.stringify(snapshot.phases.map(p => ({
          num: p.number,
          status: p.status,
          plans: p.plans.map(pl => ({ id: pl.id, status: pl.status, wave: pl.wave, deps: pl.depends_on }))
        }))))
        .digest('hex');

      if (analyticsCache && analyticsCache.hash === snapshotHash) {
        return reply
          .header('Content-Type', 'application/json; charset=utf-8')
          .send(analyticsCache.result);
      }

      // 1. Build graph representation
      const graph = buildGraphFromSnapshot(snapshot);

      // 2. Structural anomalies: Cycles and Orphan/Integrity
      const cycleAnomalies = detectDependencyCycles(graph.nodes, graph.edges);
      const orphanAnomalies = auditOrphansAndIntegrity(snapshot);

      // 3. Brandes centrality & Bottlenecks
      const centralityResult = computeBrandesMetrics(graph.nodes, graph.edges);
      const bottleneckAnomalies = identifyBottlenecks(graph.nodes, graph.edges, 0.3);

      // 4. Milestone drift
      const driftAnomalies = calculateMilestoneDrift(snapshot);

      // Combine and deduplicate anomalies
      const allAnomalies: Anomaly[] = [
        ...cycleAnomalies,
        ...orphanAnomalies,
        ...bottleneckAnomalies,
        ...driftAnomalies,
      ];

      // Summary counts
      const summary = {
        total: allAnomalies.length,
        critical: allAnomalies.filter((a) => a.severity === 'critical').length,
        warning: allAnomalies.filter((a) => a.severity === 'warning').length,
        info: allAnomalies.filter((a) => a.severity === 'info').length,
      };

      const responsePayload: AnalyticsAlertsResponse = {
        timestamp: new Date().toISOString(),
        summary,
        anomalies: allAnomalies,
        bottlenecks: centralityResult.metrics,
      };

      // Store in cache
      analyticsCache = {
        hash: snapshotHash,
        result: responsePayload,
      };

      return reply
        .header('Content-Type', 'application/json; charset=utf-8')
        .send(responsePayload);
    } catch (err: any) {
      reply.status(500).send({
        error: 'Failed to compute graph analytics and alerts',
        message: err?.message || String(err),
      });
    }
  });
};
