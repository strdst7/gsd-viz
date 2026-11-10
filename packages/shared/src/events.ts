import { z } from 'zod';
import { ProjectSnapshotSchema, PhaseSchema, PlanSchema, ConsolidatedAlertSchema } from './types.js';
import { DiscoveredProjectSchema } from './types/project-hub.js';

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
