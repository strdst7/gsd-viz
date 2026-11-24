import React from 'react';

export type JapaneseBadgeType = 'phase' | 'plan' | 'status' | 'completed' | 'active' | 'blocked';

export interface TokyoTelemetryBadgeProps {
  type: JapaneseBadgeType;
  label?: string;
  className?: string;
}

const BADGE_MAP: Record<JapaneseBadgeType, { kanji: string; en: string; colorClass: string }> = {
  phase: { kanji: 'フェーズ', en: 'PHASE', colorClass: 'border-cyan-500/40 text-cyan-400 bg-cyan-950/40' },
  plan: { kanji: '計画', en: 'PLAN', colorClass: 'border-fuchsia-500/40 text-fuchsia-400 bg-fuchsia-950/40' },
  status: { kanji: '状態', en: 'STATUS', colorClass: 'border-amber-500/40 text-amber-400 bg-amber-950/40' },
  completed: { kanji: '完了', en: 'DONE', colorClass: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40' },
  active: { kanji: '稼働', en: 'ACTIVE', colorClass: 'border-pink-500/40 text-pink-400 bg-pink-950/40' },
  blocked: { kanji: '停止', en: 'BLOCKED', colorClass: 'border-rose-500/40 text-rose-400 bg-rose-950/40' },
};

export const TokyoTelemetryBadge: React.FC<TokyoTelemetryBadgeProps> = ({
  type,
  label,
  className = '',
}) => {
  const meta = BADGE_MAP[type] || BADGE_MAP.status;

  return (
    <span
      className={`inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono border backdrop-blur-sm select-none ${meta.colorClass} ${className}`}
      title={`${meta.en} (${meta.kanji})`}
    >
      <span className="font-bold tracking-wider">{label || meta.en}</span>
      <span className="opacity-40">/</span>
      <span className="font-sans text-[9px] tracking-tight opacity-90">{meta.kanji}</span>
    </span>
  );
};
