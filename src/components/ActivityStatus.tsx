'use client';

import { Gamepad2, Headphones, Play } from 'lucide-react';
import type { PresenceActivity } from '@/src/lib/meridian-chat-data';

export function EqualizerIcon({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-3 w-3 shrink-0 items-end justify-center gap-[1.5px] ${className}`}
    >
      <span className="mrdn-eq-bar h-[9px] w-[2px] rounded-full bg-[#059669] dark:bg-[#10B981]" />
      <span
        style={{ animationDelay: '180ms' }}
        className="mrdn-eq-bar h-[12px] w-[2px] rounded-full bg-[#059669] dark:bg-[#10B981]"
      />
      <span
        style={{ animationDelay: '320ms' }}
        className="mrdn-eq-bar h-[7px] w-[2px] rounded-full bg-[#059669] dark:bg-[#10B981]"
      />
    </span>
  );
}

export function ActivityIcon({
  type,
  compact = false,
}: {
  type: PresenceActivity['type'];
  compact?: boolean;
}) {
  if (type === 'listening') {
    return <EqualizerIcon />;
  }
  if (type === 'watching') {
    return (
      <Play
        aria-hidden="true"
        className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} shrink-0 fill-current text-[#B45309] dark:text-[#F59E0B]`}
      />
    );
  }
  if (type === 'playing') {
    return (
      <Gamepad2
        aria-hidden="true"
        className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} shrink-0 text-[#B45309] dark:text-[#F59E0B]`}
      />
    );
  }
  if (type === 'voice') {
    return (
      <Headphones
        aria-hidden="true"
        className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} shrink-0 text-[#059669] dark:text-[#10B981]`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="mrdn-live-dot h-2 w-2 shrink-0 rounded-full bg-[#059669] dark:bg-[#10B981]"
    />
  );
}

export function formatActivityLine(activity: PresenceActivity): string {
  switch (activity.type) {
    case 'listening':
      return `Listening to · ${activity.label}`;
    case 'watching':
      return `Watching · ${activity.label}`;
    case 'playing':
      return `Playing · ${activity.label}`;
    case 'voice':
      return activity.label;
    case 'custom':
    default:
      return activity.label;
  }
}

export function formatActivityPill(activity: PresenceActivity): string {
  switch (activity.type) {
    case 'listening':
      return `Listening to ${activity.label}`;
    case 'watching':
      return `Watching ${activity.label}`;
    case 'playing':
      return `Playing ${activity.label}`;
    case 'voice':
      return activity.label;
    case 'custom':
    default:
      return activity.label;
  }
}

export function getActivityMetaLabel(type: PresenceActivity['type']): string {
  switch (type) {
    case 'listening':
      return 'Listening';
    case 'watching':
      return 'Watching';
    case 'playing':
      return 'Playing';
    case 'voice':
      return 'Voice Lounge';
    case 'custom':
    default:
      return 'Status';
  }
}

export function getActivityActionLabel(type: PresenceActivity['type']): string {
  switch (type) {
    case 'listening':
      return 'Listen Along';
    case 'watching':
      return 'Join';
    case 'playing':
      return 'Join';
    case 'voice':
      return 'Join';
    case 'custom':
    default:
      return 'View';
  }
}
