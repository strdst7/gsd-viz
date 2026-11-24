import React, { useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import {
  type ThemeGeometryType,
  getThemeGeometry,
} from './theme-types.ts';
import {
  PolygonTab,
  ChamferCard,
  MechanicalToggle,
  HudFrame,
  CadCrosshairs,
  DiagnosticCallout,
} from '../ui/morph/index.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  X,
  Sparkles,
  Layers,
  Compass,
  Cpu,
  Activity,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

export interface GeometryPreviewStationProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export const GeometryPreviewStation: React.FC<GeometryPreviewStationProps> = ({
  isOpen,
  onClose,
  className = '',
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const currentStoreGeometry = getThemeGeometry(activeTheme);
  const [selectedGeometry, setSelectedGeometry] = useState<ThemeGeometryType>(currentStoreGeometry);

  // Interactive local states for testing
  const [activeTab, setActiveTab] = useState<string>('telemetry');
  const [mainPower, setMainPower] = useState<boolean>(true);
  const [auxRelay, setAuxRelay] = useState<boolean>(false);
  const [caliperLock, setCaliperLock] = useState<boolean>(true);
  const [activeLed, setActiveLed] = useState<'emerald' | 'amber' | 'ruby'>('emerald');

  if (!isOpen) return null;

  const geometries: Array<{ id: ThemeGeometryType; label: string; desc: string }> = [
    { id: 'standard', label: 'Standard', desc: 'Soft rounded corners & clean bounding cards' },
    { id: 'chamfered', label: 'Chamfered', desc: '45° polygon cuts & twin-layer continuous borders' },
    { id: 'technical', label: 'Technical', desc: 'Precision square corners & monospace HUD brackets' },
    { id: 'cad', label: 'Blueprint CAD', desc: 'Drafting crosshairs, dimension ticks & 24px grid' },
  ];

  const handleSelectGeometry = (geo: ThemeGeometryType) => {
    playTelemetrySound('nav');
    setSelectedGeometry(geo);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-station-title"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in select-none"
    >
      <div className="relative w-full max-w-4xl flex flex-col max-h-[90vh] text-[var(--text-primary)] shadow-2xl">
        {/* Decoupled Background Visual Shell */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <ChamferCard
            cutSize={12}
            corner="bottom-right"
            geometry={selectedGeometry}
            className="w-full h-full border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          />
        </div>

        {/* Foreground Content Container */}
        <div className="relative z-10 flex flex-col flex-1 overflow-hidden" data-geometry={selectedGeometry}>
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <h2 id="preview-station-title" className="text-base font-bold tracking-tight font-mono">
                  GEOMETRY // PREVIEW STATION
                </h2>
                <p className="text-xs text-[var(--text-muted)] font-mono">
                  Interactive morphological testbench & live physical primitives inspection
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="hidden sm:flex items-center space-x-1 px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-muted)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="uppercase font-semibold">Active: {selectedGeometry}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  onClose();
                }}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-all cursor-pointer"
                aria-label="Close Preview Station"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Profile Switcher Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                  1. Morphological Geometry Profile
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Switches CSS tokens & dynamic root polygon properties
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {geometries.map((geo) => {
                  const isSelected = selectedGeometry === geo.id;
                  return (
                    <button
                      key={geo.id}
                      type="button"
                      onClick={() => handleSelectGeometry(geo.id)}
                      className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold font-mono">
                        <span className={isSelected ? 'text-[var(--accent-primary)]' : ''}>
                          {geo.label}
                        </span>
                        {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)] mt-1 line-clamp-2">
                        {geo.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primitive Showcase 1: Asymmetric Cut Tabs (PolygonTab) */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                2. Non-Rectangular Polygon Tabs (PolygonTab)
              </span>
              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/30 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <PolygonTab
                    active={activeTab === 'overview'}
                    geometry={selectedGeometry}
                    badge="SYS"
                    cutSize={8}
                    onClick={() => setActiveTab('overview')}
                  >
                    <span>Overview</span>
                  </PolygonTab>
                  <PolygonTab
                    active={activeTab === 'telemetry'}
                    geometry={selectedGeometry}
                    badge="LIVE"
                    cutSize={8}
                    onClick={() => setActiveTab('telemetry')}
                  >
                    <span>Telemetry</span>
                  </PolygonTab>
                  <PolygonTab
                    active={activeTab === 'calipers'}
                    geometry={selectedGeometry}
                    badge="CAD"
                    cutSize={8}
                    onClick={() => setActiveTab('calipers')}
                  >
                    <span>Calipers</span>
                  </PolygonTab>
                  <PolygonTab
                    active={activeTab === 'diagnostics'}
                    geometry={selectedGeometry}
                    cutSize={8}
                    onClick={() => setActiveTab('diagnostics')}
                  >
                    <span>Diagnostics</span>
                  </PolygonTab>
                </div>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  Tabs adapt cut angles under Chamfered geometry, precision square edges under Technical/CAD, and rounded pills under Standard.
                </p>
              </div>
            </div>

            {/* Primitive Showcase 2: Skeuomorphic 3D Mechanical Rocker Switches (MechanicalToggle) */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                3. Skeuomorphic 3D Mechanical Rocker Toggles (MechanicalToggle)
              </span>
              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/30 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase text-[var(--text-muted)] block">
                    Main Bus Power (MD / Emerald LED)
                  </span>
                  <MechanicalToggle
                    size="md"
                    checked={mainPower}
                    onChange={setMainPower}
                    label="Main Bus Power"
                    leftLabel="OFF"
                    rightLabel="PWR ON"
                    ledColor="emerald"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase text-[var(--text-muted)] block">
                    Aux Relay Latch (SM / Amber LED)
                  </span>
                  <MechanicalToggle
                    size="sm"
                    checked={auxRelay}
                    onChange={setAuxRelay}
                    label="Aux Relay"
                    leftLabel="STBY"
                    rightLabel="LATCH"
                    ledColor="amber"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase text-[var(--text-muted)] block">
                    Calipers Lock (SM / Ruby LED)
                  </span>
                  <MechanicalToggle
                    size="sm"
                    checked={caliperLock}
                    onChange={setCaliperLock}
                    label="Calipers Lock"
                    leftLabel="FREE"
                    rightLabel="LOCK"
                    ledColor="ruby"
                  />
                </div>
              </div>
            </div>

            {/* Primitive Showcase 3: Continuous Border Chamfer Cards (ChamferCard) */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                4. Continuous Border Chamfer Cards (ChamferCard)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ChamferCard
                  geometry={selectedGeometry}
                  corner="bottom-right"
                  cutSize={12}
                  className="p-4 border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[var(--text-muted)] uppercase">Vessel HUD</span>
                    <span className="text-emerald-500 font-bold">100% OK</span>
                  </div>
                  <h4 className="text-sm font-bold">Single Chamfer</h4>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Bottom-right cut with crisp 1px nested inset border.
                  </p>
                </ChamferCard>

                <ChamferCard
                  geometry={selectedGeometry}
                  corner="both"
                  cutSize={10}
                  className="p-4 border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[var(--text-muted)] uppercase">Telemetry</span>
                    <span className="text-cyan-500 font-bold">4.2ms</span>
                  </div>
                  <h4 className="text-sm font-bold">Dual Chamfer</h4>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Opposing angled polygon cutouts without SVG blurriness.
                  </p>
                </ChamferCard>

                <ChamferCard
                  geometry={selectedGeometry}
                  corner="bottom-right"
                  hazard={true}
                  cutSize={10}
                  className="p-4 border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-rose-500 uppercase font-bold">Warning</span>
                    <span className="text-rose-400 font-mono">CODE:0x9A</span>
                  </div>
                  <h4 className="text-sm font-bold">Hazard Stripe</h4>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Diagonal caution stripes across the top chamfer border.
                  </p>
                </ChamferCard>
              </div>
            </div>

            {/* Primitive Showcase 4: HUD Framing, CAD Crosshairs & Callouts */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                5. HUD Framing, Crosshairs & Diagnostic Callouts
              </span>
              <div className="relative p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/20 min-h-[160px] flex items-center justify-center overflow-hidden">
                {/* CAD Crosshairs background overlay */}
                <CadCrosshairs className="absolute inset-0 opacity-40 pointer-events-none" />

                {/* HudFrame corner bracket enclosure */}
                <HudFrame
                  variant="corner-brackets"
                  label="HUD FRAME 01"
                  telemetry="COORDS: 42.8N, 71.2W"
                  showTicks={true}
                  className="relative z-10 p-6 bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] max-w-sm w-full"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      SUBSYSTEM STATUS: NOMINAL
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Precision corner brackets (┌ ┘) and dimension ticks.
                    </p>
                  </div>
                </HudFrame>

                {/* Floating Diagnostic Callout */}
                <div className="hidden sm:block absolute right-8 top-4 z-20">
                  <DiagnosticCallout
                    label="BUS LOAD"
                    register="0x7F2A"
                    status="nominal"
                    direction="bottom-right"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)] flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
            <span>WCAG 2.2 Target Size & Contrast Compliant</span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-md bg-[var(--accent-primary)] hover:opacity-90 text-white font-bold transition-all cursor-pointer"
            >
              Done Testing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
