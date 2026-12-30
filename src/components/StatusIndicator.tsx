'use client';

import React from 'react';

export type StatusIndicatorStatus =
  | 'active'
  | 'online'
  | 'idle'
  | 'dnd'
  | 'invisible'
  | 'offline';

export type StatusIndicatorSize = 'xs' | 'sm' | 'md' | 'lg' | number;

export interface StatusIndicatorProps {
  status: StatusIndicatorStatus;
  size?: StatusIndicatorSize;
  withRing?: boolean;
  ringClassName?: string;
  cutoutClassName?: string;
  className?: string;
  label?: string;
}

const SIZE_PX: Record<Exclude<StatusIndicatorSize, number>, number> = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
};

const STATUS_LABELS: Record<StatusIndicatorStatus, string> = {
  active: 'Active now',
  online: 'Active now',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  invisible: 'Invisible',
  offline: 'Offline',
};

export function resolveStatusLabel(status: StatusIndicatorStatus): string {
  return STATUS_LABELS[status];
}

export const StatusIndicator = React.memo(function StatusIndicator({
  status,
  size = 'sm',
  withRing = false,
  ringClassName = 'ring-2 ring-white dark:ring-[#2B343B]',
  cutoutClassName = 'text-white dark:text-[#1B1E23]',
  className = '',
  label,
}: StatusIndicatorProps) {
  const px = typeof size === 'number' ? size : SIZE_PX[size];
  const resolvedLabel = label ?? resolveStatusLabel(status);
  const normalized = status === 'active' ? 'online' : status;

  let glyph: React.ReactNode;

  if (normalized === 'online') {
    glyph = (
      <svg
        viewBox="0 0 16 16"
        width={px}
        height={px}
        aria-hidden="true"
        className="block shrink-0"
      >
        <circle cx="8" cy="8" r="7" fill="#23A55A" />
      </svg>
    );
  } else if (normalized === 'idle') {
    glyph = (
      <svg
        viewBox="0 0 16 16"
        width={px}
        height={px}
        aria-hidden="true"
        className="block shrink-0"
      >
        <path
          d="M11.65 11.48A5.75 5.75 0 0 1 5.52 5.35a5.75 5.75 0 0 1 1.78-4.17A7 7 0 1 0 14.82 9.7a5.75 5.75 0 0 1-3.17 1.78Z"
          fill="#F0B232"
        />
      </svg>
    );
  } else if (normalized === 'dnd') {
    glyph = (
      <svg
        viewBox="0 0 16 16"
        width={px}
        height={px}
        aria-hidden="true"
        className="block shrink-0"
      >
        <circle cx="8" cy="8" r="7" fill="#F23F43" />
        <rect
          x="3.75"
          y="6.7"
          width="8.5"
          height="2.6"
          rx="1.3"
          fill="currentColor"
          className={cutoutClassName}
        />
      </svg>
    );
  } else {
    glyph = (
      <svg
        viewBox="0 0 16 16"
        width={px}
        height={px}
        aria-hidden="true"
        className="block shrink-0"
      >
        <circle
          cx="8"
          cy="8"
          r="5.1"
          fill="none"
          stroke="#80848E"
          strokeWidth="2.8"
        />
      </svg>
    );
  }

  return (
    <span
      role="img"
      aria-label={resolvedLabel}
      title={resolvedLabel}
      data-status={normalized}
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${
        withRing ? `bg-white dark:bg-[#1B1E23] ${ringClassName}` : ''
      } ${className}`}
      style={{ width: px, height: px }}
    >
      {glyph}
    </span>
  );
});

export default StatusIndicator;
