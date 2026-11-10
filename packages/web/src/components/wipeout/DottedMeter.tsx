import React from 'react';

export interface DottedMeterProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  height?: number | string;
  activeColor?: string;
  inactiveColor?: string;
  dotSize?: number;
  dotGap?: number;
  showPercentageText?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * DottedMeter - Wipeout AG-Racing high-density dot matrix progress gauge.
 * Sourced from `.dot-matrix` pattern in sample_themes/wipeout_enterprise_dashboard.html.
 */
export const DottedMeter: React.FC<DottedMeterProps> = ({
  value,
  max = 100,
  height = 8,
  activeColor = 'var(--wo-red, #ff001e)',
  inactiveColor = 'rgba(11, 12, 16, 0.12)',
  dotSize = 1.5,
  dotGap = 5,
  showPercentageText = false,
  className = '',
  style,
  ...restProps
}) => {
  const safeMax = max <= 0 ? 100 : max;
  const clampedValue = Math.max(0, Math.min(safeMax, Number.isFinite(value) ? value : 0));
  const percentage = Math.round((clampedValue / safeMax) * 100);

  const formattedHeight = typeof height === 'number' ? `${height}px` : height;

  const inactiveDotPattern = `radial-gradient(circle, ${inactiveColor} ${dotSize}px, transparent ${dotSize}px)`;
  const activeDotPattern = `radial-gradient(circle, ${activeColor} ${dotSize}px, transparent ${dotSize}px)`;
  const patternSize = `${dotGap}px ${dotGap}px`;

  return (
    <div
      className={`flex items-center gap-2 ${className}`.trim()}
      role="progressbar"
      aria-valuenow={clampedValue}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-label={`Progress: ${percentage}%`}
      style={style}
      {...restProps}
    >
      <div
        className="w-full relative overflow-hidden rounded-[2px]"
        style={{
          height: formattedHeight,
          backgroundImage: inactiveDotPattern,
          backgroundSize: patternSize,
        }}
      >
        <div
          className="h-full transition-all duration-150 ease-out"
          style={{
            width: `${percentage}%`,
            backgroundImage: activeDotPattern,
            backgroundSize: patternSize,
          }}
        />
      </div>
      {showPercentageText && (
        <span
          className="font-mono text-[10px] font-bold text-gray-600 shrink-0 select-none"
          style={{ minWidth: '2.5rem', textAlign: 'right' }}
        >
          {percentage}%
        </span>
      )}
    </div>
  );
};
