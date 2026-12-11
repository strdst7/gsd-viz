import { z } from 'zod';

// ==========================================
// Milestone & Phase Domain Schemas
// ==========================================

export const StatusSchema = z.enum([
  'planned',
  'in-progress',
  'completed',
  'blocked',
  'pending'
]);
export type Status = z.infer<typeof StatusSchema>;

export const TaskSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  type: z.enum(['auto', 'checkpoint', 'tracer']).default('auto'),
  files: z.array(z.string()).default([]),
  status: StatusSchema.default('pending'),
  action: z.string().optional(),
  verify: z.string().optional(),
  done: z.string().optional(),
});
export type Task = z.infer<typeof TaskSchema>;

export const PlanSchema = z.object({
  id: z.string(),
  phase: z.string(),
  plan: z.number().or(z.string()),
  wave: z.number().default(1),
  depends_on: z.array(z.string()).default([]),
  requirements: z.array(z.string()).default([]),
  files_modified: z.array(z.string()).default([]),
  tasks: z.array(TaskSchema).default([]),
  status: StatusSchema.default('planned'),
  objective: z.string().optional(),
});
export type Plan = z.infer<typeof PlanSchema>;

export const PhaseSchema = z.object({
  number: z.number().or(z.string()),
  name: z.string(),
  slug: z.string(),
  status: StatusSchema.default('planned'),
  goal: z.string().optional(),
  requirements: z.array(z.string()).default([]),
  plans: z.array(PlanSchema).default([]),
});
export type Phase = z.infer<typeof PhaseSchema>;

export const MilestoneSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string().optional(),
  status: StatusSchema.default('planned'),
  phases: z.array(PhaseSchema).default([]),
});
export type Milestone = z.infer<typeof MilestoneSchema>;

export const RequirementSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: StatusSchema.default('pending'),
  phase: z.string().optional(),
  category: z.string().optional(),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const ProjectMetricsSchema = z.object({
  totalPhases: z.number().default(0),
  completedPhases: z.number().default(0),
  totalPlans: z.number().default(0),
  completedPlans: z.number().default(0),
  totalRequirements: z.number().default(0),
  completedRequirements: z.number().default(0),
  percentComplete: z.number().default(0),
});
export type ProjectMetrics = z.infer<typeof ProjectMetricsSchema>;

export const ProjectStateSchema = z.object({
  activePhase: z.string().nullable().default(null),
  activePlan: z.string().nullable().default(null),
  milestone: z.string().optional(),
  milestone_name: z.string().optional(),
  currentPosition: z.string().optional(),
  decisions: z.array(z.string()).default([]),
  blockers: z.array(z.string()).default([]),
  metrics: ProjectMetricsSchema.default({}),
});
export type ProjectState = z.infer<typeof ProjectStateSchema>;

export const ProjectSnapshotSchema = z.object({
  workspaceRoot: z.string(),
  projectName: z.string(),
  milestones: z.array(MilestoneSchema).default([]),
  phases: z.array(PhaseSchema).default([]),
  requirements: z.array(RequirementSchema).default([]),
  state: ProjectStateSchema,
  lastUpdated: z.string(),
});
export type ProjectSnapshot = z.infer<typeof ProjectSnapshotSchema>;

// ==========================================
// Anomaly & Alert Domain Schemas (Phase 6)
// ==========================================

export const EdgeTypeSchema = z.enum(['BLOCKS', 'REFERENCES']);
export type EdgeType = z.infer<typeof EdgeTypeSchema>;

export const DependencyEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  type: EdgeTypeSchema,
});
export type DependencyEdge = z.infer<typeof DependencyEdgeSchema>;

export const AlertSeveritySchema = z.enum(['info', 'warning', 'critical']);
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;

export const AnomalyTypeSchema = z.enum([
  'circular_dependency',
  'unmapped_requirement',
  'missing_dependency',
  'bottleneck',
  'milestone_drift',
]);
export type AnomalyType = z.infer<typeof AnomalyTypeSchema>;

export const AnomalySchema = z.object({
  id: z.string(),
  type: AnomalyTypeSchema,
  severity: AlertSeveritySchema,
  title: z.string(),
  description: z.string(),
  affectedNodes: z.array(z.string()),
  cyclePath: z.array(z.string()).optional(),
  timestamp: z.string(),
});
export type Anomaly = z.infer<typeof AnomalySchema>;

export const BottleneckMetricSchema = z.object({
  nodeId: z.string(),
  score: z.number(),
  normalizedScore: z.number(),
  dependentCount: z.number(),
});
export type BottleneckMetric = z.infer<typeof BottleneckMetricSchema>;

export const ConsolidatedAlertSchema = z.object({
  fingerprint: z.string(),
  type: AnomalyTypeSchema,
  severity: AlertSeveritySchema,
  title: z.string(),
  message: z.string(),
  count: z.number().default(1),
  affectedNodes: z.array(z.string()),
  firstSeen: z.string(),
  lastSeen: z.string(),
});
export type ConsolidatedAlert = z.infer<typeof ConsolidatedAlertSchema>;
// ==========================================
// Collaboration Domain Schemas (Phase 7)
// ==========================================

export const CommentEntityTypeSchema = z.enum(['plan', 'task', 'requirement', 'doc']);
export type CommentEntityType = z.infer<typeof CommentEntityTypeSchema>;

export const CommentSchema = z.object({
  id: z.string().uuid(),
  entity_type: CommentEntityTypeSchema,
  entity_id: z.string(),
  author: z.string(),
  avatar: z.string().optional(),
  content: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  parent_id: z.string().uuid().nullable().optional(),
});
export type Comment = z.infer<typeof CommentSchema>;

export const CreateCommentInputSchema = z.object({
  id: z.string().uuid().optional(),
  entity_type: CommentEntityTypeSchema,
  entity_id: z.string(),
  author: z.string(),
  avatar: z.string().optional(),
  content: z.string(),
  parent_id: z.string().uuid().nullable().optional(),
});
export type CreateCommentInput = z.infer<typeof CreateCommentInputSchema>;

export const AnchorTypeSchema = z.enum(['node', 'heading', 'fingerprint', 'line', 'orphan']);
export type AnchorType = z.infer<typeof AnchorTypeSchema>;

export const AnnotationSchema = z.object({
  id: z.string().uuid(),
  file_path: z.string(),
  anchor_type: AnchorTypeSchema,
  anchor_target: z.string(),
  anchor_offset: z.number().optional(),
  text: z.string(),
  author: z.string(),
  created_at: z.string(),
});
export type Annotation = z.infer<typeof AnnotationSchema>;

export const CreateAnnotationInputSchema = z.object({
  id: z.string().uuid().optional(),
  file_path: z.string(),
  anchor_type: AnchorTypeSchema,
  anchor_target: z.string(),
  anchor_offset: z.number().optional(),
  text: z.string(),
  author: z.string(),
});
export type CreateAnnotationInput = z.infer<typeof CreateAnnotationInputSchema>;

export const MentionSchema = z.object({
  id: z.string().uuid(),
  comment_id: z.string().uuid(),
  username: z.string(),
  acknowledged: z.boolean().default(false),
});
export type Mention = z.infer<typeof MentionSchema>;

export const MentionWithCommentSchema = MentionSchema.extend({
  comment: CommentSchema.optional(),
});
export type MentionWithComment = z.infer<typeof MentionWithCommentSchema>;

export const CoordinateViewTypeSchema = z.enum(['2d_dag', 'kanban', '3d_space']);
export type CoordinateViewType = z.infer<typeof CoordinateViewTypeSchema>;

export const CustomCoordinateSchema = z.object({
  node_id: z.string(),
  view_type: CoordinateViewTypeSchema,
  x: z.number(),
  y: z.number(),
  updated_at: z.string(),
});
export type CustomCoordinate = z.infer<typeof CustomCoordinateSchema>;

// ==========================================
// Project Hub Domain Re-exports (Phase 12)
// ==========================================
export * from './types/project-hub.js';

// ==========================================
// Agent Run Telemetry Domain Re-exports (Phase 46)
// ==========================================
export * from './types/telemetry.js';


