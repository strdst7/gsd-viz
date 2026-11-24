import React from 'react';
import { useProjectStore } from '../../../store/project-store.ts';
import { getThemeGeometry, type ThemeGeometryType } from '../../theme/theme-types.ts';

export type ChamferCorner = 'bottom-right' | 'top-right' | 'both' | 'none';

export interface ChamferCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section' | 'button' | 'aside';
  corner?: ChamferCorner;
  cutSize?: number; // 4px to 32px
  geometry?: ThemeGeometryType;
  hazard?: boolean;
  borderWidth?: number;
  innerClassName?: string;
  children?: React.ReactNode;
}

export function computeChamferPolygon(corner: ChamferCorner, cutSize: number): string | null {
  if (corner === 'none') return null;
  const c = Math.max(4, Math.min(32, cutSize));

  switch (corner) {
    case 'bottom-right':
      return `polygon(0 0, 100% 0, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, 0 100%)`;
    case 'top-right':
      return `polygon(0 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% 100%, 0 100%)`;
    case 'both':
      return `polygon(0 ${c}px, ${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px))`;
    default:
      return null;
  }
}

export const ChamferCard: React.FC<ChamferCardProps> = ({
  as: Component = 'div',
  corner = 'bottom-right',
  cutSize = 10,
  geometry,
  hazard = false,
  borderWidth = 1,
  className = '',
  innerClassName = '',
  style = {},
  children,
  ...rest
}) => {
  const activeTheme =
    typeof window === 'undefined'
      ? useProjectStore.getState().activeTheme
      : useProjectStore((s) => s.activeTheme);
  const activeGeometry = geometry || getThemeGeometry(activeTheme);

  // In standard geometry or when corner is none, render single-layer box to minimize DOM overhead
  const isClipped = activeGeometry === 'chamfered' && corner !== 'none';
  const polygon = isClipped ? computeChamferPolygon(corner, cutSize) : null;

  if (!isClipped || !polygon) {
    return (
      <Component
        className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-primary)] transition-colors ${
          hazard ? 'border-t-4 border-t-[var(--wo-red,#ff001e)]' : ''
        } ${className}`}
        style={style}
        {...rest}
      >
        {children}
      </Component>
    );
  }

  // Twin-Layer Nested Inset Stack (REQ-PRIM-02):
  // Outer box acts as border carrier with matching polygon clip-path and padding = borderWidth
  // Inner box contains surface background with identical polygon clip-path
  const clampedCut = Math.max(4, Math.min(32, cutSize));
  const safePadRight = corner === 'bottom-right' || corner === 'top-right' || corner === 'both' ? clampedCut + 4 : 0;

  return (
    <Component
      className={`morph-card-carrier ${hazard ? 'stripe-hazard' : ''} ${className}`}
      style={{
        clipPath: polygon,
        WebkitClipPath: polygon,
        padding: `${borderWidth}px`,
        ...style,
      }}
      {...rest}
    >
      <div
        className={`morph-card-inner ${innerClassName}`}
        style={{
          clipPath: polygon,
          WebkitClipPath: polygon,
          paddingRight: safePadRight > 0 ? `${safePadRight}px` : undefined,
        }}
      >
        {children}
      </div>
    </Component>
  );
};
