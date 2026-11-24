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

export function computeChamferPolygon(
  corner: ChamferCorner,
  cutSize: number,
  geometry?: ThemeGeometryType
): string | null {
  if (geometry === 'cyberpunk') {
    return 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))';
  }

  if (geometry === 'monolithic') {
    return 'polygon(40px 0, 100% 0, 100% calc(100% - 25px), calc(100% - 25px) 100%, 0 100%, 0 40px)';
  }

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

  // Determine clipping requirement
  const isChamfered = activeGeometry === 'chamfered' && corner !== 'none';
  const isCyberpunk = activeGeometry === 'cyberpunk';
  const isMonolithic = activeGeometry === 'monolithic';
  const isClipped = isChamfered || isCyberpunk || isMonolithic;
  const polygon = isClipped ? computeChamferPolygon(corner, cutSize, activeGeometry) : null;

  // Non-clipped rendering path
  if (!isClipped || !polygon) {
    let shapeClasses = 'rounded-lg';
    let extraBorderClasses = '';

    if (activeGeometry === 'motif') {
      shapeClasses = 'rounded-none border-t-[#7899b8] border-l-[#7899b8] border-b-[#203040] border-r-[#203040] shadow-sm';
      extraBorderClasses = 'border-2';
    } else if (
      activeGeometry === 'technical' ||
      activeGeometry === 'cad' ||
      activeGeometry === 'crt' ||
      activeGeometry === 'editorial'
    ) {
      shapeClasses = 'rounded-none';
      extraBorderClasses = 'border';
    } else if (activeGeometry === 'tactile') {
      shapeClasses = 'rounded-sm';
      extraBorderClasses = 'border';
    } else {
      extraBorderClasses = 'border';
    }

    return (
      <Component
        className={`relative bg-[var(--bg-surface)] ${extraBorderClasses} border-[var(--border-subtle)] ${shapeClasses} text-[var(--text-primary)] transition-colors ${
          hazard ? 'border-t-4 border-t-[var(--wo-red,#ff001e)]' : ''
        } ${className}`}
        style={style}
        {...rest}
      >
        {activeGeometry === 'crt' && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.12)_0px,rgba(0,0,0,0.12)_1px,transparent_1px,transparent_2px)] opacity-60 z-10"
          />
        )}
        {children}
      </Component>
    );
  }

  // Twin-Layer Nested Inset Stack (REQ-PRIM-02 & REQ-MORPH-03):
  // Safe padding configuration per geometry
  let padLeft = 0;
  let padRight = 0;

  if (isMonolithic) {
    padLeft = 44;
    padRight = 28;
  } else if (isCyberpunk) {
    padLeft = 14;
    padRight = 14;
  } else if (isChamfered) {
    const clampedCut = Math.max(4, Math.min(32, cutSize));
    padRight = corner === 'bottom-right' || corner === 'top-right' || corner === 'both' ? clampedCut + 4 : 0;
  }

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
          paddingLeft: padLeft > 0 ? `${padLeft}px` : undefined,
          paddingRight: padRight > 0 ? `${padRight}px` : undefined,
        }}
      >
        {children}
      </div>
    </Component>
  );
};
