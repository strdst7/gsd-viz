import { z } from 'zod';
import { ProjectSnapshotSchema } from '../types.js';

// ==========================================
// Git Planning Time-Travel & Timeline Schemas (Phase 44 / TIME-02, TIME-06)
// ==========================================

export const TimelineStateTypeSchema = z.enum([
  'COMMITTED_HISTORICAL',
  'COMMITTED_HEAD',
  'DIRTY_WORKING_TREE',
]);
export type TimelineStateType = z.infer<typeof TimelineStateTypeSchema>;

export const TimelineCommitItemSchema = z.object({
  hash: z.string(),
  shortHash: z.string(),
  author: z.string(),
  date: z.string(),
  subject: z.string(),
  stateType: TimelineStateTypeSchema,
  filesChanged: z.array(z.string()).default([]),
  phaseRef: z.string().optional(),
});
export type TimelineCommitItem = z.infer<typeof TimelineCommitItemSchema>;

export const EntityDiffStatusSchema = z.enum([
  'added',
  'modified',
  'removed',
  'unchanged',
]);
export type EntityDiffStatus = z.infer<typeof EntityDiffStatusSchema>;

export const PlanDiffDeltaSchema = z.object({
  planId: z.string(),
  phaseNumber: z.number().or(z.string()),
  status: EntityDiffStatusSchema,
  statusBefore: z.string().optional(),
  statusAfter: z.string().optional(),
  tasksAdded: z.number().default(0),
  tasksCompleted: z.number().default(0),
  details: z.string().optional(),
});
export type PlanDiffDelta = z.infer<typeof PlanDiffDeltaSchema>;

export const PhaseDiffDeltaSchema = z.object({
  phaseNumber: z.number().or(z.string()),
  phaseName: z.string(),
  status: EntityDiffStatusSchema,
  statusBefore: z.string().optional(),
  statusAfter: z.string().optional(),
  plans: z.array(PlanDiffDeltaSchema).default([]),
});
export type PhaseDiffDelta = z.infer<typeof PhaseDiffDeltaSchema>;

export const RequirementDiffTransitionSchema = z.enum([
  'added',
  'completed',
  'regressed',
  'unchanged',
  'removed',
]);
export type RequirementDiffTransition = z.infer<typeof RequirementDiffTransitionSchema>;

export const RequirementDiffDeltaSchema = z.object({
  id: z.string(),
  title: z.string(),
  statusBefore: z.string().optional(),
  statusAfter: z.string().optional(),
  transition: RequirementDiffTransitionSchema,
});
export type RequirementDiffDelta = z.infer<typeof RequirementDiffDeltaSchema>;

export const TimelineSummaryMetricsSchema = z.object({
  changedPlanCount: z.number().default(0),
  addedTaskCount: z.number().default(0),
  completedTaskCount: z.number().default(0),
  requirementTransitionsCount: z.number().default(0),
  phasesAdded: z.number().default(0),
  phasesModified: z.number().default(0),
  phasesRemoved: z.number().default(0),
});
export type TimelineSummaryMetrics = z.infer<typeof TimelineSummaryMetricsSchema>;

export const TimelineDiffResultSchema = z.object({
  fromCommit: z.string(),
  toCommit: z.string(),
  fromStateType: TimelineStateTypeSchema,
  toStateType: TimelineStateTypeSchema,
  phases: z.array(PhaseDiffDeltaSchema).default([]),
  requirements: z.array(RequirementDiffDeltaSchema).default([]),
  summary: TimelineSummaryMetricsSchema,
  timestamp: z.string(),
});
export type TimelineDiffResult = z.infer<typeof TimelineDiffResultSchema>;

export const TimelineSnapshotResponseSchema = z.object({
  commit: TimelineCommitItemSchema,
  snapshot: ProjectSnapshotSchema,
  cached: z.boolean(),
});
export type TimelineSnapshotResponse = z.infer<typeof TimelineSnapshotResponseSchema>;

export const TimelineCommitsResponseSchema = z.object({
  commits: z.array(TimelineCommitItemSchema),
  hasWorkingTreeDiff: z.boolean(),
  workingTreeChangesCount: z.number(),
  totalCommits: z.number(),
  timestamp: z.string(),
});
export type TimelineCommitsResponse = z.infer<typeof TimelineCommitsResponseSchema>;
