import React from 'react';
import { create } from 'zustand';
import type {
  ProjectSnapshot,
  Phase,
  Plan,
  Status,
  ConsolidatedAlert,
  Comment,
  Annotation,
  CreateCommentInput,
  CreateAnnotationInput,
  MentionWithComment,
  DiscoveredProject,
  ProjectScanResult,
  TimelineCommitItem,
  TimelineCommitsResponse,
  TimelineSnapshotResponse,
  TimelineDiffResult,
} from '@gsd-viz/shared';
import { type AppTheme, isValidTheme, getThemeGeometry } from '../components/theme/theme-types.ts';
import { type UXMode, isValidUXMode } from '../components/mode/mode-types.ts';
import { playTelemetrySound } from '../components/wipeout/telemetry-sound.ts';

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

const THEME_STORAGE_KEY = 'gsd-theme';
const UX_MODE_STORAGE_KEY = 'gsd-ux-mode';
const WORKSPACE_ROOTS_STORAGE_KEY = 'gsd-workspace-roots';

function normalizePath(p: string | null | undefined): string {
  if (!p) return '';
  return p.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '');
}

export function getInitialWorkspaceRoots(): string[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(WORKSPACE_ROOTS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 10);
        }
      }
    }
  } catch {
    // Ignore localStorage access failures
  }
  return [];
}

export function saveWorkspaceRoots(roots: string[]) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(WORKSPACE_ROOTS_STORAGE_KEY, JSON.stringify(roots.slice(0, 10)));
    }
  } catch {
    // Ignore
  }
}

export function getInitialTheme(): AppTheme {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored && isValidTheme(stored)) {
        return stored;
      }
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        return 'paper';
      }
    }
  } catch {
    // Ignore localStorage access failures in restricted environments
  }
  return 'obsidian';
}

export function getInitialUXMode(): UXMode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(UX_MODE_STORAGE_KEY);
      if (stored && isValidUXMode(stored)) {
        return stored;
      }
    }
  } catch {
    // Ignore localStorage access failures in restricted environments
  }
  return 'operate';
}

export function applyThemeToDOM(theme: AppTheme) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-theme', theme);
    const geometry = getThemeGeometry(theme);
    document.documentElement.setAttribute('data-geometry', geometry);
  }
}

export function applyUXModeToDOM(mode: UXMode) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-ux-mode', mode);
  }
}

// Hydrate DOM immediately on module load to prevent visual flicker
if (typeof window !== 'undefined') {
  applyThemeToDOM(getInitialTheme());
  applyUXModeToDOM(getInitialUXMode());
}

export interface ProjectStoreState {
  projectSnapshot: ProjectSnapshot | null;
  selectedMilestoneId: string | null;
  selectedPhaseId: string | null;
  selectedDocumentPath: string | null;
  isDrawerOpen: boolean;
  connectionState: ConnectionState;
  simulatedPlanStatuses: Record<string, Status>;
  activeTheme: AppTheme;
  uxMode: UXMode;
  activeAlerts: ConsolidatedAlert[];

  // Collaboration State (Phase 7)
  commentsByEntity: Record<string, Comment[]>;
  annotationsByFile: Record<string, Annotation[]>;
  unreadMentions: MentionWithComment[];
  activeCollabPanelOpen: boolean;

  // Multi-Project Discovery & Hub State (Phase 14 / HUB-05)
  discoveredProjects: DiscoveredProject[];
  activeProjectRoot: string | null;
  isScanning: boolean;
  isSwitching: boolean;
  recentWorkspaceRoots: string[];
  isScanModalOpen: boolean;
  isExportModalOpen: boolean;

  // Minimap Navigation State (Phase 37 / THEME-02)
  showMinimap: boolean;
  toggleMinimap: () => void;
  setShowMinimap: (show: boolean) => void;

  // Temporal Time-Travel & Timeline Scrubber State (Phase 45 / TIME-01, TIME-04, D-02, D-03)
  timelineCommits: TimelineCommitItem[];
  activeCommitHash: string | null;
  historicalSnapshot: ProjectSnapshot | null;
  activeDiff: TimelineDiffResult | null;
  isScrubbing: boolean;
  isPlaying: boolean;
  playbackSpeed: number;
  timelineLoading: boolean;
  timelineError: string | null;

  // Actions
  setSnapshot: (snapshot: ProjectSnapshot) => void;
  selectMilestone: (milestoneId: string | null) => void;
  updatePhase: (phase: Phase) => void;
  updatePlan: (plan: Plan) => void;
  selectPhase: (phaseId: string | null) => void;
  openDocument: (filePath: string) => void;
  closeDrawer: () => void;
  setConnectionState: (state: ConnectionState) => void;
  setSimulatedPlanStatus: (planId: string, status: Status) => void;
  resetSimulatedStatuses: () => void;
  setTheme: (theme: AppTheme) => void;
  setUXMode: (mode: UXMode) => void;
  toggleUXMode: () => void;
  setAlerts: (alerts: ConsolidatedAlert[]) => void;
  dismissAlert: (fingerprint: string) => void;
  clearAlerts: () => void;

  // Multi-Project Discovery & Hub Actions (Phase 14 / HUB-05)
  setDiscoveredProjects: (projects: DiscoveredProject[]) => void;
  setActiveProjectRoot: (root: string | null) => void;
  setIsScanModalOpen: (open: boolean) => void;
  setIsExportModalOpen: (open: boolean) => void;
  addRecentWorkspaceRoot: (root: string) => void;
  scanWorkspace: (root?: string, depth?: number) => Promise<ProjectScanResult | null>;
  switchActiveProject: (path: string) => Promise<boolean>;
  fetchCurrentProject: () => Promise<void>;

  // Collaboration Actions (Phase 7)
  fetchComments: (entityType: string, entityId: string) => Promise<void>;
  addComment: (commentData: CreateCommentInput) => Promise<Comment | null>;
  deleteComment: (id: string, entityType: string, entityId: string) => Promise<boolean>;
  fetchAnnotations: (filePath: string) => Promise<void>;
  addAnnotation: (annotationData: CreateAnnotationInput) => Promise<Annotation | null>;
  deleteAnnotation: (id: string, filePath: string) => Promise<boolean>;
  toggleCollabPanel: (open?: boolean) => void;
  handleCollabSSEEvent: (eventType: string, data: any) => void;

  // Temporal Time-Travel Actions (Phase 45 / TIME-01, TIME-04, D-02, D-03)
  setTimelineCommits: (commits: TimelineCommitItem[]) => void;
  fetchTimelineCommits: () => Promise<void>;
  fetchTimelineDiff: (from: string, to?: string) => Promise<TimelineDiffResult | null>;
  scrubToCommit: (hash: string | null) => Promise<void>;
  stepCommit: (direction: 'prev' | 'next') => void;
  togglePlayback: () => void;
  setPlaybackSpeed: (speed: number) => void;
  setIsScrubbing: (isScrubbing: boolean) => void;
  exitTimeTravel: () => void;
}

// ==========================================
// Client-Side Snapshot LRU Cache (Phase 45 / D-03, T-45-01)
// ==========================================
const CLIENT_SNAPSHOT_CACHE_LIMIT = 50;
const clientSnapshotLruCache = new Map<string, ProjectSnapshot>();

export function getClientSnapshotCache(): Map<string, ProjectSnapshot> {
  return clientSnapshotLruCache;
}

export function clearClientSnapshotCache(): void {
  clientSnapshotLruCache.clear();
}

function getFromClientLruCache(hash: string): ProjectSnapshot | undefined {
  if (!clientSnapshotLruCache.has(hash)) return undefined;
  const snapshot = clientSnapshotLruCache.get(hash)!;
  // Promote to MRU by deleting and re-inserting
  clientSnapshotLruCache.delete(hash);
  clientSnapshotLruCache.set(hash, snapshot);
  return snapshot;
}

function addToClientLruCache(hash: string, snapshot: ProjectSnapshot): void {
  if (clientSnapshotLruCache.has(hash)) {
    clientSnapshotLruCache.delete(hash);
  } else if (clientSnapshotLruCache.size >= CLIENT_SNAPSHOT_CACHE_LIMIT) {
    const oldestKey = clientSnapshotLruCache.keys().next().value;
    if (oldestKey) {
      clientSnapshotLruCache.delete(oldestKey);
    }
  }
  clientSnapshotLruCache.set(hash, snapshot);
}

// ==========================================
// Client-Side Diff LRU Cache (Phase 45 / TIME-04, TIME-05, D-02)
// ==========================================
const CLIENT_DIFF_CACHE_LIMIT = 50;
const clientDiffLruCache = new Map<string, TimelineDiffResult>();

export function getClientDiffCache(): Map<string, TimelineDiffResult> {
  return clientDiffLruCache;
}

export function clearClientDiffCache(): void {
  clientDiffLruCache.clear();
}

function getFromClientDiffLruCache(key: string): TimelineDiffResult | undefined {
  if (!clientDiffLruCache.has(key)) return undefined;
  const diff = clientDiffLruCache.get(key)!;
  clientDiffLruCache.delete(key);
  clientDiffLruCache.set(key, diff);
  return diff;
}

function addToClientDiffLruCache(key: string, diff: TimelineDiffResult): void {
  if (clientDiffLruCache.has(key)) {
    clientDiffLruCache.delete(key);
  } else if (clientDiffLruCache.size >= CLIENT_DIFF_CACHE_LIMIT) {
    const oldestKey = clientDiffLruCache.keys().next().value;
    if (oldestKey) {
      clientDiffLruCache.delete(oldestKey);
    }
  }
  clientDiffLruCache.set(key, diff);
}

let activeSnapshotAbortController: AbortController | null = null;
let playbackTimerId: ReturnType<typeof setInterval> | null = null;

function clearPlaybackTimer(): void {
  if (playbackTimerId !== null) {
    clearInterval(playbackTimerId);
    playbackTimerId = null;
  }
}

export const useProjectStore = create<ProjectStoreState>((set, get) => ({
  projectSnapshot: null,
  selectedMilestoneId: null,
  selectedPhaseId: null,
  selectedDocumentPath: null,
  isDrawerOpen: false,
  connectionState: 'disconnected',
  simulatedPlanStatuses: {},
  activeTheme: getInitialTheme(),
  uxMode: getInitialUXMode(),
  activeAlerts: [],
  commentsByEntity: {},
  annotationsByFile: {},
  unreadMentions: [],
  activeCollabPanelOpen: false,

  // Temporal Time-Travel & Timeline Scrubber Initial State
  timelineCommits: [],
  activeCommitHash: null,
  historicalSnapshot: null,
  activeDiff: null,
  isScrubbing: false,
  isPlaying: false,
  playbackSpeed: 1.0,
  timelineLoading: false,
  timelineError: null,

  // Multi-Project Discovery & Hub State
  discoveredProjects: [],
  activeProjectRoot: null,
  isScanning: false,
  isSwitching: false,
  recentWorkspaceRoots: getInitialWorkspaceRoots(),
  isScanModalOpen: false,
  isExportModalOpen: false,

  // Minimap Navigation Defaults
  showMinimap: true,
  toggleMinimap: () => set((state) => ({ showMinimap: !state.showMinimap })),
  setShowMinimap: (show) => set({ showMinimap: show }),

  setSnapshot: (snapshot) => {
    set((prev) => {
      // Determine default selected milestone
      let selectedMilestoneId = prev.selectedMilestoneId;
      const milestones = snapshot.milestones || [];
      if (!selectedMilestoneId || !milestones.some((m) => m.id === selectedMilestoneId)) {
        // Prefer in-progress or last milestone
        const inProgress = milestones.find((m) => m.status === 'in-progress');
        selectedMilestoneId = inProgress ? inProgress.id : (milestones[milestones.length - 1]?.id || null);
      }

      // Determine active phases based on selected milestone
      const activeMilestone = milestones.find((m) => m.id === selectedMilestoneId);
      const visiblePhases = (activeMilestone && activeMilestone.phases.length > 0)
        ? activeMilestone.phases
        : snapshot.phases;

      // Determine default selected phase if not selected or not in active milestone
      let selectedPhaseId = prev.selectedPhaseId;
      const phaseExistsInVisible = visiblePhases.some(
        (p) => p.slug === selectedPhaseId || String(p.number) === selectedPhaseId || p.name === selectedPhaseId
      );

      if (!selectedPhaseId || !phaseExistsInVisible) {
        const stateActive = snapshot.state?.activePhase
          ? visiblePhases.find(
              (p) =>
                p.slug === snapshot.state.activePhase ||
                String(p.number) === snapshot.state.activePhase ||
                p.name === snapshot.state.activePhase
            )
          : null;
        const inProgress = visiblePhases.find((p) => p.status === 'in-progress');
        const withPlans = visiblePhases.find((p) => p.plans && p.plans.length > 0);
        const targetPhase = stateActive || inProgress || withPlans || visiblePhases[0];
        selectedPhaseId = targetPhase ? (targetPhase.slug || String(targetPhase.number)) : null;
      }

      return {
        projectSnapshot: snapshot,
        selectedMilestoneId,
        selectedPhaseId,
      };
    });
  },

  selectMilestone: (milestoneId) => {
    set((prev) => {
      if (!prev.projectSnapshot) return { selectedMilestoneId: milestoneId };
      const milestones = prev.projectSnapshot.milestones || [];
      const targetMilestone = milestones.find((m) => m.id === milestoneId);
      const phases = (targetMilestone && targetMilestone.phases.length > 0)
        ? targetMilestone.phases
        : prev.projectSnapshot.phases;

      const inProgress = phases.find((p) => p.status === 'in-progress');
      const withPlans = phases.find((p) => p.plans && p.plans.length > 0);
      const targetPhase = inProgress || withPlans || phases[0];
      const newSelectedPhaseId = targetPhase ? (targetPhase.slug || String(targetPhase.number)) : null;

      return {
        selectedMilestoneId: milestoneId,
        selectedPhaseId: newSelectedPhaseId,
      };
    });
  },

  updatePhase: (updatedPhase) => {
    set((prev) => {
      if (!prev.projectSnapshot) return prev;
      const phases = prev.projectSnapshot.phases.map((p) => {
        const matches =
          p.slug === updatedPhase.slug ||
          String(p.number) === String(updatedPhase.number) ||
          p.name === updatedPhase.name;
        return matches ? { ...p, ...updatedPhase } : p;
      });

      return {
        projectSnapshot: {
          ...prev.projectSnapshot,
          phases,
        },
      };
    });
  },

  updatePlan: (updatedPlan) => {
    set((prev) => {
      if (!prev.projectSnapshot) return prev;
      const phases = prev.projectSnapshot.phases.map((phase) => {
        const planPhaseNum = String(updatedPlan.phase).replace(/^0+/, '');
        const phaseNum = String(phase.number).replace(/^0+/, '');
        const matchesPhase =
          planPhaseNum === phaseNum ||
          phase.slug.includes(String(updatedPlan.phase));

        if (!matchesPhase) return phase;

        const plans = phase.plans.map((p) =>
          p.id === updatedPlan.id ? { ...p, ...updatedPlan } : p
        );

        // If plan is new to this phase, append it
        if (!plans.some((p) => p.id === updatedPlan.id)) {
          plans.push(updatedPlan);
        }

        return { ...phase, plans };
      });

      return {
        projectSnapshot: {
          ...prev.projectSnapshot,
          phases,
        },
      };
    });
  },

  selectPhase: (phaseId) => set({ selectedPhaseId: phaseId }),

  openDocument: (filePath) =>
    set({
      selectedDocumentPath: filePath,
      isDrawerOpen: true,
    }),

  closeDrawer: () =>
    set({
      isDrawerOpen: false,
      selectedDocumentPath: null,
    }),

  setConnectionState: (connectionState) => set({ connectionState }),

  setSimulatedPlanStatus: (planId, status) =>
    set((prev) => ({
      simulatedPlanStatuses: {
        ...prev.simulatedPlanStatuses,
        [planId]: status,
      },
    })),

  resetSimulatedStatuses: () =>
    set({
      simulatedPlanStatuses: {},
    }),

  setTheme: (theme) => {
    if (!isValidTheme(theme)) return;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      }
    } catch {
      // Ignore
    }
    applyThemeToDOM(theme);
    set({ activeTheme: theme });
  },

  setUXMode: (mode) => {
    if (!isValidUXMode(mode)) return;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(UX_MODE_STORAGE_KEY, mode);
      }
    } catch {
      // Ignore
    }
    applyUXModeToDOM(mode);
    set({ uxMode: mode });
  },

  toggleUXMode: () => {
    set((prev) => {
      const nextMode = prev.uxMode === 'operate' ? 'read' : 'operate';
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(UX_MODE_STORAGE_KEY, nextMode);
        }
      } catch {
        // Ignore
      }
      applyUXModeToDOM(nextMode);
      return { uxMode: nextMode };
    });
  },

  setAlerts: (alerts) => set({ activeAlerts: alerts }),

  dismissAlert: (fingerprint) =>
    set((prev) => ({
      activeAlerts: prev.activeAlerts.filter((a) => a.fingerprint !== fingerprint),
    })),

  clearAlerts: () => set({ activeAlerts: [] }),

  // Collaboration Actions
  fetchComments: async (entityType: string, entityId: string) => {
    try {
      const res = await fetch(`/api/comments?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`);
      if (!res.ok) return;
      const data: Comment[] = await res.json();
      const key = `${entityType}:${entityId}`;
      set((prev) => ({
        commentsByEntity: {
          ...prev.commentsByEntity,
          [key]: data,
        },
      }));
    } catch (err) {
      console.error('[Collab] Failed to fetch comments:', err);
    }
  },

  addComment: async (commentData: CreateCommentInput) => {
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commentData),
      });
      if (!res.ok) return null;
      const created: Comment = await res.json();
      const key = `${created.entity_type}:${created.entity_id}`;
      set((prev) => {
        const existing = prev.commentsByEntity[key] || [];
        if (existing.some((c) => c.id === created.id)) return prev;
        return {
          commentsByEntity: {
            ...prev.commentsByEntity,
            [key]: [...existing, created],
          },
        };
      });
      return created;
    } catch (err) {
      console.error('[Collab] Failed to add comment:', err);
      return null;
    }
  },

  deleteComment: async (id: string, entityType: string, entityId: string) => {
    try {
      const res = await fetch(`/api/comments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) return false;
      const key = `${entityType}:${entityId}`;
      set((prev) => ({
        commentsByEntity: {
          ...prev.commentsByEntity,
          [key]: (prev.commentsByEntity[key] || []).filter((c) => c.id !== id),
        },
      }));
      return true;
    } catch (err) {
      console.error('[Collab] Failed to delete comment:', err);
      return false;
    }
  },

  fetchAnnotations: async (filePath: string) => {
    try {
      const res = await fetch(`/api/annotations?filePath=${encodeURIComponent(filePath)}`);
      if (!res.ok) return;
      const data: Annotation[] = await res.json();
      set((prev) => ({
        annotationsByFile: {
          ...prev.annotationsByFile,
          [filePath]: data,
        },
      }));
    } catch (err) {
      console.error('[Collab] Failed to fetch annotations:', err);
    }
  },

  addAnnotation: async (annotationData: CreateAnnotationInput) => {
    try {
      const res = await fetch('/api/annotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(annotationData),
      });
      if (!res.ok) return null;
      const created: Annotation = await res.json();
      const filePath = created.file_path;
      set((prev) => {
        const existing = prev.annotationsByFile[filePath] || [];
        if (existing.some((a) => a.id === created.id)) return prev;
        return {
          annotationsByFile: {
            ...prev.annotationsByFile,
            [filePath]: [...existing, created],
          },
        };
      });
      return created;
    } catch (err) {
      console.error('[Collab] Failed to add annotation:', err);
      return null;
    }
  },

  deleteAnnotation: async (id: string, filePath: string) => {
    try {
      const res = await fetch(`/api/annotations/${encodeURIComponent(id)}?filePath=${encodeURIComponent(filePath)}`, {
        method: 'DELETE',
      });
      if (!res.ok) return false;
      set((prev) => ({
        annotationsByFile: {
          ...prev.annotationsByFile,
          [filePath]: (prev.annotationsByFile[filePath] || []).filter((a) => a.id !== id),
        },
      }));
      return true;
    } catch (err) {
      console.error('[Collab] Failed to delete annotation:', err);
      return false;
    }
  },

  toggleCollabPanel: (open?: boolean) => {
    set((prev) => ({
      activeCollabPanelOpen: typeof open === 'boolean' ? open : !prev.activeCollabPanelOpen,
    }));
  },

  handleCollabSSEEvent: (eventType: string, data: any) => {
    if (!data) return;

    if (eventType === 'comment:added') {
      const comment = data as Comment;
      const key = `${comment.entity_type}:${comment.entity_id}`;
      set((prev) => {
        const list = prev.commentsByEntity[key] || [];
        const index = list.findIndex((c) => c.id === comment.id);
        const updated = index >= 0
          ? list.map((c, i) => (i === index ? comment : c))
          : [...list, comment];
        return {
          commentsByEntity: {
            ...prev.commentsByEntity,
            [key]: updated,
          },
        };
      });
    } else if (eventType === 'comment:deleted') {
      const { id, entityType, entityId } = data as { id: string; entityType?: string; entityId?: string };
      set((prev) => {
        if (entityType && entityId) {
          const key = `${entityType}:${entityId}`;
          return {
            commentsByEntity: {
              ...prev.commentsByEntity,
              [key]: (prev.commentsByEntity[key] || []).filter((c) => c.id !== id),
            },
          };
        }
        // If entityType/entityId not specified, filter across all entities
        const newComments: Record<string, Comment[]> = {};
        for (const [k, v] of Object.entries(prev.commentsByEntity)) {
          newComments[k] = v.filter((c) => c.id !== id);
        }
        return { commentsByEntity: newComments };
      });
    } else if (eventType === 'annotation:created') {
      const ann = data as Annotation;
      const filePath = ann.file_path;
      set((prev) => {
        const list = prev.annotationsByFile[filePath] || [];
        const index = list.findIndex((a) => a.id === ann.id);
        const updated = index >= 0
          ? list.map((a, i) => (i === index ? ann : a))
          : [...list, ann];
        return {
          annotationsByFile: {
            ...prev.annotationsByFile,
            [filePath]: updated,
          },
        };
      });
    } else if (eventType === 'annotation:deleted') {
      const { id, filePath } = data as { id: string; filePath?: string };
      set((prev) => {
        if (filePath) {
          return {
            annotationsByFile: {
              ...prev.annotationsByFile,
              [filePath]: (prev.annotationsByFile[filePath] || []).filter((a) => a.id !== id),
            },
          };
        }
        const newAnnotations: Record<string, Annotation[]> = {};
        for (const [k, v] of Object.entries(prev.annotationsByFile)) {
          newAnnotations[k] = v.filter((a) => a.id !== id);
        }
        return { annotationsByFile: newAnnotations };
      });
    } else if (eventType === 'mention:created') {
      const mention = data as MentionWithComment;
      set((prev) => ({
        unreadMentions: prev.unreadMentions.some((m) => m.id === mention.id)
          ? prev.unreadMentions
          : [...prev.unreadMentions, mention],
      }));
    }
  },

  // Multi-Project Discovery & Hub Actions (HUB-05)
  setDiscoveredProjects: (projects) => set({ discoveredProjects: projects }),

  setActiveProjectRoot: (root) => set({ activeProjectRoot: root }),

  setIsScanModalOpen: (open) => set({ isScanModalOpen: open }),
  setIsExportModalOpen: (open) => set({ isExportModalOpen: open }),

  addRecentWorkspaceRoot: (root) => {
    if (!root || !root.trim()) return;
    const trimmed = root.trim();
    set((prev) => {
      const filtered = prev.recentWorkspaceRoots.filter(
        (r) => normalizePath(r) !== normalizePath(trimmed)
      );
      const updated = [trimmed, ...filtered].slice(0, 10);
      saveWorkspaceRoots(updated);
      return { recentWorkspaceRoots: updated };
    });
  },

  scanWorkspace: async (root?: string, depth?: number) => {
    set({ isScanning: true });
    try {
      const params = new URLSearchParams();
      if (root && root.trim()) {
        params.append('root', root.trim());
      }
      if (typeof depth === 'number' && depth >= 1) {
        params.append('depth', String(depth));
      }

      const queryString = params.toString();
      const url = `/api/projects/scan${queryString ? `?${queryString}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        console.error('[ProjectHub] Scan request failed with status:', res.status);
        return null;
      }

      const scanResult: ProjectScanResult = await res.json();
      set((prev) => {
        const discovered = scanResult.projects || [];
        const scanRoot = scanResult.root || root?.trim();
        let updatedRoots = prev.recentWorkspaceRoots;
        if (scanRoot) {
          const filtered = prev.recentWorkspaceRoots.filter(
            (r) => normalizePath(r) !== normalizePath(scanRoot)
          );
          updatedRoots = [scanRoot, ...filtered].slice(0, 10);
          saveWorkspaceRoots(updatedRoots);
        }

        return {
          discoveredProjects: discovered,
          recentWorkspaceRoots: updatedRoots,
        };
      });

      return scanResult;
    } catch (err) {
      console.error('[ProjectHub] Failed to scan workspace:', err);
      return null;
    } finally {
      set({ isScanning: false });
    }
  },

  switchActiveProject: async (targetPath: string) => {
    if (!targetPath || !targetPath.trim()) return false;
    set({ isSwitching: true });
    try {
      const res = await fetch('/api/projects/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetPath.trim() }),
      });

      if (!res.ok) {
        console.error('[ProjectHub] Switch request failed with status:', res.status);
        set({ isSwitching: false });
        return false;
      }

      const data = await res.json();
      const newActiveRoot = data.project?.path || targetPath.trim();
      
      // Update active root
      set({ activeProjectRoot: newActiveRoot });

      // Immediately fetch new snapshot and reset phase/milestone selection
      try {
        const snapRes = await fetch('/api/project');
        if (snapRes.ok) {
          const freshSnapshot: ProjectSnapshot = await snapRes.json();
          const firstPhase = freshSnapshot.phases?.[0];
          const firstMilestone = freshSnapshot.milestones?.[0];
          set({
            projectSnapshot: freshSnapshot,
            selectedPhaseId: firstPhase ? firstPhase.slug || String(firstPhase.number) : null,
            selectedMilestoneId: firstMilestone ? firstMilestone.id : null,
            selectedDocumentPath: null,
            isDrawerOpen: false,
          });
        }
      } catch (err) {
        console.warn('[ProjectHub] Failed to immediately re-fetch project snapshot after switch:', err);
      }

      // Also refresh current project metadata in background
      useProjectStore.getState().fetchCurrentProject();

      return true;
    } catch (err) {
      console.error('[ProjectHub] Failed to switch active project:', err);
      return false;
    } finally {
      set({ isSwitching: false });
    }
  },

  fetchCurrentProject: async () => {
    try {
      const res = await fetch('/api/projects/current');
      if (!res.ok) return;
      const data: DiscoveredProject = await res.json();
      if (data && data.path) {
        set((prev) => {
          const normalizedCurrent = normalizePath(data.path);
          const exists = prev.discoveredProjects.some(
            (p) => normalizePath(p.path) === normalizedCurrent
          );
          return {
            activeProjectRoot: data.path,
            discoveredProjects: exists
              ? prev.discoveredProjects
              : [data, ...prev.discoveredProjects],
          };
        });
      }
    } catch (err) {
      console.error('[ProjectHub] Failed to fetch current project:', err);
    }
  },

  // Temporal Time-Travel Actions (Phase 45 / TIME-01, TIME-04, D-02, D-03)
  setTimelineCommits: (commits: TimelineCommitItem[]) => {
    set({ timelineCommits: commits });
  },

  fetchTimelineCommits: async () => {
    set({ timelineLoading: true, timelineError: null });
    try {
      const res = await fetch('/api/timeline/commits');
      if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch timeline commits`);
      const data: TimelineCommitsResponse = await res.json();
      const rawCommits = data.commits || [];
      let commits = rawCommits;
      // Normalize to chronological order (oldest at index 0, latest at index N-1)
      if (rawCommits.length >= 2) {
        const first = rawCommits[0];
        const last = rawCommits[rawCommits.length - 1];
        if (
          first.stateType === 'DIRTY_WORKING_TREE' ||
          first.stateType === 'COMMITTED_HEAD' ||
          (first.date && last.date && new Date(first.date).getTime() > new Date(last.date).getTime())
        ) {
          commits = [...rawCommits].reverse();
        }
      }
      set({ timelineCommits: commits, timelineLoading: false });
    } catch (err: any) {
      set({
        timelineError: err.message || 'Failed to fetch timeline commits',
        timelineLoading: false,
      });
    }
  },

  fetchTimelineDiff: async (from: string, to?: string) => {
    if (!from) return null;
    const cacheKey = `${from}->${to || 'working-tree'}`;
    const cached = getFromClientDiffLruCache(cacheKey);
    if (cached) {
      if (!to || to === 'working-tree') {
        if (get().activeCommitHash === from) {
          set({ activeDiff: cached });
        }
      }
      return cached;
    }

    try {
      const url = to
        ? `/api/timeline/diff?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
        : `/api/timeline/diff?from=${encodeURIComponent(from)}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to fetch timeline diff`);
      }
      const diff: TimelineDiffResult = await res.json();
      addToClientDiffLruCache(cacheKey, diff);
      if (!to || to === 'working-tree') {
        if (get().activeCommitHash === from) {
          set({ activeDiff: diff });
        }
      }
      return diff;
    } catch (err: any) {
      return null;
    }
  },

  scrubToCommit: async (hash: string | null) => {
    if (activeSnapshotAbortController) {
      activeSnapshotAbortController.abort();
      activeSnapshotAbortController = null;
    }

    if (hash === null || hash === 'working-tree') {
      set({
        activeCommitHash: hash,
        historicalSnapshot: null,
        activeDiff: null,
        timelineLoading: false,
        timelineError: null,
      });
      playTelemetrySound('click');
      return;
    }

    // Trigger diff fetching for historical commit
    get().fetchTimelineDiff(hash);

    // Check LRU cache
    const cached = getFromClientLruCache(hash);
    if (cached) {
      set({
        activeCommitHash: hash,
        historicalSnapshot: cached,
        timelineLoading: false,
        timelineError: null,
      });
      playTelemetrySound('click');
      return;
    }

    // Cache miss: initiate fetch with abort controller
    const controller = new AbortController();
    activeSnapshotAbortController = controller;
    set({
      activeCommitHash: hash,
      timelineLoading: true,
      timelineError: null,
    });

    try {
      const res = await fetch(`/api/timeline/snapshot/${encodeURIComponent(hash)}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to fetch snapshot for ${hash}`);
      }
      const data: TimelineSnapshotResponse = await res.json();
      if (controller.signal.aborted) return;

      addToClientLruCache(hash, data.snapshot);
      set({
        historicalSnapshot: data.snapshot,
        timelineLoading: false,
        timelineError: null,
      });
      playTelemetrySound('click');
    } catch (err: any) {
      if (err.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      set({
        timelineError: err.message || 'Failed to fetch snapshot',
        timelineLoading: false,
      });
    } finally {
      if (activeSnapshotAbortController === controller) {
        activeSnapshotAbortController = null;
      }
    }
  },

  stepCommit: (direction: 'prev' | 'next') => {
    const { timelineCommits, activeCommitHash, scrubToCommit, exitTimeTravel } = get();
    if (!timelineCommits || timelineCommits.length === 0) return;

    let currentIndex = activeCommitHash === null
      ? timelineCommits.length - 1
      : timelineCommits.findIndex((c) => c.hash === activeCommitHash);

    if (currentIndex === -1) {
      currentIndex = timelineCommits.length - 1;
    }

    if (direction === 'prev') {
      const prevIndex = Math.max(0, currentIndex - 1);
      const targetCommit = timelineCommits[prevIndex];
      if (targetCommit) {
        scrubToCommit(targetCommit.hash);
      }
    } else {
      const nextIndex = currentIndex + 1;
      if (nextIndex >= timelineCommits.length) {
        exitTimeTravel();
      } else {
        const targetCommit = timelineCommits[nextIndex];
        if (targetCommit.hash === 'working-tree') {
          exitTimeTravel();
        } else {
          scrubToCommit(targetCommit.hash);
        }
      }
    }
  },

  togglePlayback: () => {
    const { isPlaying, playbackSpeed } = get();
    if (isPlaying) {
      clearPlaybackTimer();
      set({ isPlaying: false });
    } else {
      clearPlaybackTimer();
      set({ isPlaying: true });

      const intervalMs = Math.max(100, Math.round(1000 / playbackSpeed));
      playbackTimerId = setInterval(() => {
        const state = useProjectStore.getState();
        if (!state.isPlaying) {
          clearPlaybackTimer();
          return;
        }
        const commits = state.timelineCommits;
        if (!commits || commits.length === 0) {
          clearPlaybackTimer();
          set({ isPlaying: false });
          return;
        }

        const currentIdx = state.activeCommitHash === null
          ? commits.length - 1
          : commits.findIndex((c) => c.hash === state.activeCommitHash);

        if (currentIdx >= commits.length - 1) {
          clearPlaybackTimer();
          set({ isPlaying: false });
          state.exitTimeTravel();
        } else {
          state.stepCommit('next');
        }
      }, intervalMs);
    }
  },

  setPlaybackSpeed: (speed: number) => {
    set({ playbackSpeed: speed });
    const { isPlaying } = get();
    if (isPlaying) {
      clearPlaybackTimer();
      const intervalMs = Math.max(100, Math.round(1000 / speed));
      playbackTimerId = setInterval(() => {
        const state = useProjectStore.getState();
        if (!state.isPlaying) {
          clearPlaybackTimer();
          return;
        }
        const commits = state.timelineCommits;
        if (!commits || commits.length === 0) {
          clearPlaybackTimer();
          set({ isPlaying: false });
          return;
        }

        const currentIdx = state.activeCommitHash === null
          ? commits.length - 1
          : commits.findIndex((c) => c.hash === state.activeCommitHash);

        if (currentIdx >= commits.length - 1) {
          clearPlaybackTimer();
          set({ isPlaying: false });
          state.exitTimeTravel();
        } else {
          state.stepCommit('next');
        }
      }, intervalMs);
    }
  },

  setIsScrubbing: (isScrubbing: boolean) => {
    set({ isScrubbing });
  },

  exitTimeTravel: () => {
    clearPlaybackTimer();
    if (activeSnapshotAbortController) {
      activeSnapshotAbortController.abort();
      activeSnapshotAbortController = null;
    }
    set({
      activeCommitHash: null,
      historicalSnapshot: null,
      activeDiff: null,
      isPlaying: false,
      isScrubbing: false,
      timelineLoading: false,
      timelineError: null,
    });
  },
}));

// ==========================================
// Virtual Snapshot Proxy Hooks (Phase 45 / TIME-04, D-02)
// ==========================================
function isInsideReactComponent(): boolean {
  try {
    const dispatcher = (React as any)?.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.ReactCurrentDispatcher?.current;
    return dispatcher !== null && dispatcher !== undefined;
  } catch {
    return false;
  }
}

export function useActiveSnapshot(): ProjectSnapshot | null {
  if (typeof window !== 'undefined' && isInsideReactComponent()) {
    return useProjectStore((s) => s.historicalSnapshot ?? s.projectSnapshot);
  }
  const s = useProjectStore.getState();
  return s.historicalSnapshot ?? s.projectSnapshot;
}

export function useIsTimeTraveling(): boolean {
  if (typeof window !== 'undefined' && isInsideReactComponent()) {
    return useProjectStore(
      (s) => s.activeCommitHash !== null && s.activeCommitHash !== 'working-tree'
    );
  }
  const s = useProjectStore.getState();
  return s.activeCommitHash !== null && s.activeCommitHash !== 'working-tree';
}

export function useActiveCommitHash(): string | null {
  if (typeof window !== 'undefined' && isInsideReactComponent()) {
    return useProjectStore((s) => s.activeCommitHash);
  }
  return useProjectStore.getState().activeCommitHash;
}

export function useActiveDiff(): TimelineDiffResult | null {
  if (typeof window !== 'undefined' && isInsideReactComponent()) {
    return useProjectStore((s) => s.activeDiff);
  }
  return useProjectStore.getState().activeDiff;
}

