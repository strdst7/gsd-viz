import React, { useState } from 'react';
import { playTelemetrySound } from '../../wipeout/telemetry-sound.ts';

export interface MechanicalToggleProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  leftLabel?: string;
  rightLabel?: string;
  size?: 'sm' | 'md';
  ledColor?: 'emerald' | 'amber' | 'ruby' | 'cyan';
  disabled?: boolean;
  sound?: boolean;
  className?: string;
  id?: string;
}

export const MechanicalToggle: React.FC<MechanicalToggleProps> = ({
  checked: controlledChecked,
  defaultChecked = false,
  onChange,
  label,
  leftLabel,
  rightLabel,
  size = 'md',
  ledColor = 'emerald',
  disabled = false,
  sound = true,
  className = '',
  id,
}) => {
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const isControlled = controlledChecked !== undefined;
  const isChecked = isControlled ? controlledChecked : internalChecked;
  const [isPressed, setIsPressed] = useState(false);

  const toggle = () => {
    if (disabled) return;
    const next = !isChecked;
    if (!isControlled) {
      setInternalChecked(next);
    }
    onChange?.(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    setIsPressed(true);
    if (sound) {
      try {
        playTelemetrySound('switch_press');
      } catch {
        // Safe fallback
      }
    }
  };

  const handlePointerUp = () => {
    if (disabled || !isPressed) return;
    setIsPressed(false);
    if (sound) {
      try {
        playTelemetrySound('switch_release');
      } catch {
        // Safe fallback
      }
    }
    toggle();
  };

  const handlePointerLeave = () => {
    if (isPressed) {
      setIsPressed(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (sound) {
        try {
          playTelemetrySound('switch_press');
        } catch {
          // Safe fallback
        }
      }
      toggle();
    }
  };

  // Sizing definitions satisfying WCAG 2.5.8 (min 24x24 / 44x44)
  const isSm = size === 'sm';
  const trenchHeight = isSm ? 'h-6 min-h-[24px]' : 'h-11 min-h-[44px]';
  const trenchWidth = isSm ? 'w-14 min-w-[56px]' : 'w-24 min-w-[96px]';
  const rockerHeight = isSm ? 'h-5' : 'h-9';
  const rockerWidth = isSm ? 'w-6' : 'w-11';
  const hexScrewSize = isSm ? 'w-1 h-1' : 'w-1.5 h-1.5';
  const ledSize = isSm ? 'w-1.5 h-1.5' : 'w-2.5 h-2.5';

  // LED color palette
  const ledStyles = {
    emerald: {
      on: 'bg-emerald-500 shadow-[0_0_8px_#10b981]',
      off: 'bg-emerald-950/60 border border-emerald-800/40',
    },
    amber: {
      on: 'bg-amber-500 shadow-[0_0_8px_#f59e0b]',
      off: 'bg-amber-950/60 border border-amber-800/40',
    },
    ruby: {
      on: 'bg-red-500 shadow-[0_0_8px_#ef4444]',
      off: 'bg-red-950/60 border border-red-800/40',
    },
    cyan: {
      on: 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]',
      off: 'bg-cyan-950/60 border border-cyan-800/40',
    },
  }[ledColor];

  // 3D perspective rocker transformation
  // When off (false), tilts left/up (-14deg). When on (true), tilts right/down (+14deg).
  const tiltDeg = isChecked ? 14 : -14;
  const pressOffsetY = isPressed ? 1 : 0;

  return (
    <div className={`inline-flex items-center gap-2 select-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
      {leftLabel && (
        <span className={`font-mono text-xs uppercase tracking-wider ${!isChecked ? 'text-[var(--text-primary)] font-bold' : 'text-[var(--text-muted)]'}`}>
          {leftLabel}
        </span>
      )}

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={isChecked}
        aria-label={label || 'Mechanical toggle switch'}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        className={`relative ${trenchHeight} ${trenchWidth} rounded p-0.5 bg-[#0b0c10] border border-[#2d3342] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2 flex items-center justify-between transition-colors`}
        style={{ perspective: '400px' }}
      >
        {/* Recessed corner hex screws */}
        <span aria-hidden="true" className={`absolute top-0.5 left-0.5 ${hexScrewSize} rounded-full bg-[#1e2330] border border-[#3b4252]`} />
        <span aria-hidden="true" className={`absolute top-0.5 right-0.5 ${hexScrewSize} rounded-full bg-[#1e2330] border border-[#3b4252]`} />
        <span aria-hidden="true" className={`absolute bottom-0.5 left-0.5 ${hexScrewSize} rounded-full bg-[#1e2330] border border-[#3b4252]`} />
        <span aria-hidden="true" className={`absolute bottom-0.5 right-0.5 ${hexScrewSize} rounded-full bg-[#1e2330] border border-[#3b4252]`} />

        {/* 3D Beveled Rocker Plate */}
        <div
          aria-hidden="true"
          className={`absolute top-0.5 ${isChecked ? 'right-1' : 'left-1'} ${rockerWidth} ${rockerHeight} rounded-[2px] bg-gradient-to-b from-[#2a3040] via-[#1d222e] to-[#141822] border border-[#3e4758] shadow-[0_2px_4px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center transition-all duration-150 ease-out`}
          style={{
            transform: `perspective(400px) rotateY(${tiltDeg}deg) translateY(${pressOffsetY}px)`,
          }}
        >
          {/* Knurled tactile grip ridges */}
          <div className="flex flex-col gap-0.5 items-center w-full px-1">
            <span className="w-full h-[1px] bg-[#4a5568] shadow-[0_1px_0_rgba(0,0,0,0.8)]" />
            <span className="w-full h-[1px] bg-[#4a5568] shadow-[0_1px_0_rgba(0,0,0,0.8)]" />
            <span className="w-full h-[1px] bg-[#4a5568] shadow-[0_1px_0_rgba(0,0,0,0.8)]" />
          </div>
        </div>

        {/* Glowing LED jewel indicator lamp */}
        <div className="w-full flex justify-between px-2.5 z-10 pointer-events-none">
          <span
            aria-hidden="true"
            className={`${ledSize} rounded-full transition-all duration-200 ${
              !isChecked ? ledStyles.off : 'opacity-20 bg-gray-600'
            }`}
          />
          <span
            aria-hidden="true"
            className={`${ledSize} rounded-full transition-all duration-200 ${
              isChecked ? ledStyles.on : ledStyles.off
            }`}
          />
        </div>
      </button>

      {rightLabel && (
        <span className={`font-mono text-xs uppercase tracking-wider ${isChecked ? 'text-[var(--text-primary)] font-bold' : 'text-[var(--text-muted)]'}`}>
          {rightLabel}
        </span>
      )}

      {label && !leftLabel && !rightLabel && (
        <span className="text-xs font-medium text-[var(--text-primary)]">
          {label}
        </span>
      )}
    </div>
  );
};
