'use client';

import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Music } from 'lucide-react';
import type { SpotifyTrack } from '@/src/lib/spotify';

export type { SpotifyTrack };

export interface SpotifyStatusBadgeProps {
  /** Real authenticated track payload from Spotify Web API. */
  track?: (SpotifyTrack & { progressMs?: number; durationMs?: number }) | null;
  /** Must be true (authenticated Spotify session) for the badge to render. */
  isAuthenticated?: boolean;
  /** Layout variant: 'card' for profile cards, 'row' for chat rows, 'header' for compact headers, 'avatar' for avatar corners. */
  variant?: 'card' | 'row' | 'header' | 'avatar';
  /** Optional custom ring class for the 'avatar' variant. */
  ringClassName?: string;
  className?: string;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

function formatMs(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function SpotifyVectorMark({
  className = 'h-4 w-4',
  monochrome = false,
}: {
  className?: string;
  monochrome?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
    >
      <circle
        cx="12"
        cy="12"
        r="11"
        fill={monochrome ? 'currentColor' : '#1DB954'}
      />
      <path
        d="M16.85 10.65C13.78 8.83 8.71 8.66 5.77 9.55C5.3 9.69 4.81 9.43 4.66 8.96C4.52 8.49 4.79 8 5.25 7.86C8.62 6.84 14.22 7.03 17.75 9.13C18.17 9.38 18.31 9.92 18.06 10.34C17.81 10.76 17.27 10.9 16.85 10.65Z"
        fill={monochrome ? '#1B1E23' : '#0E1210'}
      />
      <path
        d="M15.96 13.45C13.38 11.88 9.46 11.42 6.68 12.26C6.28 12.38 5.86 12.16 5.74 11.76C5.62 11.36 5.85 10.94 6.24 10.82C9.42 9.86 13.74 10.37 16.71 12.18C17.07 12.4 17.18 12.87 16.96 13.23C16.74 13.59 16.27 13.67 15.96 13.45Z"
        fill={monochrome ? '#1B1E23' : '#0E1210'}
      />
      <path
        d="M15.05 16.11C12.92 14.81 10.24 14.52 7.09 15.24C6.75 15.32 6.41 15.1 6.33 14.76C6.25 14.42 6.47 14.08 6.81 14C10.26 13.21 13.22 13.54 15.63 15.01C15.93 15.19 16.03 15.58 15.85 15.88C15.67 16.18 15.35 16.29 15.05 16.11Z"
        fill={monochrome ? '#1B1E23' : '#0E1210'}
      />
    </svg>
  );
}

export const SpotifyStatusBadge = React.memo(function SpotifyStatusBadge({
  track,
  isAuthenticated = false,
  variant = 'card',
  ringClassName = 'ring-2 ring-[#F2F0EC] dark:ring-[#0F1116]',
  className = '',
}: SpotifyStatusBadgeProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  // Reset image error state whenever album art changes across tracks
  useEffect(() => {
    setImgFailed(false);
  }, [track?.albumArt]);

  // Strict rule: render nothing unless authenticated AND actively playing real track data.
  if (
    !isAuthenticated ||
    !track ||
    !track.isPlaying ||
    !track.title.trim() ||
    !track.artist.trim()
  ) {
    return null;
  }

  const durationMs =
    typeof track.durationMs === 'number' && Number.isFinite(track.durationMs) && track.durationMs > 0
      ? track.durationMs
      : 0;
  const hasProgress = durationMs > 0 && typeof track.progressMs === 'number' && Number.isFinite(track.progressMs);
  const safeProgressMs = hasProgress
    ? Math.min(durationMs, Math.max(0, track.progressMs!))
    : 0;
  const remainingMs = hasProgress ? Math.max(0, durationMs - safeProgressMs) : 0;
  const progressPct = hasProgress ? Math.min(100, Math.max(0, (safeProgressMs / durationMs) * 100)) : 0;
  const remainingLabel = hasProgress ? `-${formatMs(remainingMs)}` : null;
  const label = `${track.title} - ${track.artist}`;

  if (variant === 'avatar') {
    return (
      <motion.span
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.75 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        title={`Spotify: ${label}`}
        aria-label={`Listening on Spotify: ${label}`}
        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0F1116] ${ringClassName} ${className}`}
      >
        <SpotifyVectorMark className="h-3.5 w-3.5" />
      </motion.span>
    );
  }

  if (variant === 'header') {
    return (
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 2 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        title={`Spotify: ${label}`}
        className={`inline-flex max-w-[200px] items-center gap-1.5 rounded-full border border-[#1DB954]/25 bg-[#1DB954]/10 px-2 py-0.5 ${className}`}
      >
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#1DB954]" />
        <span className="truncate text-[10.5px] font-medium text-[#161E2F] dark:text-[#F5F3EF]">
          {track.title}
        </span>
        {remainingLabel && (
          <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[#1DB954]">
            {remainingLabel}
          </span>
        )}
      </motion.div>
    );
  }

  if (variant === 'row') {
    return (
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        title={`Spotify: ${label}`}
        className={`flex min-w-0 items-center gap-1.5 ${className}`}
      >
        {track.albumArt && !imgFailed ? (
          <img
            src={track.albumArt}
            alt={track.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-4 w-4 shrink-0 rounded-[4px] object-cover"
          />
        ) : (
          <SpotifyVectorMark className="h-3.5 w-3.5" />
        )}
        <span className="truncate text-[11.5px] font-medium text-[#1B1E23] dark:text-[#F5F3EF]">
          {track.title}
        </span>
        <span
          aria-hidden="true"
          className="shrink-0 text-[10.5px] text-[#6B6860] dark:text-[#B9B5AD]"
        >
          -
        </span>
        <span className="truncate text-[11px] text-[#6B6860] dark:text-[#B9B5AD]">
          {track.artist}
        </span>
        {remainingLabel && (
          <span className="ml-auto shrink-0 font-mono text-[10px] tabular-nums text-[#1DB954]">
            {remainingLabel}
          </span>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      aria-label={`Listening on Spotify: ${label}`}
      className={`flex min-w-0 flex-col gap-1.5 rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] px-2.5 py-2 text-left dark:border-white/[0.10] dark:bg-[#1A1F29] ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {track.albumArt && !imgFailed ? (
          <img
            src={track.albumArt}
            alt={track.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-8 w-8 shrink-0 rounded-[4px] object-cover"
          />
        ) : (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#1B1E23]/[0.08] bg-[#F2F0EC] text-[#6B6860] dark:border-white/[0.08] dark:bg-[#0F1116] dark:text-[#B9B5AD]">
            <Music className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium leading-tight text-[#1B1E23] dark:text-[#F5F3EF]">
            {track.title}
          </p>
          <p className="mt-0.5 truncate text-[11px] leading-tight text-[#6B6860] dark:text-[#B9B5AD]">
            {track.artist}
          </p>
        </div>

        <SpotifyVectorMark className="h-4 w-4 shrink-0" />
      </div>

      {hasProgress && (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9.5px] tabular-nums text-[#6B6860] dark:text-[#B9B5AD]">
            {formatMs(safeProgressMs)}
          </span>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#1B1E23]/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#1DB954] transition-[width] duration-700 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono text-[9.5px] tabular-nums text-[#1DB954]">
            {remainingLabel}
          </span>
        </div>
      )}
    </motion.div>
  );
});

export default SpotifyStatusBadge;
