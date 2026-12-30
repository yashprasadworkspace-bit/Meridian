'use client';

import React from 'react';
import {
  StatusIndicator,
  type StatusIndicatorSize,
  type StatusIndicatorStatus,
} from '@/src/components/StatusIndicator';

export type MonogramTone =
  | 'amber'
  | 'sapphire'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'slate'
  | 'bronze'
  | 'ember'
  | 'graphite'
  | 'copper'
  | 'sand'
  | 'iron';

const TONE_CLASSES: Record<MonogramTone, string> = {
  amber:
    'bg-[#ffa586]/25 text-[#541a2e] border-[#ffa586]/50 dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/35',
  sapphire:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  emerald:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  violet:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  rose:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  slate:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  bronze:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  ember:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  graphite:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  copper:
    'bg-[#ffa586]/25 text-[#541a2e] border-[#ffa586]/50 dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/35',
  sand:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
  iron:
    'bg-[#161e2f]/[0.07] text-[#161e2f] border-[#161e2f]/[0.10] dark:bg-[#525E66]/60 dark:text-[#F2F0EC] dark:border-[#B6B0A4]/25',
};

export function getMonogramInitials(label: string): string {
  const words = label
    .replace(/^@/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'M';
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

export interface MonogramBadgeProps {
  name: string;
  initials?: string;
  avatarUrl?: string;
  tone?: MonogramTone;
  shape?: 'circle' | 'rounded';
  sizeClassName?: string;
  textClassName?: string;
  className?: string;
  isOnline?: boolean;
  status?: StatusIndicatorStatus;
  statusSize?: StatusIndicatorSize;
  onlineRingClassName?: string;
  isLive?: boolean;
}

/**
 * Adaptive monogram badge — neutral-stone with crisp charcoal initials in Light Mode,
 * elevated slate with luminous white initials in Dark Mode, or a crisp cropped photo when set.
 */
export function MonogramBadge({
  name,
  initials,
  avatarUrl,
  tone = 'slate',
  shape = 'circle',
  sizeClassName = 'h-11 w-11',
  textClassName = 'text-[13px]',
  className = '',
  isOnline,
  status,
  statusSize = 'sm',
  onlineRingClassName = 'ring-2 ring-white dark:ring-[#2B343B]',
  isLive = false,
}: MonogramBadgeProps) {
  const code = (initials ?? getMonogramInitials(name)).toUpperCase();
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const effectiveStatus: StatusIndicatorStatus | undefined =
    status ?? (typeof isOnline === 'boolean' ? (isOnline ? 'online' : 'offline') : undefined);

  return (
    <span
      role="img"
      aria-label={name}
      style={{ fontFamily: 'var(--font-display)' }}
      className={`relative inline-flex shrink-0 select-none items-center justify-center border font-semibold tracking-wider shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_2px_8px_rgba(20,22,26,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_16px_rgba(0,0,0,0.34)] ${radiusClass} ${sizeClassName} ${textClassName} ${TONE_CLASSES[tone]} ${className}`}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={`relative z-10 h-full w-full object-cover ${radiusClass}`}
        />
      ) : (
        <span className="relative z-10">{code}</span>
      )}
      {effectiveStatus && !isLive && (
        <StatusIndicator
          status={effectiveStatus}
          size={statusSize}
          withRing
          ringClassName={onlineRingClassName}
          className="pointer-events-none absolute -bottom-0.5 -right-0.5 z-20"
        />
      )}
      {isLive && (
        <span className="mrdn-keep-white absolute -bottom-1 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#b51a2b] px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wider text-white shadow-sm dark:bg-[#F43F5E]">
          LIVE
        </span>
      )}
    </span>
  );
}

export interface GlassMediaTileProps {
  title: string;
  subtitle?: string;
  gradient: string;
  accentGlow?: string;
  initials?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  filterCss?: string;
  /** Use 'media' inside dark full-screen story/lightbox viewers; 'adaptive' for light/dark cards. */
  surfaceMode?: 'adaptive' | 'media';
  className?: string;
  children?: React.ReactNode;
}

/**
 * Adaptive media tile used for story thumbnails, gallery tiles, and full-screen viewers.
 */
export function GlassMediaTile({
  title,
  subtitle,
  gradient,
  accentGlow,
  initials,
  mediaUrl,
  mediaType,
  filterCss,
  surfaceMode = 'adaptive',
  className = '',
  children,
}: GlassMediaTileProps) {
  if (mediaUrl) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#EAE8E2] dark:bg-[#1B1E23] ${className}`}>
        {mediaType === 'video' ? (
          <video
            src={mediaUrl}
            autoPlay
            loop
            playsInline
            muted
            style={filterCss ? { filter: filterCss } : undefined}
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={mediaUrl}
            alt={title}
            style={filterCss ? { filter: filterCss } : undefined}
            className="h-full w-full object-cover"
          />
        )}
        {children}
      </div>
    );
  }

  if (surfaceMode === 'media') {
    return (
      <div
        style={{ background: gradient }}
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-3 text-center ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1/4 -top-1/4 h-[78%] w-[78%] rounded-full border border-white/[0.18]"
          style={accentGlow ? { background: accentGlow } : undefined}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1/3 -left-1/4 h-[72%] w-[72%] rounded-full bg-white/[0.08] blur-xl"
        />
        {initials && (
          <span
            style={{ fontFamily: 'var(--font-display)' }}
            className="mrdn-keep-white relative z-10 text-lg font-bold tracking-wider text-[#f8fafc] drop-shadow"
          >
            {initials}
          </span>
        )}
        {subtitle && (
          <span className="mrdn-keep-white relative z-10 mt-1 line-clamp-2 text-[10.5px] font-medium text-[#e2e8f0]">
            {subtitle}
          </span>
        )}
        {children}
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#161e2f]/[0.07] p-3 text-center dark:bg-[#2B343B]/80 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-1/4 -top-1/4 h-[78%] w-[78%] rounded-full border border-[#161e2f]/[0.08] dark:border-[#B6B0A4]/20"
        style={accentGlow ? { background: accentGlow } : undefined}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1/3 -left-1/4 h-[72%] w-[72%] rounded-full bg-white/40 blur-xl dark:bg-[#525E66]/30"
      />
      {initials && (
        <span
          style={{ fontFamily: 'var(--font-display)' }}
          className="relative z-10 text-base font-semibold tracking-wider text-[#161e2f] dark:text-[#F2F0EC]"
        >
          {initials}
        </span>
      )}
      {subtitle && (
        <span className="relative z-10 mt-1 line-clamp-2 text-[10.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
          {subtitle}
        </span>
      )}
      {children}
    </div>
  );
}
