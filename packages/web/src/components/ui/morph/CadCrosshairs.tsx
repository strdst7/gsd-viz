import React from 'react';

export interface CadCrosshairsProps {
  size?: number; // Outer dimension in px (default 32)
  reticleRadius?: number; // Center ring radius in px (default 4)
  ticks?: boolean; // Render dimension measurement tick marks
  label?: string; // Optional telemetry coordinate label (e.g. "+00:00")
  color?: string; // Accent color override
  className?: string;
}

export const CadCrosshairs: React.FC<CadCrosshairsProps> = ({
  size = 32,
  reticleRadius = 4,
  ticks = true,
  label,
  color = 'var(--accent-primary)',
  className = '',
}) => {
  const s = Math.max(16, Math.min(128, size));
  const half = s / 2;
  const r = Math.min(reticleRadius, half - 4);

  return (
    <div
      aria-hidden="true"
      className={`inline-flex flex-col items-center select-none pointer-events-none ${className}`}
      style={{ width: `${s}px`, height: `${s}px` }}
    >
      <svg
        width={s}
        height={s}
        viewBox={`0 0 ${s} ${s}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        {/* Horizontal crosshair axis */}
        <line
          x1={0}
          y1={half}
          x2={s}
          y2={half}
          stroke={color}
          strokeWidth="1"
          strokeOpacity="0.8"
          vectorEffect="non-scaling-stroke"
        />

        {/* Vertical crosshair axis */}
        <line
          x1={half}
          y1={0}
          x2={half}
          y2={s}
          stroke={color}
          strokeWidth="1"
          strokeOpacity="0.8"
          vectorEffect="non-scaling-stroke"
        />

        {/* Center reticle circle */}
        <circle
          cx={half}
          cy={half}
          r={r}
          stroke={color}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />

        {/* Dimension ticks */}
        {ticks && (
          <>
            <line
              x1={half - 2}
              y1={half - r - 4}
              x2={half + 2}
              y2={half - r - 4}
              stroke={color}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={half - 2}
              y1={half + r + 4}
              x2={half + 2}
              y2={half + r + 4}
              stroke={color}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={half - r - 4}
              y1={half - 2}
              x2={half - r - 4}
              y2={half + 2}
              stroke={color}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={half + r + 4}
              y1={half - 2}
              x2={half + r + 4}
              y2={half + 2}
              stroke={color}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>

      {label && (
        <span
          className="font-mono text-[8px] uppercase tracking-tighter mt-0.5 whitespace-nowrap"
          style={{ color }}
        >
          {label}
        </span>
      )}
    </div>
  );
};
