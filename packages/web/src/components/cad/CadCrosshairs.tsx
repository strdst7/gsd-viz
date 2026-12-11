import React from 'react';

export interface CadCrosshairsProps {
  className?: string;
  size?: number;
  label?: string;
}

export const CadCrosshairs: React.FC<CadCrosshairsProps> = ({
  className = '',
  size = 12,
  label,
}) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center font-mono text-[9px] text-[var(--accent-primary)] opacity-70 ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
        className="shrink-0"
      >
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <circle cx="12" cy="12" r="3" strokeWidth="1" />
      </svg>
      {label && <span className="ml-1 tracking-tighter uppercase">{label}</span>}
    </div>
  );
};
