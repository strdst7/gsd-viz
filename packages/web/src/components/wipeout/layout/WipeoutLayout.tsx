import React, { useState, useEffect } from 'react';
import type { ViewMode } from '../../layout/ViewModeTabs.tsx';
import { useProjectStore } from '../../../store/project-store.ts';
import { playTelemetrySound, toggleSound } from '../telemetry-sound.ts';
import { WipeoutTopBar } from './WipeoutTopBar.tsx';
import { WipeoutNavBars } from './WipeoutNavBars.tsx';
import { WipeoutLeftSidebar } from './WipeoutLeftSidebar.tsx';
import { WipeoutTelemetryCluster } from './WipeoutTelemetryCluster.tsx';
import { WipeoutVesselHud } from './WipeoutVesselHud.tsx';
import { WipeoutBottomBar } from './WipeoutBottomBar.tsx';
import { MarkdownDrawer } from '../../drawer/MarkdownDrawer.tsx';

export interface WipeoutLayoutProps {
  onOpenPalette?: () => void;
  className?: string;
}

export const WipeoutLayout: React.FC<WipeoutLayoutProps> = ({
  onOpenPalette,
  className = '',
}) => {
  const selectPhase = useProjectStore((s) => s.selectPhase);

  const [activeView, setActiveView] = useState<ViewMode>('grid');
  const [activeFilter, setActiveFilter] = useState('ALL WAVES');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [isHudOpen, setIsHudOpen] = useState(true);

  // Keyboard shortcut listener:
  // [TAB]: Toggle Right Vessel HUD
  // [/]: Open Command Palette
  // [M] / [m]: Toggle Audio
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        playTelemetrySound('click');
        setIsHudOpen((prev) => !prev);
      } else if (e.key === '/') {
        e.preventDefault();
        playTelemetrySound('click');
        if (onOpenPalette) {
          onOpenPalette();
        }
      } else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleSound();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenPalette]);

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';

  return (
    <div
      className={`flex min-h-screen w-full flex-col font-sans relative transition-colors ${
        isDark ? 'bg-[#0b0c10] text-white' : 'bg-[#f7f9fb] text-[#111]'
      } ${className}`}
      data-theme={
        activeTheme === 'wipeout_dark'
          ? 'wipeout_dark'
          : activeTheme === 'wipeout_light'
          ? 'wipeout_light'
          : 'wipeout'
      }
    >
      {/* LAY-01: Wipeout Enterprise Top Header Bar */}
      <WipeoutTopBar
        onOpenPalette={onOpenPalette}
        activeViewTitle={
          activeView === 'grid'
            ? 'GLOBAL FLEET TELEMETRY'
            : activeView === 'graph'
            ? '2D DEPENDENCY GRAPH'
            : activeView === '3d'
            ? '3D SPATIAL UNIVERSE'
            : activeView === 'macro'
            ? 'WHOLE-PROJECT MACRO DAG'
            : activeView.toUpperCase()
        }
      />

      {/* LAY-02: Chamfered Primary & Secondary Navigation Bars */}
      <WipeoutNavBars
        activeView={activeView}
        onViewChange={(view) => setActiveView(view)}
        activeFilter={activeFilter}
        onFilterChange={(filter) => setActiveFilter(filter)}
        packetCount="1,477,729"
      />

      {/* Main Viewport Workspace Region: Left Sidebar + Middle Telemetry Cluster + Pop-out Vessel HUD */}
      <div className="flex flex-1 relative max-w-[1720px] w-full mx-auto px-4 md:px-8 py-3 gap-4 items-start">
        {/* LAY-03: Left Sidebar (Enterprise Modules, Speed Class, Runtime Health) */}
        <WipeoutLeftSidebar
          onPhaseSelect={(phaseId) => {
            selectPhase(phaseId);
          }}
          className="hidden md:flex sticky top-24"
        />

        {/* LAY-04: Middle Telemetry Workspace Cluster & Specialized Canvas Views */}
        <WipeoutTelemetryCluster
          viewMode={activeView}
          selectedPlanId={selectedPlanId}
          onSelectPlan={(planId) => {
            setSelectedPlanId(planId);
            setIsHudOpen(true);
          }}
          className="flex-1 min-w-0"
        />

        {/* LAY-05: Pop-out Right Sidebar (Vessel Telemetry HUD) */}
        {isHudOpen && (
          <WipeoutVesselHud
            selectedPlanId={selectedPlanId}
            onSelectPlan={(planId) => setSelectedPlanId(planId)}
            onClose={() => setIsHudOpen(false)}
            className="hidden lg:flex sticky top-24"
          />
        )}

        {/* Global Markdown / Plan AST Drawer Overlay */}
        <MarkdownDrawer />
      </div>

      {/* LAY-06: Industrial Bottom Controller Status Bar */}
      <WipeoutBottomBar
        packetCount="1,477,729"
        latencyMs="12.4 ms"
        onSearch={onOpenPalette}
        onToggleHud={() => setIsHudOpen((prev) => !prev)}
      />
    </div>
  );
};
