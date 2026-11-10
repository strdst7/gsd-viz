import React from 'react';

export interface DashedProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  segments?: number;
  activeSegments?: number;
  percentage?: number;
  height?: number | string;
  activeColor?: string;
  inactiveColor?: string;
  glow?: boolean;
  skewAngle?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * DashedProgressBar - Wipeout AG-Racing segmented mechanical dash blocks.
 * Sourced from the ACCELERATION PADS / Speed Pads HUD telemetry meter in sample_themes/wipeout_enterprise_dashboard.html.
 */
export const DashedProgressBar: React.FC<DashedProgressBarProps> = ({
  segments = 10,
  activeSegments,
  percentage,
  height = 8,
  activeColor = 'var(--wo-red, #ff001e)',
  inactiveColor = 'var(--wo-light-gray, #e6e9ed)',
  glow = false,
  skewAngle = 0,
  className = '',
  style,
  ...restProps
}) => {
  const totalSegments = Math.max(1, Math.min(100, Math.floor(segments)));

  let filledCount = 0;
  if (typeof activeSegments === 'number') {
    filledCount = Math.max(0, Math.min(totalSegments, Math.floor(activeSegments)));
  } else if (typeof percentage === 'number') {
    const clampedPct = Math.max(0, Math.min(100, percentage));
    filledCount = Math.round((clampedPct / 100) * totalSegments);
  }

  const formattedHeight = typeof height === 'number' ? `${height}px` : height;
  const skewTransform = skewAngle !== 0 ? `skewX(${skewAngle}deg)` : undefined;

  return (
    <div
      className={`flex items-center space-x-1.5 w-full ${className}`.trim()}
      role="progressbar"
      aria-valuenow={filledCount}
      aria-valuemin={0}
      aria-valuemax={totalSegments}
      aria-label={`Segments: ${filledCount}/${totalSegments}`}
      style={style}
      {...restProps}
    >
      {Array.from({ length: totalSegments }).map((_, index) => {
        const isActive = index < filledCount;
        const segmentColor = isActive ? activeColor : inactiveColor;
        const segmentGlow = isActive && glow ? `0 0 8px ${activeColor}` : undefined;

        return (
          <div
            key={index}
            className="flex-1 rounded-[1px] transition-colors duration-150"
            data-active={isActive ? 'true' : 'false'}
            style={{
              height: formattedHeight,
              backgroundColor: segmentColor,
              boxShadow: segmentGlow,
              transform: skewTransform,
            }}
          />
        );
      })}
    </div>
  );
};
