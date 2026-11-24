import React from 'react';
import { useProjectStore } from '../../../store/project-store.ts';
import { getThemeGeometry, type ThemeGeometryType } from '../../theme/theme-types.ts';
import { CadCrosshairs } from './CadCrosshairs.tsx';

export interface HudFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  geometry?: ThemeGeometryType;
  title?: string;
  stamp?: string; // e.g. "SYS-DIAG: 0x4F"
  label?: string;
  telemetry?: string;
  variant?: string;
  showTicks?: boolean;
  brackets?: boolean;
  crosshairs?: boolean;
  grid?: boolean;
  bracketSize?: number;
  className?: string;
  children?: React.ReactNode;
}

export const HudFrame: React.FC<HudFrameProps> = ({
  geometry,
  title,
  stamp,
  label,
  telemetry,
  variant,
  showTicks,
  brackets = true,
  crosshairs = false,
  grid = false,
  bracketSize = 8,
  className = '',
  children,
  ...rest
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const activeGeometry = geometry || getThemeGeometry(activeTheme);
  const isTechnicalOrCadOrCrt =
    activeGeometry === 'technical' || activeGeometry === 'cad' || activeGeometry === 'crt';
  const displayTitle = title || label;
  const displayStamp = stamp || telemetry;

  return (
    <div
      className={`relative bg-[var(--bg-surface)] border border-[var(--border-subtle)] transition-colors ${
        grid && activeGeometry === 'cad'
          ? 'bg-[linear-gradient(to_right,rgba(100,255,218,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(100,255,218,0.05)_1px,transparent_1px)] [background-size:24px_24px]'
          : ''
      } ${className}`}
      {...rest}
    >
      {/* Precision corner targeting brackets (┌ and ┘) */}
      {brackets && isTechnicalOrCadOrCrt && (
        <>
          <div
            aria-hidden="true"
            className="absolute -top-[1px] -left-[1px] pointer-events-none z-10"
            style={{
              width: `${bracketSize}px`,
              height: `${bracketSize}px`,
              borderTop: '2px solid var(--accent-primary)',
              borderLeft: '2px solid var(--accent-primary)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-[1px] -right-[1px] pointer-events-none z-10"
            style={{
              width: `${bracketSize}px`,
              height: `${bracketSize}px`,
              borderBottom: '2px solid var(--accent-primary)',
              borderRight: '2px solid var(--accent-primary)',
            }}
          />
        </>
      )}

      {/* Cad Crosshairs targeting reticle in corner */}
      {crosshairs && (activeGeometry === 'cad' || activeGeometry === 'technical') && (
        <div aria-hidden="true" className="absolute top-1 right-1 z-10 opacity-75">
          <CadCrosshairs size={20} ticks={false} />
        </div>
      )}

      {/* CRT scanlines raster simulation */}
      {activeGeometry === 'crt' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.12)_0px,rgba(0,0,0,0.12)_1px,transparent_1px,transparent_2px)] opacity-60 z-10"
        />
      )}

      {/* Header telemetry band */}
      {(displayTitle || displayStamp) && (
        <div className="flex items-center justify-between px-3 py-1 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 text-xs select-none">
          {displayTitle && (
            <span className="font-mono font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {displayTitle}
            </span>
          )}
          {displayStamp && (
            <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--accent-primary)] opacity-90 ml-auto">
              {displayStamp}
            </span>
          )}
        </div>
      )}

      {/* Main frame content */}
      <div className="p-3 relative z-0">{children}</div>
    </div>
  );
};
