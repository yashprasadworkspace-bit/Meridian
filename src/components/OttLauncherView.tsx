'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Film,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Smartphone,
  Timer,
} from 'lucide-react';
import {
  JioHotstarAppIcon,
  NetflixAppIcon,
  PrimeVideoAppIcon,
  type OttPlatform,
} from '@/src/components/WatchPlatformBar';
import { OTT_LAUNCHER_DATA, formatPlaybackTime } from '@/src/lib/watch-catalog';
import { playCountdownTickSound } from '@/src/lib/sounds';

export interface OttLauncherViewProps {
  platform: OttPlatform;
  roomName: string;
  hostName: string;
  countdownSounds?: boolean;
  showSideChat: boolean;
  onToggleSideChat: () => void;
  onNotify: (text: string) => void;
  onPlayingChange?: (playing: boolean) => void;
  onAnnounceAction: (message: string) => void;
  sideChatSlot?: React.ReactNode;
}

export function OttLauncherView({
  platform,
  roomName,
  hostName,
  countdownSounds = true,
  showSideChat,
  onToggleSideChat,
  onNotify,
  onPlayingChange,
  onAnnounceAction,
  sideChatSlot,
}: OttLauncherViewProps) {
  const info = OTT_LAUNCHER_DATA[platform];

  const [nowWatching, setNowWatching] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [countdownValue, setCountdownValue] = useState<number | 'GO' | null>(null);

  const countdownTimersRef = useRef<number[]>([]);

  useEffect(() => {
    setNowWatching('');
    setCustomTitle('');
  }, [platform]);

  useEffect(() => {
    onPlayingChange?.(timerRunning);
  }, [timerRunning, onPlayingChange]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const clearCountdownTimers = () => {
    countdownTimersRef.current.forEach((t) => window.clearTimeout(t));
    countdownTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearCountdownTimers();
  }, []);

  const handleStartCountdown = () => {
    if (!nowWatching.trim()) {
      onNotify('Set a title before starting the shared countdown.');
      return;
    }
    if (countdownValue !== null) {
      clearCountdownTimers();
      setCountdownValue(null);
      onNotify('Countdown canceled');
      return;
    }

    setTimerRunning(false);
    setElapsedSeconds(0);
    setCountdownValue(3);
    if (countdownSounds) playCountdownTickSound(false);

    const t2 = window.setTimeout(() => {
      setCountdownValue(2);
      if (countdownSounds) playCountdownTickSound(false);
    }, 900);

    const t1 = window.setTimeout(() => {
      setCountdownValue(1);
      if (countdownSounds) playCountdownTickSound(false);
    }, 1800);

    const tGo = window.setTimeout(() => {
      setCountdownValue('GO');
      if (countdownSounds) playCountdownTickSound(true);
      setTimerRunning(true);
      onAnnounceAction(
        `Start Together 3…2…1 GO! Watching ${nowWatching} on ${info.title}`
      );
      onNotify(`Synced start on ${info.title}!`);
    }, 2700);

    const tClear = window.setTimeout(() => {
      setCountdownValue(null);
    }, 3700);

    countdownTimersRef.current = [t2, t1, tGo, tClear];
  };

  const handlePickTitle = (title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setNowWatching(clean);
    onAnnounceAction(`Now Watching on ${info.title}: ${clean}`);
    onNotify(`Room Now Watching: ${clean}`);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    handlePickTitle(customTitle);
    setCustomTitle('');
  };

  const renderPlatformLogo = () => {
    if (platform === 'netflix') return <NetflixAppIcon />;
    if (platform === 'prime') return <PrimeVideoAppIcon />;
    return <JioHotstarAppIcon />;
  };

  return (
    <div
      className={`grid min-h-0 flex-1 grid-cols-1 gap-3 ${
        showSideChat ? 'md:grid-cols-[1fr_240px]' : ''
      }`}
    >
      <div className="flex flex-col gap-3">
        {/* Sleek In-App Launcher Card */}
        <div
          style={{ boxShadow: info.glowStyle }}
          className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-[22px] border border-[#161e2f]/[0.08] bg-white/85 p-4 sm:p-5 dark:border-white/[0.10] dark:bg-[#1B1E23]/92"
        >
          {/* Countdown Banner / Overlay when active */}
          {countdownValue !== null && (
            <div className="mrdn-backdrop-in absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#161e2f]/80 p-5 text-center text-white backdrop-blur-xl dark:bg-[#0D0F13]/88">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#B6B0A4]">
                Start Together in
              </p>
              <div
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-[54px] font-extrabold leading-none tracking-tight text-[#F2F0EC]"
              >
                {countdownValue === 'GO' ? 'GO!' : `${countdownValue}…`}
              </div>
              <p className="max-w-xs truncate text-[12.5px] text-[#B6B0A4]">
                {info.title} · {nowWatching}
              </p>
              <button
                type="button"
                onClick={handleStartCountdown}
                className="mt-2 rounded-full border border-white/20 bg-white/10 px-4 py-1 text-[11.5px] font-semibold text-white hover:bg-white/20"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Vertical Stack Header */}
          <div className="flex flex-col gap-4 w-full">
            {/* Platform launcher header */}
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl shadow-md">
                {renderPlatformLogo()}
              </span>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h3 className="text-lg font-semibold text-[#161e2f] dark:text-white whitespace-nowrap">
                  {info.title} Launcher
                </h3>
              </div>
            </div>

            {/* Row 2: Full-width description */}
            <p className="text-sm text-[#384358] dark:text-zinc-400 leading-relaxed w-full">
              Launch {info.title} in one click, pick your title, and hit Start Together.
            </p>

            {/* Row 3: Action buttons on their own row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={info.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  onAnnounceAction(
                    nowWatching ? `Opened ${info.title} for "${nowWatching}"` : `Opened ${info.title}`
                  );
                  onNotify(`Opening ${info.title}...`);
                }}
                className="mrdn-light-sweep inline-flex h-10 items-center gap-2 rounded-full bg-[#161e2f] px-4 text-[12.5px] font-semibold text-white shadow-md transition-transform hover:bg-[#242f49] active:scale-[0.97] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white"
              >
                <span>Open {info.title} Website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <a
                href={info.deepLinkUrl}
                onClick={() => onNotify(`Launching ${info.title} app...`)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#161e2f]/[0.12] bg-white/80 px-3.5 text-[12px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Open App</span>
              </a>
            </div>
          </div>

          {/* Room Now Watching Display + Quick Selector */}
          <div className="space-y-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.04] p-3.5 dark:border-white/[0.08] dark:bg-[#2B343B]/65">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Film className="h-3.5 w-3.5 shrink-0 text-[#541a2e] dark:text-[#B6B0A4]" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
                  Now Watching in {roomName}
                </span>
              </div>
              <span className="truncate rounded-full border border-[#541a2e]/20 bg-[#541a2e]/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#541a2e] dark:border-[#B6B0A4]/30 dark:bg-[#B6B0A4]/15 dark:text-[#F2F0EC]">
                {nowWatching || 'No title set'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {info.nowWatchingPicks.map((pick) => {
                const selected = nowWatching === pick;
                return (
                  <button
                    key={pick}
                    type="button"
                    onClick={() => handlePickTitle(pick)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                      selected
                        ? 'border-[#161e2f] bg-[#161e2f] text-white dark:border-[#B6B0A4] dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                        : 'border-[#161e2f]/[0.08] bg-white/80 text-[#384358] hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    <span>{pick}</span>
                  </button>
                );
              })}
            </div>
            {info.nowWatchingPicks.length === 0 && !nowWatching && (
              <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                Set a title to share what your room is watching.
              </p>
            )}

            <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 pt-0.5">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={`Or set custom ${info.title} show/movie...`}
                className="h-8 min-w-0 flex-1 rounded-full border border-[#161e2f]/[0.08] bg-white px-3 text-[12px] text-[#161e2f] outline-none placeholder:text-[#384358]/65 dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/55"
              />
              <button
                type="submit"
                disabled={!customTitle.trim()}
                className="h-8 shrink-0 rounded-full bg-[#161e2f] px-3 text-[11.5px] font-semibold text-white disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
              >
                Set Title
              </button>
            </form>
          </div>

          {/* Synced Watch Countdown CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#161e2f]/[0.08] bg-white/75 px-4 py-3 dark:border-white/[0.08] dark:bg-[#2B343B]/80">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                Synced Watch Countdown
              </p>
              <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                Everyone hits Play on {info.title} when {hostName || 'the host'} starts the 3…2…1 timer.
              </p>
            </div>
            <button
              type="button"
              onClick={handleStartCountdown}
              disabled={!nowWatching.trim()}
              className="mrdn-light-sweep inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#059669] px-4 text-[12px] font-semibold text-white shadow-sm transition-transform hover:bg-[#047857] active:scale-[0.96] dark:bg-[#10B981] dark:text-[#1B1E23] dark:hover:bg-[#34D399]"
            >
              <Timer className="h-3.5 w-3.5" />
              <span>Start Together in 3…2…1</span>
            </button>
          </div>
        </div>

        {/* Play/Pause Sync Timer Bar */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 py-2 dark:border-white/[0.08] dark:bg-[#1B1E23]/80">
          <button
            type="button"
            onClick={() => {
              setTimerRunning((prev) => {
                const next = !prev;
                onNotify(
                  next
                    ? `Timer resumed at ${formatPlaybackTime(elapsedSeconds)}`
                    : `Timer paused at ${formatPlaybackTime(elapsedSeconds)}`
                );
                return next;
              });
            }}
            aria-label={timerRunning ? 'Pause sync timer' : 'Start sync timer'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161e2f] text-white transition-transform hover:bg-[#242f49] active:scale-[0.95] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
          >
            {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setElapsedSeconds((s) => Math.max(0, s - 10))}
            aria-label="Rewind timer 10 seconds"
            className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-[#161e2f]/[0.08] bg-white px-2 text-[11px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>10s</span>
          </button>

          <button
            type="button"
            onClick={() => setElapsedSeconds((s) => s + 10)}
            aria-label="Forward timer 10 seconds"
            className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-[#161e2f]/[0.08] bg-white px-2 text-[11px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <span>10s</span>
            <RotateCw className="h-3 w-3" />
          </button>

          <div className="flex flex-1 items-center gap-2 px-1">
            <span className="font-mono text-[13px] font-bold tabular-nums text-[#161e2f] dark:text-[#F2F0EC]">
              {formatPlaybackTime(elapsedSeconds)}
            </span>
            <span className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
              {timerRunning ? 'Synced room timer running' : 'Timer paused'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setElapsedSeconds(0);
              onNotify('Timer reset to 0:00');
            }}
            className="inline-flex h-8 shrink-0 items-center rounded-full border border-[#161e2f]/[0.08] bg-white px-2.5 text-[11px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={onToggleSideChat}
            className="inline-flex h-8 shrink-0 items-center rounded-full border border-[#161e2f]/[0.08] bg-white px-2.5 text-[11px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            {showSideChat ? 'Focus' : 'Chat'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (countdownSounds) playCountdownTickSound(true);
              onAnnounceAction(
                `Synced ${info.title} (${nowWatching}) at ${formatPlaybackTime(elapsedSeconds)}`
              );
              onNotify(`Synced timestamp ${formatPlaybackTime(elapsedSeconds)}`);
            }}
            style={{ borderColor: 'rgba(var(--meridian-accent-rgb), 0.4)' }}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border bg-white px-3 text-[11.5px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {showSideChat && sideChatSlot}
    </div>
  );
}
