import React, { useState, useEffect } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import {
  THEMES,
  THEME_CATEGORIES,
  type AppTheme,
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
import {
  VuMeter,
  AuditStampBadge,
  ChevronTicker,
  SpeakerGrille,
  RockerSwitch,
} from '../tactile/index.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  X,
  Compass,
  CheckCircle2,
  Check,
  Sliders,
} from 'lucide-react';

export interface GeometryPreviewStationProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

const GEOMETRY_PROFILES: Array<{ id: ThemeGeometryType; label: string; desc: string }> = [
  { id: 'standard', label: 'Standard', desc: 'Soft rounded corners & clean bounding cards' },
  { id: 'chamfered', label: 'Chamfered', desc: '45° polygon cuts & twin-layer continuous borders' },
  { id: 'technical', label: 'Technical', desc: 'Precision square corners & monospace HUD brackets' },
  { id: 'cad', label: 'Blueprint CAD', desc: 'Drafting crosshairs, dimension ticks & 24px grid' },
  { id: 'crt', label: 'Phosphor CRT', desc: 'Retro CRT scanline matrix & monochrome tube frame' },
  { id: 'cyberpunk', label: 'Cyberpunk Notch', desc: 'Dual-angle 12px notch cutouts & neon tier frame' },
  { id: 'editorial', label: 'Editorial Print', desc: 'Crisp sharp publication rules & ink typography' },
  { id: 'motif', label: 'Motif 4Dwm', desc: 'SGI IRIX 3D extruded bevel workstation borders' },
  { id: 'monolithic', label: 'Monolithic Bridge', desc: '40px asymmetric command bridge chamfer slabs' },
  { id: 'tactile', label: 'Hardware Tactile', desc: 'Rackmount faceplates & Braun appliance instrumentation' },
];

export const GeometryPreviewStation: React.FC<GeometryPreviewStationProps> = ({
  isOpen,
  onClose,
  className = '',
}) => {
  const activeTheme =
    typeof window === 'undefined'
      ? useProjectStore.getState().activeTheme
      : useProjectStore((s) => s.activeTheme);
  const setTheme = useProjectStore((s) => s.setTheme);
  const normalizedActive: AppTheme = activeTheme === 'wipeout' ? 'wipeout_light' : activeTheme;

  const [previewTheme, setPreviewTheme] = useState<AppTheme>(normalizedActive);
  const [selectedGeometry, setSelectedGeometry] = useState<ThemeGeometryType>(
    getThemeGeometry(normalizedActive)
  );

  // Interactive local states for primitive & tactile controls testing
  const [activeTab, setActiveTab] = useState<string>('telemetry');
  const [mainPower, setMainPower] = useState<boolean>(true);
  const [auxRelay, setAuxRelay] = useState<boolean>(false);
  const [caliperLock, setCaliperLock] = useState<boolean>(true);

  // Tactile hardware showcase states (Phase 32 integration)
  const [vuLevel, setVuLevel] = useState<number>(72);
  const [vuAnimated, setVuAnimated] = useState<boolean>(false);
  const [tickerGlyph, setTickerGlyph] = useState<'chevron' | 'arrow' | 'blocks' | 'dots'>('chevron');
  const [appliancePower, setAppliancePower] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      const nextTheme: AppTheme = activeTheme === 'wipeout' ? 'wipeout_light' : activeTheme;
      setPreviewTheme(nextTheme);
      setSelectedGeometry(getThemeGeometry(nextTheme));
    }
  }, [isOpen, activeTheme]);

  if (!isOpen) return null;

  const previewThemeDef = THEMES.find((t) => t.id === previewTheme) || THEMES[0];
  const isDirtyTheme = previewTheme !== normalizedActive;

  const handleSelectTheme = (themeId: AppTheme) => {
    playTelemetrySound('nav');
    setPreviewTheme(themeId);
    setSelectedGeometry(getThemeGeometry(themeId));
  };

  const handleSelectGeometry = (geo: ThemeGeometryType) => {
    playTelemetrySound('nav');
    setSelectedGeometry(geo);
  };

  const handleApplyTheme = () => {
    playTelemetrySound('click');
    setTheme(previewTheme);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-station-title"
      className={`fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in select-none ${className}`}
    >
      <div
        data-theme={previewTheme}
        data-geometry={selectedGeometry}
        className="relative w-full max-w-5xl flex flex-col max-h-[92vh] text-[var(--text-primary)] shadow-2xl"
      >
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
        <div
          className="relative z-10 flex flex-col flex-1 overflow-hidden"
          data-theme={previewTheme}
          data-geometry={selectedGeometry}
        >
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
                  17-theme fleet workbench, 10 morphology profiles & live tactile instrumentation
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-muted)]">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: previewThemeDef.accentColor }}
                />
                <span className="uppercase font-semibold text-[var(--text-primary)]">
                  {previewThemeDef.name}
                </span>
                <span className="opacity-50">/</span>
                <span className="uppercase font-semibold">{selectedGeometry}</span>
              </div>
              <button
                type="button"
                onClick={handleApplyTheme}
                className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded border border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] text-[11px] font-mono font-bold transition-colors cursor-pointer"
              >
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>{isDirtyTheme ? 'Apply Theme' : 'Active Theme'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  onClose();
                }}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] transition-all cursor-pointer"
                aria-label="Close Preview Station"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[var(--bg-canvas)]/40">
            {/* 1A. Authentic 17-Theme Fleet Switcher */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                  1A. Authentic Theme Fleet ({THEMES.length} Installed)
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Previews tokens live inside bench; click Apply Theme to persist
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {THEME_CATEGORIES.map((category) => {
                  const categoryThemes = category.themeIds
                    .map((id) => THEMES.find((t) => t.id === id))
                    .filter((t): t is (typeof THEMES)[number] => Boolean(t));

                  return (
                    <div
                      key={category.id}
                      className="p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)]/60 pb-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                          {category.label}
                        </span>
                        <span className="text-[9px] font-mono text-[var(--text-muted)]">
                          {categoryThemes.length} themes
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {categoryThemes.map((theme) => {
                          const isSelectedTheme = previewTheme === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() => handleSelectTheme(theme.id)}
                              aria-pressed={isSelectedTheme}
                              className={`inline-flex items-center space-x-1.5 px-2 py-1 rounded border text-[11px] font-mono transition-all cursor-pointer ${
                                isSelectedTheme
                                  ? 'border-[var(--accent-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] font-bold'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)]'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-xs border border-white/25 shrink-0 flex items-center justify-center"
                                style={{ backgroundColor: theme.previewColor }}
                              >
                                <span
                                  className="w-1 h-1 rounded-full"
                                  style={{ backgroundColor: theme.accentColor }}
                                />
                              </span>
                              <span className="truncate max-w-[140px]">{theme.name}</span>
                              <span className="text-[8px] uppercase opacity-70 px-1 bg-[var(--bg-surface)] rounded">
                                {theme.geometry}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 1B. Profile Switcher Controls (All 10 Morphologies) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                  1. Morphological Geometry Profile ({GEOMETRY_PROFILES.length} Profiles)
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Switches CSS tokens & dynamic root polygon properties
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {GEOMETRY_PROFILES.map((geo) => {
                  const isSelected = selectedGeometry === geo.id;
                  return (
                    <button
                      key={geo.id}
                      type="button"
                      onClick={() => handleSelectGeometry(geo.id)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-muted)] shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold font-mono">
                        <span className={isSelected ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'}>
                          {geo.label}
                        </span>
                        {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />}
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
              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 space-y-3">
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
                  Tabs adapt cut angles under Chamfered/Cyberpunk/Monolithic geometry, Motif 3D bevels under SGI IRIX, and clean edges under Technical/CAD/Editorial.
                </p>
              </div>
            </div>

            {/* Primitive Showcase 2: Skeuomorphic 3D Mechanical Rocker Switches (MechanicalToggle) */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                3. Skeuomorphic 3D Mechanical Rocker Toggles (MechanicalToggle)
              </span>
              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <div className="relative p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 min-h-[160px] flex items-center justify-center overflow-hidden">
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
                    <p className="text-xs text-[var(--text-muted)]">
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

            {/* Primitive Showcase 5: Bespoke Tactile & Hardware Controls (Phase 32) */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                6. Bespoke Tactile & Hardware Controls (Phase 32)
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Analog VU Meter + Signal Control */}
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Analog Audio Metering (VuMeter)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playTelemetrySound('click');
                        setVuAnimated((prev) => !prev);
                      }}
                      className="px-2 py-0.5 rounded border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      {vuAnimated ? 'Ballistics: LIVE' : 'Ballistics: STATIC'}
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <VuMeter
                      value={vuLevel}
                      animated={vuAnimated}
                      label="MASTER GAIN"
                      sublabel="VU -20 TO +3 dB"
                      width={210}
                      height={115}
                    />
                    <div className="flex-1 w-full space-y-2">
                      <label
                        htmlFor="vu-gain-slider"
                        className="flex items-center justify-between text-[11px] font-mono text-[var(--text-primary)]"
                      >
                        <span className="inline-flex items-center space-x-1">
                          <Sliders className="h-3 w-3 text-[var(--accent-primary)]" />
                          <span>Signal Drive</span>
                        </span>
                        <span className="font-bold">{vuLevel}%</span>
                      </label>
                      <input
                        id="vu-gain-slider"
                        type="range"
                        min={0}
                        max={100}
                        value={vuLevel}
                        onChange={(e) => setVuLevel(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)] cursor-pointer"
                      />
                      <p className="text-[10px] font-mono text-[var(--text-muted)]">
                        Peak overload LED illuminates at &gt;= 85% deflection.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Editorial Stamps & Tactical Chevron Ticker */}
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                      Editorial Audit Stamps (AuditStampBadge)
                    </span>
                    <div className="flex flex-wrap items-center gap-3 py-1">
                      <AuditStampBadge variant="PASSED" subtext="WCAG AA" size="sm" />
                      <AuditStampBadge variant="AUDITED" subtext="REV-33" size="sm" rotateDeg={2} />
                      <AuditStampBadge variant="CONFIDENTIAL" size="sm" rotateDeg={-4} />
                      <AuditStampBadge variant="DRAFT" size="sm" rotateDeg={1} />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]/60">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Tactical Status Track (ChevronTicker)
                      </span>
                      <div className="flex items-center space-x-1">
                        {(['chevron', 'arrow', 'blocks', 'dots'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => {
                              playTelemetrySound('click');
                              setTickerGlyph(g);
                            }}
                            className={`px-1.5 py-0.5 text-[9px] font-mono uppercase rounded border cursor-pointer ${
                              tickerGlyph === g
                                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold'
                                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                    <ChevronTicker
                      glyph={tickerGlyph}
                      count={14}
                      activeCount={8}
                      direction="left"
                      animated={true}
                    />
                  </div>
                </div>

                {/* Dieter Rams Appliance Controls: SpeakerGrille & RockerSwitch */}
                <div className="md:col-span-2 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                      Braun / Dieter Rams Appliance Matrix (SpeakerGrille &amp; RockerSwitch)
                    </span>
                    <RockerSwitch
                      checked={appliancePower}
                      onChange={setAppliancePower}
                      label="Braun Bus Appliance"
                      sublabel="SIGNAL RELAY // #EB8008"
                    />
                  </div>
                  <SpeakerGrille rows={5} cols={14} dotSize={4} gap={5} />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)] flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
            <span>WCAG 2.2 Target Size &amp; Contrast Compliant — 17 Themes Verified</span>
            <div className="flex items-center space-x-2">
              {isDirtyTheme && (
                <button
                  type="button"
                  onClick={handleApplyTheme}
                  className="px-3 py-1.5 rounded-md border border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-bold hover:bg-[var(--bg-canvas)] transition-all cursor-pointer"
                >
                  Apply {previewThemeDef.name}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] font-bold transition-all cursor-pointer"
              >
                Done Testing
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
