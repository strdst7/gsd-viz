import React from 'react';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';

export interface RockerSwitchProps {
  /** Checked status of switch */
  checked: boolean;
  /** Callback on change */
  onChange: (checked: boolean) => void;
  /** Primary label */
  label?: string;
  /** Secondary subtitle */
  sublabel?: string;
  /** Disabled state */
  disabled?: boolean;
  className?: string;
}

export const RockerSwitch: React.FC<RockerSwitchProps> = ({
  checked,
  onChange,
  label,
  sublabel,
  disabled = false,
  className = '',
}) => {
  const handleToggle = () => {
    if (disabled) return;
    const nextState = !checked;
    playTelemetrySound(nextState ? 'switch_press' : 'switch_release');
    onChange(nextState);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      handleToggle();
    }
  };

  return (
    <div className={`inline-flex items-center space-x-3 select-none ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}>
      {/* Mechanical Rocker Body */}
      <div
        role="switch"
        aria-checked={checked}
        aria-label={label || 'Rocker Switch'}
        tabIndex={disabled ? -1 : 0}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className="w-14 h-8 rounded-sm bg-neutral-900 border-2 border-[var(--border-subtle)] p-0.5 shadow-inner focus:outline-hidden focus:ring-1 focus:ring-[var(--accent-primary)] relative shrink-0 transition-all"
      >
        {/* Rocker Paddle */}
        <div
          className={`w-full h-full rounded-xs flex items-center justify-between px-1.5 transition-all duration-150 ${
            checked
              ? 'bg-neutral-800 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.15)] border-l-2 border-neutral-950'
              : 'bg-neutral-700 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.6),0_1px_2px_rgba(0,0,0,0.5)] border-r-2 border-neutral-950'
          }`}
        >
          {/* OFF Indicator (Left) */}
          <span
            className={`text-[8px] font-mono font-bold tracking-tighter transition-opacity ${
              !checked ? 'text-neutral-400 opacity-90' : 'text-neutral-600 opacity-30'
            }`}
          >
            0
          </span>

          {/* ON Status Dot Lamp */}
          <div
            className={`w-2 h-2 rounded-full transition-all duration-150 ${
              checked
                ? 'bg-[#eb8008] shadow-[0_0_6px_#eb8008] scale-110 opacity-100'
                : 'bg-neutral-900 opacity-20 scale-90'
            }`}
          />

          {/* ON Indicator (Right) */}
          <span
            className={`text-[8px] font-mono font-bold tracking-tighter transition-opacity ${
              checked ? 'text-[var(--accent-primary)] opacity-100' : 'text-neutral-600 opacity-30'
            }`}
          >
            I
          </span>
        </div>
      </div>

      {/* Label and Sublabel */}
      {(label || sublabel) && (
        <div className="flex flex-col" onClick={handleToggle}>
          {label && (
            <span className="text-xs font-semibold text-[var(--text-primary)] leading-tight tracking-wide font-sans">
              {label}
            </span>
          )}
          {sublabel && (
            <span className="text-[10px] text-[var(--text-muted)] font-mono tracking-wider opacity-70">
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
