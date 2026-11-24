import React from 'react';
import { useProjectStore } from '../../../store/project-store.ts';
import { getThemeGeometry, type ThemeGeometryType } from '../../theme/theme-types.ts';
import { playTelemetrySound } from '../../wipeout/telemetry-sound.ts';

export interface PolygonTabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  geometry?: ThemeGeometryType;
  cutCorner?: 'top-right' | 'bottom-right';
  cutSize?: number; // 4px to 16px
  badge?: React.ReactNode;
  pip?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  sound?: boolean;
  children?: React.ReactNode;
}

export function computeTabPolygon(cutCorner: 'top-right' | 'bottom-right', cutSize: number): string {
  const c = Math.max(4, Math.min(16, cutSize));
  if (cutCorner === 'top-right') {
    return `polygon(0 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% 100%, 0 100%)`;
  }
  return `polygon(0 0, 100% 0, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, 0 100%)`;
}

export const PolygonTab: React.FC<PolygonTabProps> = ({
  active = false,
  geometry,
  cutCorner = 'top-right',
  cutSize = 8,
  badge,
  pip = true,
  icon: Icon,
  sound = true,
  disabled = false,
  className = '',
  onClick,
  children,
  ...rest
}) => {
  const activeTheme =
    typeof window === 'undefined'
      ? useProjectStore.getState().activeTheme
      : useProjectStore((s) => s.activeTheme);
  const activeGeometry = geometry || getThemeGeometry(activeTheme);
  const isChamfered = activeGeometry === 'chamfered';
  const polygon = isChamfered ? computeTabPolygon(cutCorner, cutSize) : null;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (sound) {
      playTelemetrySound('nav');
    }
    onClick?.(e);
  };

  // Invariant h-8 bounding envelope
  const baseClasses =
    'h-8 min-h-[32px] max-h-8 inline-flex items-center px-3 py-0 text-xs font-medium select-none transition-all duration-150 cursor-pointer morph-focus-ring relative';

  const stateClasses = active
    ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-sm border border-[var(--accent-primary)]'
    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)]';

  const shapeClasses = isChamfered ? 'rounded-none' : 'rounded-lg';

  return (
    <button
      role="tab"
      aria-selected={Boolean(active)}
      disabled={disabled}
      type="button"
      onClick={handleClick}
      style={polygon ? { clipPath: polygon, WebkitClipPath: polygon } : undefined}
      className={`${baseClasses} ${stateClasses} ${shapeClasses} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      {...rest}
    >
      <div className="flex items-center space-x-1.5 h-full">
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
        <span>{children}</span>

        {badge && (
          <span className="font-mono text-[9px] uppercase tracking-wider px-1 py-0.5 rounded bg-black/20 text-current opacity-80">
            {typeof badge === 'string' && !badge.startsWith('[') ? `[${badge}]` : badge}
          </span>
        )}

        {pip && active && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)] shrink-0"
          />
        )}
      </div>
    </button>
  );
};
