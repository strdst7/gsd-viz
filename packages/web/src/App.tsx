import { useState, useEffect } from 'react';
import { useSSE } from './hooks/use-sse.ts';
import { useProjectStore } from './store/project-store.ts';
import { Header } from './components/layout/Header.tsx';
import { Sidebar } from './components/layout/Sidebar.tsx';
import { PhaseDashboard } from './components/dashboard/PhaseDashboard.tsx';
import { MarkdownDrawer } from './components/drawer/MarkdownDrawer.tsx';
import { CommandPalette } from './components/palette/CommandPalette.tsx';
import { WipeoutLayout } from './components/wipeout/index.ts';

export default function App() {
  // Initialize SSE event listener
  useSSE({ url: '/api/events', autoConnect: true });

  const setSnapshot = useProjectStore((s) => s.setSnapshot);
  const activeTheme = useProjectStore((s) => s.activeTheme);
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

  // Initial snapshot fetch on mount for immediate hydration
  useEffect(() => {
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
  }, [setSnapshot]);

  // When activeTheme is 'wipeout', render the authentic Wipeout Enterprise Telemetry HUD Shell
  if (activeTheme === 'wipeout') {
    return (
      <>
        <WipeoutLayout onOpenPalette={() => setIsPaletteOpen(true)} />
        <CommandPalette
          isOpen={isPaletteOpen}
          onClose={() => setIsPaletteOpen(false)}
        />
      </>
    );
  }

  // Standard multi-theme layout shell (Obsidian, Paper, Cyberpunk, Forest, Neon Tokyo)
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans transition-colors duration-150">
      <Header onOpenPalette={() => setIsPaletteOpen(true)} />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
          <PhaseDashboard />
        </main>
        <MarkdownDrawer />
      </div>
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
      />
    </div>
  );
}
