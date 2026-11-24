import { useState, useEffect } from 'react';
import { useSSE } from './hooks/use-sse.ts';
import { useProjectStore } from './store/project-store.ts';
import { MasterLayout } from './components/layout/MasterLayout.tsx';
import { CommandPalette } from './components/palette/CommandPalette.tsx';

export default function App() {
  // Initialize SSE event listener
  useSSE({ url: '/api/events', autoConnect: true });

  const setSnapshot = useProjectStore((s) => s.setSnapshot);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  // Global keyboard shortcut for Command Palette (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Initial snapshot fetch and multi-project fleet hydration on mount
  useEffect(() => {
    // 1. Fetch current active project snapshot
    fetch('/api/project')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch project');
        return res.json();
      })
      .then((data) => {
        if (data && data.phases) {
          setSnapshot(data);
        }
      })
      .catch((err) => {
        console.warn('Initial snapshot fetch failed, waiting for SSE:', err);
      });

    // 2. Fetch current project metadata and populate fleet
    useProjectStore.getState().fetchCurrentProject();

    // 3. Automatically trigger workspace scan in background if fleet is empty
    const state = useProjectStore.getState();
    if (state.discoveredProjects.length === 0) {
      state.scanWorkspace();
    }
  }, [setSnapshot]);

  // Unified master shell layout rendering across all themes
  return (
    <>
      <MasterLayout onOpenPalette={() => setIsPaletteOpen(true)} />
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
      />
    </>
  );
}
