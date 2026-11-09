import { create } from 'zustand';
import type { ProjectSnapshot, Phase, Plan, Status } from '@gsd-viz/shared';
import { type AppTheme, isValidTheme } from '../components/theme/theme-types.ts';

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

const THEME_STORAGE_KEY = 'gsd-theme';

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

export function applyThemeToDOM(theme: AppTheme) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

// Hydrate DOM immediately on module load to prevent visual flicker
if (typeof window !== 'undefined') {
  applyThemeToDOM(getInitialTheme());
}

export interface ProjectStoreState {
  projectSnapshot: ProjectSnapshot | null;
  selectedPhaseId: string | null;
  selectedDocumentPath: string | null;
  isDrawerOpen: boolean;
  connectionState: ConnectionState;
  simulatedPlanStatuses: Record<string, Status>;
  activeTheme: AppTheme;

  // Actions
  setSnapshot: (snapshot: ProjectSnapshot) => void;
  updatePhase: (phase: Phase) => void;
  updatePlan: (plan: Plan) => void;
  selectPhase: (phaseId: string | null) => void;
  openDocument: (filePath: string) => void;
  closeDrawer: () => void;
  setConnectionState: (state: ConnectionState) => void;
  setSimulatedPlanStatus: (planId: string, status: Status) => void;
  resetSimulatedStatuses: () => void;
  setTheme: (theme: AppTheme) => void;
}

export const useProjectStore = create<ProjectStoreState>((set) => ({
  projectSnapshot: null,
  selectedPhaseId: null,
  selectedDocumentPath: null,
  isDrawerOpen: false,
  connectionState: 'disconnected',
  simulatedPlanStatuses: {},
  activeTheme: getInitialTheme(),

  setSnapshot: (snapshot) => {
    set((prev) => {
      // Determine default selected phase if not selected
      let selectedPhaseId = prev.selectedPhaseId;
      if (!selectedPhaseId && snapshot.phases.length > 0) {
        selectedPhaseId = snapshot.state.activePhase || snapshot.phases[0].slug || String(snapshot.phases[0].number);
      }
      return {
        projectSnapshot: snapshot,
        selectedPhaseId,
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
}));
