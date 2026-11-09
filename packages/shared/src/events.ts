import { z } from 'zod';
import { ProjectSnapshotSchema, PhaseSchema, PlanSchema } from './types.js';

// ==========================================
// SSE Stream Event Domain Schemas
// ==========================================

export const StreamEventTypeSchema = z.enum([
  'STATE_SNAPSHOT',
  'PHASE_UPDATED',
  'PLAN_UPDATED',
  'HEARTBEAT'
]);
export type StreamEventType = z.infer<typeof StreamEventTypeSchema>;

export const StreamEventPayloadMap = {
  STATE_SNAPSHOT: ProjectSnapshotSchema,
  PHASE_UPDATED: PhaseSchema,
  PLAN_UPDATED: PlanSchema,
  HEARTBEAT: z.object({
    timestamp: z.string(),
  }),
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
