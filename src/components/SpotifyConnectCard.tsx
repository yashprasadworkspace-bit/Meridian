'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Link2Off } from 'lucide-react';
import {
  DISCONNECTED_SPOTIFY_STATE,
  hasActiveSpotifyTrack,
  type SpotifyConnectionState,
} from '@/src/lib/spotify';
import { SpotifyStatusBadge, SpotifyVectorMark } from '@/src/components/SpotifyStatusBadge';

export interface SpotifyConnectCardProps {
  /** Current authenticated Spotify connection state. Defaults strictly to disconnected. */
  connection?: SpotifyConnectionState | null;
  /** Called when user clicks "Connect Spotify". Wire real OAuth flow here. */
  onConnect?: () => void | Promise<void>;
  /** Called when user clicks "Disconnect". */
  onDisconnect?: () => void | Promise<void>;
  /** Called when user toggles "Share live listening status". */
  onToggleShare?: (share: boolean) => void;
  /** Optional surface style: 'card' (#2B343B dark / #FFFFFF light) or 'nested' (#1B1E23 dark / #F2F0EC light). */
  variant?: 'card' | 'nested';
  /** Optional quiet kicker text shown next to title (e.g. "Optional"). */
  badgeLabel?: string;
  className?: string;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function SpotifyConnectCard({
  connection,
  onConnect,
  onDisconnect,
  onToggleShare,
  variant = 'card',
  badgeLabel,
  className = '',
}: SpotifyConnectCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isConnecting, setIsConnecting] = useState(false);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);

  const state = connection ?? DISCONNECTED_SPOTIFY_STATE;
  const isConnected = Boolean(state.isConnected && state.displayName?.trim());
  const showActiveTrack = hasActiveSpotifyTrack(state);

  const surfaceClass =
    variant === 'nested'
      ? 'border-[#1B1E23]/[0.08] bg-[#F2F0EC] dark:border-white/[0.08] dark:bg-[#1B1E23]'
      : 'border-[#1B1E23]/[0.08] bg-[#FFFFFF] dark:border-white/[0.08] dark:bg-[#2B343B]';

  const handleConnectClick = async () => {
    if (isConnecting) return;
    setOauthNotice(null);
    if (!onConnect) {
      setOauthNotice('Spotify sign-in is not configured. Check the Spotify Client ID and Redirect URI.');
      return;
    }
    try {
      setIsConnecting(true);
      await onConnect();
    } catch (error) {
      setOauthNotice(error instanceof Error ? error.message : String(error));
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors duration-200 ${surfaceClass} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <SpotifyVectorMark className="h-5 w-5" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-[13.5px] font-semibold tracking-tight text-[#1B1E23] dark:text-[#F2F0EC]">
                Spotify
              </h3>
              {badgeLabel && !isConnected && (
                <span className="text-[11px] font-medium text-[#6B6860] dark:text-[#B6B0A4]">
                  {badgeLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        {isConnected && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#1DB954]">
            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>Linked</span>
          </span>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isConnected ? (
          <motion.div
            key="spotify-connected"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="mt-3 space-y-3"
          >
            <p className="text-[13px] font-medium text-[#1B1E23] dark:text-[#F2F0EC]">
              Connected as <span className="font-semibold">{state.displayName}</span>
            </p>

            {/* Real authenticated track row if actively playing; strictly null otherwise */}
            {showActiveTrack && (
              <SpotifyStatusBadge
                isAuthenticated={true}
                track={state.currentTrack}
                variant="card"
              />
            )}

            {/* Share live listening status toggle */}
            <div className="flex items-center justify-between gap-3 border-t border-[#1B1E23]/[0.08] pt-3 dark:border-white/[0.08]">
              <span className="text-[12.5px] font-medium text-[#1B1E23] dark:text-[#F2F0EC]">
                Share live listening status
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={state.shareListeningStatus}
                aria-label="Share live listening status"
                onClick={() => onToggleShare?.(!state.shareListeningStatus)}
                className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-[#1B1E23]/[0.08] transition-colors duration-200 dark:border-white/[0.08] ${
                  state.shareListeningStatus
                    ? 'bg-[#1DB954]'
                    : 'bg-[#1B1E23]/15 dark:bg-[#1B1E23]'
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full bg-[#FFFFFF] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    state.shareListeningStatus ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={() => void onDisconnect?.()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#1B1E23]/[0.08] bg-transparent px-4 text-[12px] font-medium text-[#6B6860] transition-colors hover:border-[#1B1E23]/25 hover:text-[#1B1E23] active:scale-[0.98] dark:border-white/[0.08] dark:text-[#B6B0A4] dark:hover:border-white/25 dark:hover:text-[#F2F0EC]"
              >
                <Link2Off className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Disconnect</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="spotify-disconnected"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="mt-2.5 space-y-3"
          >
            <p className="text-[12.5px] leading-relaxed text-[#6B6860] dark:text-[#B6B0A4]">
              Link your Spotify account to show what you&apos;re listening to.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => void handleConnectClick()}
                disabled={isConnecting}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#1B1E23] px-4 text-[12.5px] font-semibold text-[#F2F0EC] transition-[transform,background-color] duration-150 hover:bg-[#2B343B] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-[#E7E4DE]"
              >
                <SpotifyVectorMark className="h-4 w-4" />
                <span>{isConnecting ? 'Connecting...' : 'Connect Spotify'}</span>
              </button>
            </div>

            {oauthNotice && (
              <p
                role="status"
                className="text-[11.5px] leading-relaxed text-[#6B6860] dark:text-[#B6B0A4]"
              >
                {oauthNotice}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SpotifyConnectCard;
