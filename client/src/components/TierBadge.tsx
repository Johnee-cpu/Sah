import React from 'react';
import { Lock } from 'lucide-react';
import type { TierId } from '@sah/shared';

interface TierBadgeProps {
  tier: TierId;
  locked?: boolean;
  onClick?: () => void;
}

export const TierBadge: React.FC<TierBadgeProps> = ({ tier, locked = false, onClick }) => {
  const color =
    tier === 'pro'
      ? 'bg-amber-600/15 text-[var(--warn)] border-amber-700/45'
      : tier === 'plus'
        ? 'bg-[var(--forest)]/15 text-[var(--forest)] border-[var(--forest)]/45'
        : 'bg-[var(--bg-elev)] text-[var(--fg-muted)] border-[var(--border)]';

  const classes = `inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${color}`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${classes} cursor-pointer hover:opacity-85`}>
        {locked && <Lock size={10} />}
        {tier}
      </button>
    );
  }

  return (
    <span className={classes}>
      {locked && <Lock size={10} />}
      {tier}
    </span>
  );
};
