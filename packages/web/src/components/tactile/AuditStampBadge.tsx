import React from 'react';

export type AuditStampVariant = 'PASSED' | 'AUDITED' | 'CONFIDENTIAL' | 'DRAFT' | 'CUSTOM';

export interface AuditStampBadgeProps {
  /** Preset status variant */
  variant?: AuditStampVariant;
  /** Primary label override */
  text?: string;
  /** Forensic subtext (e.g. 'ARCHIVE CERTIFIED' or date) */
  subtext?: string;
  /** Stamp rotation in degrees (default: -3) */
  rotateDeg?: number;
  /** Size scale (sm, md, lg) */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const PRESET_STYLES: Record<
  Exclude<AuditStampVariant, 'CUSTOM'>,
  { label: string; colorClass: string; borderClass: string }
> = {
  PASSED: {
    label: 'PASSED',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    borderClass: 'border-emerald-700 dark:border-emerald-500',
  },
  AUDITED: {
    label: 'AUDITED',
    colorClass: 'text-sky-700 dark:text-sky-400',
    borderClass: 'border-sky-700 dark:border-sky-500',
  },
  CONFIDENTIAL: {
    label: 'CONFIDENTIAL',
    colorClass: 'text-rose-700 dark:text-rose-400',
    borderClass: 'border-rose-700 dark:border-rose-500',
  },
  DRAFT: {
    label: 'DRAFT',
    colorClass: 'text-slate-600 dark:text-slate-400',
    borderClass: 'border-slate-600 dark:border-slate-500',
  },
};

const SIZE_CONFIGS = {
  sm: {
    container: 'px-2 py-0.5 border-2 text-[10px]',
    sub: 'text-[7px]',
  },
  md: {
    container: 'px-3 py-1 border-[3px] text-xs',
    sub: 'text-[8px]',
  },
  lg: {
    container: 'px-4 py-1.5 border-4 text-sm',
    sub: 'text-[9px]',
  },
};

export const AuditStampBadge: React.FC<AuditStampBadgeProps> = ({
  variant = 'AUDITED',
  text,
  subtext,
  rotateDeg = -3,
  size = 'md',
  className = '',
}) => {
  const isCustom = variant === 'CUSTOM';
  const preset = isCustom ? null : PRESET_STYLES[variant];
  const labelText = text ?? (preset ? preset.label : 'VERIFIED');
  const sizeConfig = SIZE_CONFIGS[size];

  const colorStyles = isCustom
    ? 'text-[var(--accent-primary)] border-[var(--accent-primary)]'
    : `${preset?.colorClass} ${preset?.borderClass}`;

  return (
    <div
      role="status"
      aria-label={`Audit Stamp: ${labelText}`}
      className={`inline-flex flex-col items-center justify-center font-mono font-black uppercase tracking-widest select-none border-dashed rounded-xs shadow-xs transition-transform hover:scale-105 duration-150 ${colorStyles} ${sizeConfig.container} ${className}`}
      style={{
        transform: `rotate(${rotateDeg}deg)`,
        borderStyle: 'double',
      }}
    >
      <span className="leading-tight drop-shadow-xs">{labelText}</span>
      {subtext && (
        <span
          className={`opacity-80 font-normal tracking-wider border-t border-current/40 pt-0.5 mt-0.5 w-full text-center ${sizeConfig.sub}`}
        >
          {subtext}
        </span>
      )}
    </div>
  );
};
