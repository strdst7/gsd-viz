import React from 'react';
import { Activity, ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';

export interface HealthBadgeProps {
  score?: number | null;
  status?: 'healthy' | 'degraded' | 'critical' | null;
  onClick?: () => void;
  className?: string;
}

export const HealthBadge: React.FC<HealthBadgeProps> = ({
  score = 100,
  status = 'healthy',
  onClick,
  className = '',
}) => {
  const currentScore = typeof score === 'number' ? score : 100;
  const currentStatus = status || (currentScore >= 85 ? 'healthy' : currentScore >= 60 ? 'degraded' : 'critical');

  const statusConfig = {
    healthy: {
      color: 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10',
      icon: ShieldCheck,
      label: 'HEALTHY',
    },
    degraded: {
      color: 'text-amber-500 border-amber-500/30 bg-amber-500/10',
      icon: AlertTriangle,
      label: 'DEGRADED',
    },
    critical: {
      color: 'text-rose-500 border-rose-500/30 bg-rose-500/10 animate-pulse',
      icon: AlertOctagon,
      label: 'CRITICAL',
    },
  }[currentStatus];

  const Icon = statusConfig.icon;

  return (
    <button
      type="button"
      onClick={() => {
        playTelemetrySound('click');
        if (onClick) onClick();
      }}
      className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md border text-xs font-mono font-medium transition-all hover:scale-105 cursor-pointer ${statusConfig.color} ${className}`}
      title={`Project Health: ${currentScore}/100 (${statusConfig.label}) - Click to open Health Station`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{currentScore}%</span>
      <span className="hidden lg:inline opacity-75 text-[10px] tracking-wider uppercase">
        {statusConfig.label}
      </span>
    </button>
  );
};
