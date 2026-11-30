import { z } from 'zod';
import { ProjectSnapshotSchema, PhaseSchema, PlanSchema, ConsolidatedAlertSchema } from './types.js';
import { DiscoveredProjectSchema } from './types/project-hub.js';
import { AgentTurnTelemetrySchema, AgentRunSummarySchema } from './types/telemetry.js';

// ==========================================
// SSE Stream Event Domain Schemas
// ==========================================

export const StreamEventTypeSchema = z.enum([
  'STATE_SNAPSHOT',
  'PHASE_UPDATED',
  'PLAN_UPDATED',
  'FILE_CHANGED',
  'HEARTBEAT',
  'alerts:consolidated',
  'ALERTS_CONSOLIDATED',
  'comment:added',
  'comment:deleted',
  'annotation:created',
  'annotation:deleted',
  'mention:created',
  'project:switched',
  'TELEMETRY_CHUNK_RECEIVED',
  'TELEMETRY_RUN_COMPLETED',
]);
export type StreamEventType = z.infer<typeof StreamEventTypeSchema>;

export const FileActionSchema = z.enum(['add', 'change', 'unlink']);
export type FileAction = z.infer<typeof FileActionSchema>;

export const FileChangedPayloadSchema = z.object({
  filePath: z.string(),
  action: FileActionSchema,
  sectionHashes: z.record(z.string()).optional(),
});
export type FileChangedPayload = z.infer<typeof FileChangedPayloadSchema>;

export const ConsolidatedAlertsPayloadSchema = z.object({
  alerts: z.array(ConsolidatedAlertSchema),
});
export type ConsolidatedAlertsPayload = z.infer<typeof ConsolidatedAlertsPayloadSchema>;

export const ProjectSwitchedPayloadSchema = z.object({
  project: DiscoveredProjectSchema,
});
export type ProjectSwitchedPayload = z.infer<typeof ProjectSwitchedPayloadSchema>;

export const TelemetryChunkPayloadSchema = z.object({
  runId: z.string(),
  turn: AgentTurnTelemetrySchema,
  isComplete: z.boolean(),
});
export type TelemetryChunkPayload = z.infer<typeof TelemetryChunkPayloadSchema>;

export const TelemetryRunCompletedPayloadSchema = z.object({
  runId: z.string(),
  summary: AgentRunSummarySchema,
});
export type TelemetryRunCompletedPayload = z.infer<typeof TelemetryRunCompletedPayloadSchema>;

export const StreamEventPayloadMap = {
  STATE_SNAPSHOT: ProjectSnapshotSchema,
  PHASE_UPDATED: PhaseSchema,
  PLAN_UPDATED: PlanSchema,
  FILE_CHANGED: FileChangedPayloadSchema,
  HEARTBEAT: z.object({
    timestamp: z.string(),
  }),
  'alerts:consolidated': ConsolidatedAlertsPayloadSchema,
  ALERTS_CONSOLIDATED: ConsolidatedAlertsPayloadSchema,
  'project:switched': ProjectSwitchedPayloadSchema,
  TELEMETRY_CHUNK_RECEIVED: TelemetryChunkPayloadSchema,
  TELEMETRY_RUN_COMPLETED: TelemetryRunCompletedPayloadSchema,
};

export const StreamEventSchema = z.object({
  id: z.number().int().positive(),
  type: StreamEventTypeSchema,
  timestamp: z.string(),
  data: z.unknown(),
});
export type StreamEvent<T = unknown> = {
  id: number;
  type: StreamEventType;
  timestamp: string;
  data: T;
};
