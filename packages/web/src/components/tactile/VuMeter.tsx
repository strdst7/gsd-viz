import React, { useState, useEffect } from 'react';

export interface VuMeterProps {
  /** Value from 0 to 100 */
  value: number;
  /** Primary label, e.g. 'CH-1 MASTER' or 'TELEMETRY' */
  label?: string;
  /** Subtitle scale text, e.g. 'VU -20 TO +3 dB' */
  sublabel?: string;
  /** Enable simulated analog needle ballistics and slight jitter */
  animated?: boolean;
  /** Gauge width in px or CSS units (default 240) */
  width?: number | string;
  /** Gauge height in px or CSS units (default 130) */
  height?: number | string;
  className?: string;
}

export function computeNeedleAngle(value: number): number {
  const clamped = Math.max(0, Math.min(100, value));
  return -45 + (clamped / 100) * 90;
}

export const VuMeter: React.FC<VuMeterProps> = ({
  value,
  label = 'ANALOG VU',
  sublabel = '-20 TO +3 dB',
  animated = false,
  width = 240,
  height = 130,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const baseAngle = computeNeedleAngle(clamped);
  const [jitter, setJitter] = useState(0);

  useEffect(() => {
    if (!animated) {
      setJitter(0);
      return;
    }

    let frameId: number;
    let t = 0;
    const update = () => {
      t += 0.08;
      // Ballistic micro-oscillation
      const bounce = Math.sin(t * 3.5) * 1.2 + Math.cos(t * 7.2) * 0.6;
      setJitter(bounce);
      frameId = requestAnimationFrame(update);
    };
    frameId = requestAnimationFrame(update);

    return () => cancelAnimationFrame(frameId);
  }, [animated]);

  const currentAngle = Math.max(-46, Math.min(46, baseAngle + jitter));
  const isPeak = clamped >= 85;

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`inline-flex flex-col items-center select-none rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-md relative overflow-hidden ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    >
      {/* Gauge Face Plate Background with Ambient Glow */}
      <div className="absolute inset-2 rounded border border-[var(--border-subtle)]/60 bg-gradient-to-b from-amber-500/5 via-[var(--bg-canvas)] to-[var(--bg-surface)] shadow-inner pointer-events-none" />

      {/* Top Header Strip: Label + Peak LED */}
      <div className="w-full flex items-center justify-between z-10 px-1 text-[9px] font-mono tracking-widest uppercase">
        <span className="font-bold text-[var(--text-muted)] truncate max-w-[140px]">{label}</span>
        <div className="flex items-center space-x-1.5 shrink-0">
          <span className="text-[8px] text-[var(--text-muted)] opacity-70">PEAK</span>
          <div
            className={`w-2 h-2 rounded-full transition-all duration-75 ${
              isPeak
                ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e] opacity-100 scale-110'
                : 'bg-rose-950/60 opacity-40'
            }`}
          />
        </div>
      </div>

      {/* Meter Dial & Needle SVG */}
      <div className="flex-1 w-full relative z-10 flex items-center justify-center">
        <svg
          viewBox="0 0 200 100"
          className="w-full h-full overflow-visible"
        >
          {/* Calibrated Scale Arc */}
          <path
            d="M 30,85 A 90,90 0 0,1 170,85"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-[var(--border-subtle)]"
          />

          {/* Overload Red Zone Arc (0 to +3 dB) */}
          <path
            d="M 135,30 A 90,90 0 0,1 170,85"
            fill="none"
            stroke="#f43f5e"
            strokeWidth="2.5"
            strokeDasharray="2 1"
          />

          {/* Scale Markings & Text */}
          <text x="32" y="78" className="text-[7px] font-mono fill-[var(--text-muted)]" textAnchor="middle">-20</text>
          <text x="56" y="52" className="text-[7px] font-mono fill-[var(--text-muted)]" textAnchor="middle">-10</text>
          <text x="82" y="38" className="text-[7px] font-mono fill-[var(--text-muted)]" textAnchor="middle">-5</text>
          <text x="100" y="34" className="text-[7px] font-mono fill-[var(--text-muted)]" textAnchor="middle">-3</text>
          <text x="135" y="38" className="text-[7px] font-mono font-bold fill-[var(--text-primary)]" textAnchor="middle">0</text>
          <text x="160" y="52" className="text-[7px] font-mono font-bold fill-rose-500" textAnchor="middle">+3</text>

          {/* Needle Pointer */}
          <g
            transform={`rotate(${currentAngle}, 100, 95)`}
            className="transition-transform duration-100 ease-out"
          >
            {/* Needle Line */}
            <line
              x1="100"
              y1="95"
              x2="100"
              y2="18"
              stroke={isPeak ? '#f43f5e' : 'var(--accent-primary)'}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Needle Tip Indicator */}
            <circle
              cx="100"
              cy="18"
              r="1"
              fill={isPeak ? '#f43f5e' : 'var(--accent-primary)'}
            />
          </g>

          {/* Pivot Center Hub */}
          <circle
            cx="100"
            cy="95"
            r="8"
            className="fill-[var(--bg-surface)] stroke-[var(--border-subtle)]"
            strokeWidth="1.5"
          />
          <circle
            cx="100"
            cy="95"
            r="3"
            fill="currentColor"
            className="text-[var(--text-muted)]"
          />
        </svg>
      </div>

      {/* Bottom Subtitle Caption */}
      <div className="z-10 text-[8px] font-mono text-[var(--text-muted)] opacity-60 tracking-wider">
        {sublabel}
      </div>
    </div>
  );
};
