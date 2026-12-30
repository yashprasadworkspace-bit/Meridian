'use client';

import React from 'react';
import type { PresenceStatus } from '@/src/lib/meridian-data';
import { getPresenceMeta } from '@/src/lib/presence';
import { StatusIndicator } from '@/src/components/StatusIndicator';

export type PresenceBadgeSize = 'sm' | 'md';

export interface PresenceBadgeProps {
  status: PresenceStatus;
  size?: PresenceBadgeSize;
  className?: string;
}

export const PresenceBadge = React.memo(function PresenceBadge({
  status,
  size = 'sm',
  className = '',
}: PresenceBadgeProps) {
  const meta = getPresenceMeta(status);

  return (
    <span
      data-presence={status}
      title={meta.label}
      className={`mrdn-presence-pop inline-flex shrink-0 items-center justify-center rounded-full transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      <StatusIndicator
        status={status}
        size={size === 'md' ? 'md' : 'sm'}
        withRing
        ringClassName="ring-2 ring-[var(--bg-base)]"
        label={meta.label}
      />
    </span>
  );
});
