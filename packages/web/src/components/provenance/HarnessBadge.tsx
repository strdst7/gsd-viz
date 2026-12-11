import React from 'react';
import type { HarnessType } from '../../lib/provenance-api.ts';
import { Cpu, Terminal, Sparkles, Box, Code2, Bot } from 'lucide-react';

export interface HarnessBadgeProps {
  harness: HarnessType;
  confidence?: 'high' | 'medium' | 'inferred';
  className?: string;
  showIcon?: boolean;
}

const HARNESS_CONFIG: Record<
  HarnessType,
  { label: string; color: string; icon: React.ComponentType<{ className?: string }> }
> = {
  antigravity: {
    label: 'Antigravity',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    icon: Sparkles,
  },
  claude: {
    label: 'Claude Code',
    color: 'text-amber-400 bg-amber-950/40 border-amber-800/50',
    icon: Bot,
  },
  opencode: {
    label: 'OpenCode',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    icon: Code2,
  },
  pi: {
    label: 'pi',
    color: 'text-violet-400 bg-violet-950/40 border-violet-800/50',
    icon: Terminal,
  },
  ilmucode: {
    label: 'Ilmucode',
    color: 'text-rose-400 bg-rose-950/40 border-rose-800/50',
    icon: Cpu,
  },
  codex: {
    label: 'Codex',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    icon: Box,
  },
  cursor: {
    label: 'Cursor',
    color: 'text-cyan-400 bg-cyan-950/40 border-cyan-800/50',
    icon: Code2,
  },
  windsurf: {
    label: 'Windsurf',
    color: 'text-teal-400 bg-teal-950/40 border-teal-800/50',
    icon: Terminal,
  },
  manual: {
    label: 'Manual',
    color: 'text-slate-400 bg-slate-800 border-slate-700',
    icon: Terminal,
  },
};

export const HarnessBadge: React.FC<HarnessBadgeProps> = ({
  harness,
  confidence,
  className = '',
  showIcon = true,
}) => {
  const config = HARNESS_CONFIG[harness] || HARNESS_CONFIG.manual;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border select-none ${config.color} ${className}`}
      title={`Agent Harness: ${config.label}${confidence ? ` (${confidence} confidence)` : ''}`}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
};
