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

