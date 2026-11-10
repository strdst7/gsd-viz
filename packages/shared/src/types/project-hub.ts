import { z } from 'zod';

// ==========================================
// Multi-Project Discovery & Hub Schemas (HUB-01, HUB-02, HUB-03)
// ==========================================

export const ProjectProgressSchema = z.object({
  phases: z.number().default(0),
  completedPhases: z.number().default(0),
  plans: z.number().default(0),
  completedPlans: z.number().default(0),
  percent: z.number().default(0),
});
export type ProjectProgress = z.infer<typeof ProjectProgressSchema>;

export const DiscoveredProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  path: z.string(),
  planningPath: z.string(),
  milestone: z.string(),
  progress: ProjectProgressSchema,
  currentPhase: z.string().optional(),
  status: z.string().default('active'),
  lastActivity: z.string().optional(),
  coreValue: z.string().optional(),
});
export type DiscoveredProject = z.infer<typeof DiscoveredProjectSchema>;

export const ProjectScanResultSchema = z.object({
  root: z.string(),
  scannedCount: z.number(),
  projects: z.array(DiscoveredProjectSchema),
});
export type ProjectScanResult = z.infer<typeof ProjectScanResultSchema>;

export const ProjectSwitchRequestSchema = z.object({
  path: z.string().min(1, 'Project path is required'),
});
export type ProjectSwitchRequest = z.infer<typeof ProjectSwitchRequestSchema>;

export const ProjectSwitchResultSchema = z.object({
  success: z.boolean(),
  project: DiscoveredProjectSchema,
});
export type ProjectSwitchResult = z.infer<typeof ProjectSwitchResultSchema>;
