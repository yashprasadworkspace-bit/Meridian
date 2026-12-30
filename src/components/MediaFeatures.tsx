'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart2,
  Check,
  Headphones,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  SkipForward,
  Tv,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  ListenTrack,
  Member,
  PollPayload,
} from '@/src/lib/meridian-data';
import { formatExactTime } from '@/src/lib/date';

export function formatTrackClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* Shared Discord-Style Live Listening Activity Indicator                     */
/* -------------------------------------------------------------------------- */

interface ListeningEqualizerProps {
  isPlaying?: boolean;
  className?: string;
}

export const ListeningEqualizer = React.memo(function ListeningEqualizer({
  isPlaying = true,
  className = '',
}: ListeningEqualizerProps) {
  const bars = [
    { delay: '0s', duration: '0.86s', pausedScale: 0.4, color: 'bg-[#22d3ee]' },
    { delay: '0.18s', duration: '0.68s', pausedScale: 0.8, color: 'bg-[#22d3ee]' },
    { delay: '0.3s', duration: '0.96s', pausedScale: 0.5, color: 'bg-[#10b981]' },
  ];

  return (
    <span
      aria-hidden="true"
      data-playing={isPlaying ? 'true' : 'false'}
      className={`inline-flex h-2.5 w-2.5 shrink-0 items-end justify-center gap-[1.5px] ${className}`}
    >
      {bars.map((bar, idx) => (
        <span
          key={idx}
          className={`h-full w-[1.5px] origin-bottom rounded-full transition-[transform,opacity,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isPlaying ? `mrdn-eq-bar ${bar.color}` : 'bg-white/35'
          }`}
          style={
            isPlaying
              ? { animationDelay: bar.delay, animationDuration: bar.duration }
              : { transform: `scaleY(${bar.pausedScale})` }
          }
        />
      ))}
    </span>
  );
});

interface ListeningActivityLineProps {
  trackTitle: string;
  fallbackText: string;
  isActive: boolean;
  variant?: 'equalizer' | 'headphones';
  align?: 'left' | 'center';
  className?: string;
}

export const ListeningActivityLine = React.memo(function ListeningActivityLine({
  trackTitle,
  fallbackText,
  isActive,
  variant = 'equalizer',
  align = 'left',
  className = '',
}: ListeningActivityLineProps) {
  const justifyClass = align === 'center' ? 'justify-center' : 'justify-start';
  const textAlignClass = align === 'center' ? 'text-center' : 'text-left';

  return (
    <span
      data-listening={isActive ? 'true' : 'false'}
      className={`grid min-w-0 items-center overflow-hidden ${className}`}
    >
      <span
        aria-hidden={!isActive}
        title={isActive ? `Listening to ${trackTitle}` : undefined}
        className={`col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${justifyClass} ${
          isActive
            ? 'visible translate-y-0 opacity-100'
            : 'invisible pointer-events-none -translate-y-0.5 opacity-0'
        }`}
      >
        {variant === 'headphones' ? (
          <Headphones className="h-2.5 w-2.5 shrink-0 text-[var(--accent-cyan)]" aria-hidden="true" />
        ) : (
          <ListeningEqualizer isPlaying={isActive} />
        )}
        <span className="truncate text-[10.5px] font-medium leading-tight tracking-tight text-[var(--accent-cyan)]">
          Listening to <span className="text-[var(--text-primary)]">{trackTitle}</span>
        </span>
      </span>
      <span
        aria-hidden={isActive}
        className={`col-start-1 row-start-1 truncate font-mono text-[9.5px] leading-tight text-[var(--text-muted)] transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${textAlignClass} ${
          isActive
            ? 'invisible pointer-events-none translate-y-0.5 opacity-0'
            : 'visible translate-y-0 opacity-100'
        }`}
      >
        {fallbackText}
      </span>
    </span>
  );
});

/** Isolated 1Hz leaf component for Listen Together progress bar & clock. */
export const ListenProgressBar = React.memo(function ListenProgressBar({
  trackId,
  durationSec,
  isPlaying,
  initialElapsedSec = 0,
  onTrackComplete,
  onOpenQueue,
  controls,
}: {
  trackId: string;
  durationSec: number;
  isPlaying: boolean;
  initialElapsedSec?: number;
  onTrackComplete: () => void;
  onOpenQueue: () => void;
  controls: React.ReactNode;
}) {
  const [elapsedSec, setElapsedSec] = useState(initialElapsedSec);
  const lastTrackIdRef = React.useRef(trackId);

  useEffect(() => {
    if (lastTrackIdRef.current !== trackId) {
      lastTrackIdRef.current = trackId;
      setElapsedSec(0);
    }
  }, [trackId]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= durationSec) {
          onTrackComplete();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, durationSec, onTrackComplete]);

  const progressScale = Math.min(1, Math.max(0, elapsedSec / Math.max(1, durationSec)));

  return (
    <div className="relative mt-1.5 pt-1.5 md:mt-2 md:pt-2">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px overflow-hidden bg-[var(--border-subtle)]"
      >
        <div
          className={`mrdn-progress-bar h-full w-full transition-[transform,background-color] duration-700 ease-linear ${
            isPlaying
              ? 'bg-gradient-to-r from-[var(--accent-cyan)] to-[#10b981]'
              : 'bg-[var(--text-muted)]/35'
          }`}
          style={{ transform: `scaleX(${progressScale})` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenQueue}
          className="flex min-w-0 items-center gap-1.5 font-mono text-[9.5px] tabular-nums text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          title="Open Listen Together queue"
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 ${
              isPlaying
                ? 'bg-[#10b981]'
                : 'bg-[var(--text-muted)]/40'
            }`}
          />
          <span className="truncate">
            {`${formatTrackClock(elapsedSec)} / ${formatTrackClock(durationSec)}`}
          </span>
        </button>

        {controls}
      </div>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Listen Together Mini-Player (Legacy Export) + Shared Queue Modal           */
/* -------------------------------------------------------------------------- */

interface ListenTogetherMiniPlayerProps {
  track: ListenTrack;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSkip: () => void;
  onExpand: () => void;
}

export function ListenTogetherMiniPlayer({
  track,
  isPlaying,
  onTogglePlay,
  onSkip,
  onExpand,
}: ListenTogetherMiniPlayerProps) {
  const eqBars = [
    { delay: '0s', pausedScale: 0.32, duration: '0.88s' },
    { delay: '0.18s', pausedScale: 0.65, duration: '0.72s' },
    { delay: '0.32s', pausedScale: 0.45, duration: '1.02s' },
    { delay: '0.1s', pausedScale: 0.28, duration: '0.8s' },
  ];

  return (
    <div className="rounded-2xl border border-white/[0.07] border-t-white/[0.12] bg-white/[0.03] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Animated CSS equalizer bars reacting to Playing / Paused */}
          <div
            data-playing={isPlaying ? 'true' : 'false'}
            className="flex h-8 w-8 shrink-0 items-end justify-center gap-[2.5px] rounded-xl border border-white/[0.07] bg-black/45 pb-2 pt-2"
          >
            {eqBars.map((bar, idx) => (
              <span
                key={idx}
                className={`h-full w-[2px] origin-bottom rounded-full transition-[transform,opacity,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isPlaying ? 'mrdn-eq-bar bg-white/90' : 'bg-white/40'
                }`}
                style={
                  isPlaying
                    ? { animationDelay: bar.delay, animationDuration: bar.duration }
                    : { transform: `scaleY(${bar.pausedScale})` }
                }
              />
            ))}
          </div>

          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium tracking-tight text-white/95">
              {track.title}
            </p>
            <p className="truncate font-mono text-[9.5px] text-white/40">
              Listen Together
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExpand}
          aria-label="Open shared queue"
          title="Open queue"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white/45 transition-[transform,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white/[0.08] hover:text-white/95 active:scale-95"
        >
          <Maximize2 className="h-3 w-3" />
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-2">
        <span className="font-mono text-[10px] tabular-nums text-white/45">
          {isPlaying ? 'Synced · Playing' : 'Synced · Paused'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-[#050508] shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-100 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-3 w-3 fill-current" />
            ) : (
              <Play className="ml-0.5 h-3 w-3 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip track"
            title="Skip"
            className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-white/60 transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.09] hover:text-white/95 active:scale-95"
          >
            <SkipForward className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface ListenQueueModalProps {
  queue: ListenTrack[];
  currentTrackId: string;
  isPlaying: boolean;
  onSelectTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onSkip: () => void;
  onAddTrack: (title: string) => void;
  onClose: () => void;
}

export function ListenQueueModal({
  queue,
  currentTrackId,
  isPlaying,
  onSelectTrack,
  onTogglePlay,
  onSkip,
  onAddTrack,
  onClose,
}: ListenQueueModalProps) {
  const [newTrackTitle, setNewTrackTitle] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTrackTitle.trim();
    if (!trimmed) return;
    onAddTrack(trimmed);
    setNewTrackTitle('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Listen Together shared queue"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/68 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in mrdn-gpu meridian-scroll-subtle relative max-h-[90dvh] w-full max-w-[440px] overflow-y-auto rounded-t-2xl rounded-b-none border border-white/[0.1] bg-gradient-to-b from-white/[0.07] via-[#0b0b12]/94 to-[#060609]/96 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_32px_96px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:overflow-hidden sm:rounded-[24px] sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
        />

        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-500/15 text-[#22d3ee]">
              <ListMusic className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-white">
                Listen Together
              </h2>
              <p className="font-mono text-[10px] text-cyan-200/75">
                {/* TODO: sync via Supabase Broadcast */}
                Synced shared queue
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close queue"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/[0.1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="meridian-scroll max-h-[260px] space-y-1.5 overflow-y-auto pr-0.5">
          {queue.length === 0 ? (
            <p className="py-5 text-center text-[12px] text-zinc-400">Queue is empty</p>
          ) : queue.map((track) => {
            const active = track.id === currentTrackId;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'border-cyan-300/35 bg-cyan-500/[0.14] text-white'
                    : 'border-white/[0.07] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{track.title}</p>
                  <p className="truncate font-mono text-[10px] text-zinc-400">
                    {track.artist} · {formatExactTime(track.timestamp)}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-zinc-400">
                  {active && isPlaying ? 'Playing' : formatTrackClock(track.durationSec)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={queue.length === 0}
            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl bg-white text-xs font-semibold text-[#050508] transition hover:bg-zinc-200"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={onSkip}
            disabled={queue.length === 0}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 text-xs font-medium text-zinc-100 transition hover:bg-white/[0.1]"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Skip
          </button>
        </div>

        <form onSubmit={handleAdd} className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-4">
          <input
            type="text"
            value={newTrackTitle}
            onChange={(e) => setNewTrackTitle(e.target.value)}
            placeholder="Add track title to queue..."
            className="h-9 flex-1 rounded-xl border border-white/[0.1] bg-black/45 px-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-cyan-400/50 md:text-xs"
          />
          <button
            type="submit"
            disabled={!newTrackTitle.trim()}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-cyan-300/30 bg-cyan-500/20 px-3 text-xs font-medium text-cyan-100 transition hover:bg-cyan-500/30 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Watch Together Theater Overlay with Side-by-Side Chat Peek                 */
/* -------------------------------------------------------------------------- */

interface WatchTogetherOverlayProps {
  roomName: string;
  initialUrl?: string;
  members: Member[];
  recentMessages: ChatMessage[];
  onQuickSend: (text: string) => void;
  onClose: () => void;
}

export function WatchTogetherOverlay({
  roomName,
  initialUrl = '',
  members,
  recentMessages,
  onQuickSend,
  onClose,
}: WatchTogetherOverlayProps) {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [activeUrl, setActiveUrl] = useState(initialUrl);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [chatDraft, setChatDraft] = useState('');
  const [syncedFlash, setSyncedFlash] = useState(false);

  const totalSec = 360;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!isPlaying || !activeUrl) return;
    const timer = window.setInterval(() => {
      setProgressSec((prev) => (prev + 1 >= totalSec ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeUrl]);

  const membersById = Object.fromEntries(members.map((m) => [m.id, m]));

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    // TODO: wire Supabase Broadcast playback state event
    setActiveUrl(urlInput.trim());
    setProgressSec(0);
    setIsPlaying(true);
    setSyncedFlash(true);
    window.setTimeout(() => setSyncedFlash(false), 1200);
  };

  const handleSync = () => {
    if (!activeUrl) return;
    setSyncedFlash(true);
    window.setTimeout(() => setSyncedFlash(false), 1200);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    onQuickSend(trimmed);
    setChatDraft('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Watch Together in ${roomName || 'your room'}`}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-0 backdrop-blur-md sm:p-4"
    >
      <div className="mrdn-modal-in mrdn-gpu relative flex h-[100dvh] w-full max-w-[1060px] flex-col overflow-hidden rounded-none border-0 bg-gradient-to-b from-white/[0.06] via-[#0b0b12]/94 to-[#060609]/96 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_32px_100px_rgba(0,0,0,0.94)] backdrop-blur-xl sm:h-full sm:max-h-[680px] sm:rounded-[26px] sm:border sm:border-white/[0.1]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
        />

        {/* Top Bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:h-16 sm:px-5 sm:py-0">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-500/15 text-[#22d3ee]">
              <Tv className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[14.5px] font-semibold text-white">
                {roomName ? `Watch Together · ${roomName}` : 'Watch Together'}
              </h2>
              <p className="font-mono text-[10px] text-cyan-200/75">
                {syncedFlash ? 'Synced across room' : 'Live playback sync'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.04] px-2.5 py-1 font-mono text-[10.5px] text-zinc-300 sm:inline-flex">
              <Users className="h-3 w-3 text-[#22d3ee]" />
              {members.length} watching
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Watch Together"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/[0.1] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Theater Split: Player + Chat Peek */}
        <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
          {/* Theater Stage */}
          <div className="flex flex-1 flex-col p-5">
            {/* URL Input Placeholder */}
            <form onSubmit={handleLoadUrl} className="mb-3 flex items-center gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste YouTube or video URL to sync..."
                className="h-9 flex-1 rounded-xl border border-white/[0.1] bg-black/45 px-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-cyan-400/50 md:text-xs"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-white px-3.5 text-xs font-semibold text-[#050508] transition hover:bg-zinc-200"
              >
                Load
              </button>
            </form>

            {/* Screen Placeholder */}
            <div className="relative flex flex-1 min-h-[220px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/[0.09] bg-[#040407]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-12 -top-12 h-64 w-64 rounded-full bg-indigo-500/20 blur-[90px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -right-10 h-64 w-64 rounded-full bg-cyan-500/18 blur-[90px]"
              />

              <div className="relative z-10 flex flex-col items-center px-6 text-center">
                <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.14] bg-white/[0.06] text-[#22d3ee] shadow-[0_12px_36px_rgba(0,0,0,0.6)]">
                  <Tv className="h-6 w-6" />
                </span>
                <p className="text-sm font-semibold text-white">
                  Synced Theater Screen
                </p>
                <p className="mt-1 max-w-sm truncate font-mono text-[11px] text-zinc-400">
                  {activeUrl}
                </p>
                <p className="mt-2 font-mono text-[10px] text-zinc-500">
                  {/* TODO: mount embedded video player synced via Supabase Broadcast */}
                  {activeUrl ? 'Ready for synchronized video playback' : 'Add a video URL to start'}
                </p>
              </div>
            </div>

            {/* Scrubber & Controls */}
            <div className="mt-3 rounded-2xl border border-white/[0.09] bg-white/[0.03] p-3">
              <div
                className="mb-2.5 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/[0.1]"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  if (activeUrl) setProgressSec(Math.round(ratio * totalSec));
                }}
              >
                <div
                  className="mrdn-progress-bar h-full w-full rounded-full bg-gradient-to-r from-[#22d3ee] to-indigo-400 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `scaleX(${progressSec / totalSec})` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((prev) => !prev)}
                    disabled={!activeUrl}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-[#050508] transition hover:bg-zinc-200"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSync}
                    disabled={!activeUrl}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.05] px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.1]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncedFlash ? 'text-[#22d3ee]' : ''}`} />
                    Sync
                  </button>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {formatTrackClock(progressSec)} / {formatTrackClock(totalSec)}
                  </span>
                </div>

                <Volume2 className="h-4 w-4 text-zinc-400" />
              </div>
            </div>
          </div>

          {/* Side-by-side Chat Peek */}
          <div className="flex w-full shrink-0 flex-col border-t border-white/[0.07] bg-black/25 lg:w-[290px] lg:border-l lg:border-t-0">
            <div className="border-b border-white/[0.06] px-4 py-3">
              <p className="text-xs font-semibold text-white">Chat Peek</p>
            </div>
            <div className="meridian-scroll flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {recentMessages.length === 0 ? (
                <p className="py-5 text-center text-[12px] text-zinc-400">No messages yet</p>
              ) : recentMessages.slice(-6).map((msg) => {
                const author = membersById[msg.authorId];
                const preview =
                  msg.content ||
                  msg.poll?.question ||
                  msg.watchInvite?.title ||
                  msg.gameInvite?.label ||
                  (msg.voiceNote ? 'Voice note' : msg.attachment?.name) ||
                  'Message';
                return (
                  <div key={msg.id} className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-cyan-200">
                        {author?.name ?? 'User'}
                      </span>
                      <span className="font-mono text-[9.5px] text-zinc-500">
                        {formatExactTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-zinc-200">{preview}</p>
                  </div>
                );
              })}
            </div>
            <form onSubmit={handleSendChat} className="flex items-center gap-1.5 border-t border-white/[0.06] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="React in chat..."
                className="h-9 flex-1 rounded-xl border border-white/[0.1] bg-black/45 px-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-cyan-400/50 md:text-xs"
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                aria-label="Send chat message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#050508] transition hover:bg-zinc-200 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Interactive Live Poll Card & Quick Poll Creator Popover                    */
/* -------------------------------------------------------------------------- */

export const PollCard = React.memo(function PollCard({
  poll,
  barGradientClass,
  onVote,
}: {
  poll: PollPayload;
  barGradientClass: string;
  onVote: (optionId: string) => void;
}) {
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);

  return (
    <div className="w-full min-w-0 max-w-[380px] rounded-2xl border border-white/[0.07] border-t-white/[0.10] bg-white/[0.03] p-4 antialiased shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-white/75">
            <BarChart2 className="h-3.5 w-3.5" />
          </span>
          <p className="min-w-0 break-words text-[13.5px] font-semibold leading-snug tracking-tight text-white/95">
            {poll.question}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVote(opt.id)}
              className={`group relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left transition-[transform,border-color,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                opt.votedByMe
                  ? 'border-white/[0.18] bg-white/[0.05]'
                  : 'border-white/[0.07] bg-black/30 hover:border-white/[0.14]'
              }`}
            >
              <div
                aria-hidden="true"
                className={`mrdn-progress-bar pointer-events-none absolute inset-0 bg-gradient-to-r transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${barGradientClass}`}
                style={{ transform: `scaleX(${pct / 100})`, opacity: opt.votedByMe ? 0.52 : 0.2 }}
              />
              <div className="relative z-10 flex items-center justify-between gap-3 text-[12.5px]">
                <span className="flex min-w-0 items-center gap-1.5 font-medium tracking-tight text-white/95">
                  {opt.votedByMe && (
                    <Check className="mrdn-presence-pop h-3.5 w-3.5 shrink-0 text-white" />
                  )}
                  <span className="break-words text-left">{opt.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-white/60">
                  {pct}% · {opt.votes}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <p className="mt-3 font-mono text-[10px] tabular-nums text-white/40">
        {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} · Click to change vote
      </p>
    </div>
  );
});

export function PollCreatorPopover({
  onCreatePoll,
  onClose,
}: {
  onCreatePoll: (question: string, options: string[]) => void;
  onClose: () => void;
}) {
  const [question, setQuestion] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');

  const validOptions = [opt1, opt2, opt3].map((s) => s.trim()).filter(Boolean);
  const canSubmit = question.trim().length > 0 && validOptions.length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onCreatePoll(question.trim(), validOptions);
    onClose();
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mrdn-preview-in mrdn-gpu absolute bottom-full left-0 z-50 mb-3 w-[280px] max-w-[calc(100vw-24px)] rounded-2xl border border-white/[0.1] border-t-white/[0.14] bg-[#0b0b10]/95 p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.9)] backdrop-blur-xl"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-xs font-semibold text-white">Create Poll</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close poll creator"
          className="text-zinc-400 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <input
          type="text"
          autoFocus
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question..."
          className="h-9 w-full rounded-lg border border-white/[0.1] bg-black/45 px-2.5 text-base text-white outline-none placeholder:text-zinc-500 focus:border-indigo-400/50 md:h-8.5 md:text-xs"
        />
        <input
          type="text"
          value={opt1}
          onChange={(e) => setOpt1(e.target.value)}
          placeholder="Option 1"
          className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/35 px-2.5 text-base text-white outline-none placeholder:text-zinc-500 focus:border-white/[0.22] md:h-8 md:text-xs"
        />
        <input
          type="text"
          value={opt2}
          onChange={(e) => setOpt2(e.target.value)}
          placeholder="Option 2"
          className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/35 px-2.5 text-base text-white outline-none placeholder:text-zinc-500 focus:border-white/[0.22] md:h-8 md:text-xs"
        />
        <input
          type="text"
          value={opt3}
          onChange={(e) => setOpt3(e.target.value)}
          placeholder="Option 3 (optional)"
          className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/35 px-2.5 text-base text-white outline-none placeholder:text-zinc-500 focus:border-white/[0.22] md:h-8 md:text-xs"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="mt-1 h-8 w-full rounded-lg bg-white text-xs font-semibold text-[#050508] transition hover:bg-zinc-200 disabled:opacity-40"
        >
          Post Poll
        </button>
      </form>
    </div>
  );
}
