import React from 'react';

export type DiagnosticStatus = 'nominal' | 'warning' | 'critical' | 'info';

export interface DiagnosticCalloutProps {
  label: string;
  register?: string; // Formatted register address, e.g. "0x7F2A"
  status?: DiagnosticStatus;
  direction?: 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left';
  leaderLength?: number; // Leader line length (default 24px)
  className?: string;
  children?: React.ReactNode;
}

export const DiagnosticCallout: React.FC<DiagnosticCalloutProps> = ({
  label,
  register = '0x7F2A',
  status = 'nominal',
  direction = 'top-right',
  leaderLength = 24,
  className = '',
  children,
}) => {
  const len = Math.max(12, Math.min(64, leaderLength));
  const dogleg = len / 2;

  // Status color mappings
  const statusColors = {
    nominal: {
      color: 'var(--accent-primary, #10b981)',
      bg: 'bg-emerald-950/40 border-emerald-500/50 text-emerald-400',
      pip: 'bg-emerald-400 shadow-[0_0_6px_#10b981]',
    },
    warning: {
      color: '#f59e0b',
      bg: 'bg-amber-950/40 border-amber-500/50 text-amber-400',
      pip: 'bg-amber-400 shadow-[0_0_6px_#f59e0b]',
    },
    critical: {
      color: 'var(--wo-red, #ff001e)',
      bg: 'bg-red-950/40 border-red-500/50 text-red-400',
      pip: 'bg-red-400 shadow-[0_0_6px_#ff001e]',
    },
    info: {
      color: '#06b6d4',
      bg: 'bg-cyan-950/40 border-cyan-500/50 text-cyan-400',
      pip: 'bg-cyan-400 shadow-[0_0_6px_#06b6d4]',
    },
  }[status] || {
    color: 'var(--accent-primary, #10b981)',
    bg: 'bg-emerald-950/40 border-emerald-500/50 text-emerald-400',
    pip: 'bg-emerald-400 shadow-[0_0_6px_#10b981]',
  };

  // SVG 45° dogleg path calculation
  const isRight = direction.includes('right');
  const isTop = direction.includes('top');
  const dx = isRight ? dogleg : -dogleg;
  const dy = isTop ? -dogleg : dogleg;
  const hx = isRight ? len : -len;

  const svgWidth = len + 8;
  const svgHeight = dogleg + 8;
  const startX = isRight ? 4 : svgWidth - 4;
  const startY = isTop ? svgHeight - 4 : 4;
  const midX = startX + dx;
  const midY = startY + dy;
  const endX = startX + hx;
  const endY = midY;

  return (
    <div
      role="status"
      aria-label={`Diagnostic ${label}: ${status} at ${register}`}
      className={`inline-flex items-center gap-1.5 select-none ${className}`}
    >
      {/* 45° Dogleg SVG Leader Line */}
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        fill="none"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
      >
        {/* Anchor point circle */}
        <circle
          cx={startX}
          cy={startY}
          r="2.5"
          fill={statusColors.color}
        />
        {/* Leader dogleg path */}
        <path
          d={`M ${startX} ${startY} L ${midX} ${midY} L ${endX} ${endY}`}
          stroke={statusColors.color}
          strokeWidth="1.25"
          strokeDasharray="2 1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Floating telemetry callout badge */}
      <div
        className={`px-2 py-1 rounded-[2px] border text-[10px] font-mono flex items-center gap-2 shadow-sm ${statusColors.bg}`}
      >
        <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusColors.pip}`} />
        <span className="font-bold tracking-wider uppercase">{label}</span>
        {register && (
          <span className="opacity-75 tracking-tight border-l border-current/30 pl-1.5">
            {register}
          </span>
        )}
        {children}
      </div>
    </div>
  );
};
