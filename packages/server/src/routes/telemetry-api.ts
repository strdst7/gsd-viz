import type { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import {
  AgentRunSummary,
  AgentRunDetail,
  TelemetryPricingResponse,
  ModelPricingRateSchema,
  ModelPricingConfigSchema,
} from '@gsd-viz/shared';
import { TelemetryService } from '../services/telemetry-service.js';
import { telemetryPricingService, TelemetryPricingService } from '../services/telemetry-pricing.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';
import type { SSEHub } from '../streaming/sse-hub.js';

export interface TelemetryApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
  telemetryService?: TelemetryService;
  pricingService?: TelemetryPricingService;
  sseHub?: SSEHub;
}

const PutPricingBodySchema = z.object({
  rates: ModelPricingConfigSchema.optional(),
  defaultFallback: ModelPricingRateSchema.optional(),
});

const VALID_ID_REGEX = /^[a-zA-Z0-9_.-]+$/;

export const telemetryApiRoutes: FastifyPluginAsync<TelemetryApiOptions> = async (
  fastify: FastifyInstance,
  options: TelemetryApiOptions
) => {
  const { workspaceRoot, workspaceManager, sseHub } = options;

  const getActiveRoot = () =>
    workspaceManager ? workspaceManager.getWorkspaceRoot() : (workspaceRoot || process.cwd());

  const serviceCache = new Map<string, TelemetryService>();
  const pricingService = options.pricingService || telemetryPricingService;

  const getTelemetryService = (targetRoot?: string): TelemetryService => {
    if (options.telemetryService) {
      return options.telemetryService;
    }
    const root = targetRoot || getActiveRoot();
    let service = serviceCache.get(root);
    if (!service) {
      service = new TelemetryService({
        workspaceRoot: root,
        sseHub,
        pricingService,
      });
      serviceCache.set(root, service);
    }
    return service;
  };

  // Helper handler for GET runs
  const handleGetRuns = async (req: FastifyRequest, reply: FastifyReply, targetRoot?: string) => {
    const service = getTelemetryService(targetRoot);
    const query = req.query as { phase?: string; harness?: string };

    let runs = await service.discoverRuns();

    if (query.phase) {
      runs = runs.filter((r) => r.phaseRef === query.phase);
    }
    if (query.harness) {
      runs = runs.filter((r) => r.harness === query.harness);
    }

    return reply.status(200).send(runs);
  };

  // Helper handler for GET run by ID
  const handleGetRunDetail = async (req: FastifyRequest, reply: FastifyReply, targetRoot?: string) => {
    const params = req.params as { id?: string; runId?: string };
    const runId = params.id || params.runId;

    if (!runId || !VALID_ID_REGEX.test(runId)) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid run ID format',
      });
    }

    const service = getTelemetryService(targetRoot);
    const detail = await service.getRunDetail(runId);

    if (!detail) {
      return reply.status(404).send({
        error: 'Not Found',
        message: `Telemetry run '${runId}' not found`,
      });
    }

    return reply.status(200).send(detail);
  };

  // ==========================================
  // Standard Routes: /api/telemetry/*
  // ==========================================

  fastify.get('/api/telemetry/runs', async (req, reply) => {
    return handleGetRuns(req, reply);
  });

  fastify.get('/api/telemetry/runs/:id', async (req, reply) => {
    return handleGetRunDetail(req, reply);
  });

  fastify.get('/api/telemetry/pricing', async (_req, reply) => {
    const config = pricingService.getPricingConfig();
    return reply.status(200).send(config);
  });

  fastify.put('/api/telemetry/pricing', async (req, reply) => {
    const parseResult = PutPricingBodySchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid pricing parameters. Rates must be non-negative integers.',
        details: parseResult.error.issues,
      });
    }

    const { rates } = parseResult.data;
    if (rates) {
      for (const [model, rate] of Object.entries(rates)) {
        pricingService.setCustomPricing(model, rate);
      }
    }

    const updated = pricingService.getPricingConfig();
    return reply.status(200).send(updated);
  });

  // ==========================================
  // Project-scoped aliases: /api/v1/projects/:id/telemetry/*
  // ==========================================

  fastify.get('/api/v1/projects/:projectId/telemetry/runs', async (req, reply) => {
    return handleGetRuns(req, reply);
  });

  fastify.get('/api/v1/projects/:projectId/telemetry/runs/:runId', async (req, reply) => {
    return handleGetRunDetail(req, reply);
  });
};
