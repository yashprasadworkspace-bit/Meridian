'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  WATCH_CATEGORIES,
  YOUTUBE_CATALOG,
  extractYouTubeVideoId,
  findCatalogItemByUrlOrId,
  formatPlaybackTime,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  searchYouTubeCatalog,
  type WatchCategory,
  type YouTubeCatalogItem,
} from '@/src/lib/watch-catalog';
import { playCountdownTickSound } from '@/src/lib/sounds';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  loadVideoById: (videoId: string) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal | null> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const existingReady = window.onYouTubeIframeAPIReady;
    const timeoutId = window.setTimeout(() => {
      resolve(window.YT && typeof window.YT.Player === 'function' ? window.YT : null);
    }, 6000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      existingReady?.();
      resolve(window.YT ?? null);
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeoutId);
        resolve(null);
      };
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export interface YouTubePlayerViewProps {
  countdownSounds?: boolean;
  showSideChat: boolean;
  onToggleSideChat: () => void;
  onNotify: (text: string) => void;
  onPlayingChange?: (playing: boolean) => void;
  onAddToQueue?: (title: string, url: string) => void;
  onAnnounceVideo?: (title: string) => void;
  sideChatSlot?: React.ReactNode;
}

export function YouTubePlayerView({
  countdownSounds = true,
  showSideChat,
  onToggleSideChat,
  onNotify,
  onPlayingChange,
  onAddToQueue,
  onAnnounceVideo,
  sideChatSlot,
}: YouTubePlayerViewProps) {
  const [activeVideo, setActiveVideo] = useState<{
    id: string;
    title: string;
    channel: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | WatchCategory>('All');
  const [linkedPreview, setLinkedPreview] = useState<{
    id: string;
    title: string;
    channel: string;
  } | null>(null);

  const [playerReady, setPlayerReady] = useState(false);
  const [useFallbackIframe, setUseFallbackIframe] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const activeIdRef = useRef(activeVideo?.id ?? '');
  activeIdRef.current = activeVideo?.id ?? '';

  useEffect(() => {
    onPlayingChange?.(isPlaying);
  }, [isPlaying, onPlayingChange]);

  // Mount YouTube IFrame Player API
  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;
      if (!YT || typeof YT.Player !== 'function') {
        setUseFallbackIframe(true);
        return;
      }

      hostRef.current.innerHTML = '';
      const mountNode = document.createElement('div');
      mountNode.style.width = '100%';
      mountNode.style.height = '100%';
      hostRef.current.appendChild(mountNode);

      const player = new YT.Player(mountNode, {
        videoId: activeIdRef.current,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 0,
          rel: 0,
          modestbranding: 1,
          controls: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (ev) => {
            if (cancelled) return;
            playerRef.current = ev.target;
            setPlayerReady(true);
            setUseFallbackIframe(false);
            ev.target.setVolume(volume);
            const dur = ev.target.getDuration();
            if (Number.isFinite(dur) && dur > 0) setDuration(dur);
          },
          onStateChange: (ev) => {
            if (cancelled) return;
            const state = ev.data;
            const playingCode = YT.PlayerState?.PLAYING ?? 1;
            const pausedCode = YT.PlayerState?.PAUSED ?? 2;
            const endedCode = YT.PlayerState?.ENDED ?? 0;
            if (state === playingCode) {
              setIsPlaying(true);
              const dur = ev.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
            } else if (state === pausedCode || state === endedCode) {
              setIsPlaying(false);
            }
          },
          onError: () => {
            if (!cancelled) {
              onNotify('Could not embed this video. Try another URL.');
            }
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      playerRef.current = null;
    };
  }, []);

  // Poll live time from YT Player
  useEffect(() => {
    if (!playerReady) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const cur = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(cur)) setCurrentTime(cur);
        if (Number.isFinite(dur) && dur > 0) setDuration(dur);
      } catch {
        // Ignore transient player polling errors
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [playerReady]);

  // Smart URL handling when user drops or pastes a YouTube link into the search bar
  const detectedVideoId = useMemo(() => extractYouTubeVideoId(searchQuery), [searchQuery]);

  useEffect(() => {
    if (!detectedVideoId) {
      setLinkedPreview(null);
      return;
    }
    const existing = findCatalogItemByUrlOrId(detectedVideoId);
    if (existing) {
      setLinkedPreview({
        id: existing.id,
        title: existing.title,
        channel: existing.channel,
      });
      return;
    }

    setLinkedPreview({
      id: detectedVideoId,
      title: `YouTube Video (${detectedVideoId})`,
      channel: 'Direct Link',
    });

    const controller = new AbortController();
    fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        getYouTubeWatchUrl(detectedVideoId)
      )}&format=json`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { title?: string; author_name?: string } | null) => {
        if (data?.title) {
          setLinkedPreview({
            id: detectedVideoId,
            title: data.title,
            channel: data.author_name || 'YouTube',
          });
        }
      })
      .catch(() => {
        // Ignore aborted or blocked oEmbed requests
      });

    return () => controller.abort();
  }, [detectedVideoId]);

  const filteredCatalog = useMemo(
    () => searchYouTubeCatalog(detectedVideoId ? '' : searchQuery, selectedCategory),
    [detectedVideoId, searchQuery, selectedCategory]
  );

  const playVideoNow = useCallback(
    (item: { id: string; title: string; channel: string }) => {
      setActiveVideo(item);
      setCurrentTime(0);
      setIsPlaying(true);

      const player = playerRef.current;
      if (player && playerReady) {
        try {
          player.loadVideoById(item.id);
          player.playVideo();
        } catch {
          // Fallback handled by state
        }
      }
      if (countdownSounds) {
        playCountdownTickSound(true);
      }
      onAnnounceVideo?.(item.title);
      onNotify(`Now playing: ${item.title}`);
    },
    [countdownSounds, onAnnounceVideo, onNotify, playerReady]
  );

  const handleTogglePlay = () => {
    if (!activeVideo) return;
    const player = playerRef.current;
    if (player && playerReady) {
      try {
        if (isPlaying) {
          player.pauseVideo();
          setIsPlaying(false);
          onNotify('Paused for everyone');
        } else {
          player.playVideo();
          setIsPlaying(true);
          onNotify('Resumed for everyone');
        }
        return;
      } catch {
        // Fall through
      }
    }
    setIsPlaying((prev) => {
      const next = !prev;
      onNotify(next ? 'Resumed for everyone' : 'Paused for everyone');
      return next;
    });
  };

  const handleSeekTo = (seconds: number) => {
    if (!activeVideo) return;
    const maxTime = duration > 0 ? duration : Math.max(seconds, 100);
    const clamped = Math.max(0, Math.min(maxTime, seconds));
    setCurrentTime(clamped);
    const player = playerRef.current;
    if (player && playerReady) {
      try {
        player.seekTo(clamped, true);
      } catch {
        // Ignore seek error
      }
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, nextVol));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    const player = playerRef.current;
    if (player && playerReady) {
      try {
        if (clamped === 0) {
          player.mute();
        } else {
          if (player.isMuted()) player.unMute();
          player.setVolume(clamped);
        }
      } catch {
        // Ignore volume error
      }
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const player = playerRef.current;
    if (player && playerReady) {
      try {
        if (nextMuted) player.mute();
        else {
          player.unMute();
          player.setVolume(volume || 75);
        }
      } catch {
        // Ignore mute error
      }
    }
  };

  const handleQueueVideo = (item: { id: string; title: string }) => {
    const url = getYouTubeWatchUrl(item.id);
    if (onAddToQueue) {
      onAddToQueue(item.title, url);
    } else {
      onNotify(`Added "${item.title}" to queue`);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (linkedPreview) {
      playVideoNow(linkedPreview);
      return;
    }
    if (filteredCatalog.length > 0) {
      playVideoNow(filteredCatalog[0]);
    }
  };

  const sliderMax = duration > 0 ? duration : 100;

  return (
    <div className="flex flex-col gap-3">
      {/* Search & Browse YouTube Bar */}
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
        <div className="flex h-10 flex-1 items-center gap-2.5 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3.5 focus-within:border-[#541a2e]/50 dark:border-white/[0.09] dark:bg-[#1B1E23]/85 dark:focus-within:border-[#B6B0A4]/55">
          <Search className="h-4 w-4 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search YouTube videos (e.g. lofi, gaming, movies) or drop a link..."
            aria-label="Search YouTube videos"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-[#161e2f] outline-none placeholder:text-[#384358]/70 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/55"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#384358] hover:bg-black/[0.06] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F2F0EC]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {linkedPreview && (
          <button
            type="submit"
            className="mrdn-light-sweep h-10 shrink-0 rounded-full bg-[#161e2f] px-4 text-[12.5px] font-semibold text-white transition-transform hover:bg-[#242f49] active:scale-[0.96] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
          >
            Play Link
          </button>
        )}
      </form>

      {/* Main Player + Side Quick Chat */}
      <div
        className={`grid min-h-0 grid-cols-1 gap-3 ${
          showSideChat ? 'md:grid-cols-[1fr_240px]' : ''
        }`}
      >
        <div className="flex flex-col gap-2.5">
          {/* Embedded YouTube IFrame Player API Viewport */}
          <div className="relative aspect-video w-full overflow-hidden rounded-[22px] border border-[#161e2f]/[0.08] bg-[#111318] dark:border-white/[0.08]">
            {useFallbackIframe && activeVideo ? (
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.id}?rel=0&modestbranding=1`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            ) : (
              <>
                <div ref={hostRef} className="h-full w-full" />
                {!activeVideo && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#111318] px-5 text-center text-sm text-[#B6B0A4]">
                    No video selected
                  </div>
                )}
              </>
            )}
          </div>

          {/* Now Playing Title + Live Time */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                {activeVideo?.title ?? 'No video selected'}
              </p>
              <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                {activeVideo?.channel ?? ''}
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-[#161e2f] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
              {formatPlaybackTime(currentTime)}
              {duration > 0 ? ` / ${formatPlaybackTime(duration)}` : ''}
            </span>
          </div>

          {/* Full Transport Control Bar: Play/Pause, -10s/+10s, Seek, Volume, Sync, Chat */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 py-2 dark:border-white/[0.08] dark:bg-[#1B1E23]/80">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!activeVideo}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161e2f] text-white transition-[transform,background-color] hover:bg-[#242f49] active:scale-[0.95] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => handleSeekTo(currentTime - 10)}
              disabled={!activeVideo}
              aria-label="Rewind 10 seconds"
              title="-10s"
              className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-[#161e2f]/[0.08] bg-white px-2 text-[11px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] active:scale-[0.95] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>10s</span>
            </button>

            <button
              type="button"
              onClick={() => handleSeekTo(currentTime + 10)}
              disabled={!activeVideo}
              aria-label="Forward 10 seconds"
              title="+10s"
              className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-[#161e2f]/[0.08] bg-white px-2 text-[11px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] active:scale-[0.95] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
            >
              <span>10s</span>
              <RotateCw className="h-3 w-3" />
            </button>

            <input
              type="range"
              min={0}
              max={sliderMax}
              value={Math.min(currentTime, sliderMax)}
              onChange={(e) => handleSeekTo(Number(e.target.value))}
              disabled={!activeVideo}
              aria-label="Seek timeline"
              className="h-1.5 min-w-[90px] flex-1 cursor-pointer appearance-none rounded-full bg-black/15 accent-[#541a2e] dark:bg-white/15 dark:accent-[#B6B0A4]"
            />

            {/* Volume Toggle & Compact Slider */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Unmute volume' : 'Mute volume'}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-white text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="hidden h-1 w-14 cursor-pointer appearance-none rounded-full bg-black/15 accent-[#541a2e] sm:block dark:bg-white/15 dark:accent-[#B6B0A4]"
              />
            </div>

            <button
              type="button"
              onClick={onToggleSideChat}
              className="inline-flex h-8 shrink-0 items-center rounded-full border border-[#161e2f]/[0.08] bg-white px-2.5 text-[11px] font-medium text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.06] active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
            >
              {showSideChat ? 'Focus' : 'Chat'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!activeVideo) return;
                if (countdownSounds) playCountdownTickSound(true);
                onNotify(`Synced room at ${formatPlaybackTime(currentTime)}`);
              }}
              disabled={!activeVideo}
              style={{ borderColor: 'rgba(var(--meridian-accent-rgb), 0.4)' }}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border bg-white px-3 text-[11.5px] font-medium text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.06] active:scale-[0.96] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {showSideChat && sideChatSlot}
      </div>

      {/* Smart Link Preview Card (when a YouTube URL is pasted into Search) */}
      {linkedPreview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#541a2e]/25 bg-white/85 p-3 dark:border-[#B6B0A4]/30 dark:bg-[#1B1E23]/85">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img
              src={getYouTubeThumbnailUrl(linkedPreview.id)}
              alt={linkedPreview.title}
              className="h-12 w-20 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
                Detected YouTube Link
              </p>
              <p className="truncate text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                {linkedPreview.title}
              </p>
              <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                {linkedPreview.channel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleQueueVideo(linkedPreview)}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#161e2f]/[0.1] bg-white px-3 text-[11.5px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.1] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add to Queue</span>
            </button>
            <button
              type="button"
              onClick={() => playVideoNow(linkedPreview)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#161e2f] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Picks / Categories & Clickable Video Cards */}
      <div className="space-y-2.5 pt-0.5">
        <div className="flex items-center justify-between gap-2">
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
            {WATCH_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                    active
                      ? 'border-[#161e2f] bg-[#161e2f] text-white dark:border-[#B6B0A4] dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                      : 'border-[#161e2f]/[0.08] bg-white/75 text-[#384358] hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
          <span className="hidden shrink-0 text-[11px] font-medium text-[#384358] sm:inline dark:text-[#B6B0A4]/75">
            {filteredCatalog.length} {filteredCatalog.length === 1 ? 'pick' : 'picks'}
          </span>
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#161e2f]/15 bg-white/50 px-4 py-5 text-center dark:border-white/[0.1] dark:bg-[#1B1E23]/55">
            <p className="text-[12.5px] text-[#384358] dark:text-[#B6B0A4]">
              No recommended videos are available. Paste a YouTube URL above to play a video.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((video: YouTubeCatalogItem) => {
              const isSelected = activeVideo?.id === video.id;
              return (
                <div
                  key={video.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => playVideoNow(video)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      playVideoNow(video);
                    }
                  }}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-[transform,opacity] duration-150 ${
                    isSelected
                      ? 'border-[#541a2e]/50 bg-white shadow-md dark:border-[#B6B0A4]/55 dark:bg-[#1B1E23]'
                      : 'border-[#161e2f]/[0.08] bg-white/75 hover:border-[#161e2f]/20 hover:bg-white dark:border-white/[0.08] dark:bg-[#1B1E23]/75 dark:hover:border-white/20 dark:hover:bg-[#1B1E23]'
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-[#111318]">
                    <img
                      src={getYouTubeThumbnailUrl(video.id)}
                      alt={video.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-sm">
                      {video.durationLabel}
                    </span>
                    {isSelected && (
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#059669] px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                        <Play className="h-2.5 w-2.5 fill-current" />
                        Playing
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                    <div>
                      <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-[#161e2f] dark:text-[#F2F0EC]">
                        {video.title}
                      </p>
                      <p className="mt-0.5 truncate text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
                        {video.channel} · {video.category}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-0.5">
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#541a2e] dark:text-[#B6B0A4]">
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Click to play</span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQueueVideo(video);
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-[#161e2f]/[0.1] bg-[#161e2f]/[0.05] px-2.5 text-[10.5px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f] hover:text-white active:scale-[0.95] dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#B6B0A4] dark:hover:text-[#1B1E23]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add to Queue</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
