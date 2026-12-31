'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Lock,
  LogOut,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import { OttLauncherView } from './OttLauncherView';
import { WatchPlatformBar, type OttPlatform, type WatchPlatform } from './WatchPlatformBar';
import { YouTubePlayerView } from './YouTubePlayerView';
import type { WatchVibePreset } from './WelcomeOnboarding';
import {
  PROFILE_ACCENT_SWATCHES,
  PROFILE_BANNER_PRESETS,
  getBannerPreset,
} from '@/src/components/FriendsAndActivity';
import { HOBBY_OPTIONS } from '@/src/components/MeridianMomentsFeed';
import {
  GlassMediaTile,
  MonogramBadge,
  getMonogramInitials,
  type MonogramTone,
} from '@/src/components/MonogramBadge';
import { getCameraFilterCss } from '@/src/lib/camera-utils';
import { deriveRoomKeyId, deriveSafetyCodeGroups } from '@/src/lib/encryption';
import {
  CALL_PEERS,
  MERIDIAN_INVITE_CODE,
  MONOGRAM_TONE_CHOICES,
  type ChatFilter,
  type MediaStackItem,
  type NotificationPref,
  type StoryUser,
} from '@/src/lib/meridian-chat-data';
import {
  formatExactDateTime,
  formatExactTime,
  nowISO,
} from '@/src/lib/date';

const STORY_SLIDE_MS = 5000;

/* -------------------------------------------------------------------------- */
/* Full-Screen Story Viewer (merisnap / meriac)                               */
/* -------------------------------------------------------------------------- */

export function StoryViewerModal({
  story,
  onReply,
  onDeleteSlide,
  onClose,
}: {
  story: StoryUser;
  onReply: (story: StoryUser, text: string) => void;
  onDeleteSlide?: (storyId: string, slideId: string) => void;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [viewersOpen, setViewersOpen] = useState(false);
  const [reactionCount, setReactionCount] = useState(0);
  const [floatingBursts, setFloatingBursts] = useState<{ id: number; emoji: string; left: number }[]>([]);
  const lastTapRef = useRef<number>(0);

  const slides = story.slides;
  const activeSlide = slides[Math.min(index, Math.max(0, slides.length - 1))];

  const handleReactBurst = (emoji: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const left = 18 + Math.floor(Math.random() * 64);
    setReactionCount((c) => c + 1);
    setFloatingBursts((prev) => [...prev.slice(-6), { id, emoji, left }]);
    window.setTimeout(() => {
      setFloatingBursts((prev) => prev.filter((item) => item.id !== id));
    }, 1100);
  };

  const handleStageTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      handleReactBurst('❤️');
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const goPrev = () => {
    if (index > 0) setIndex((prev) => prev - 1);
    setRunKey((k) => k + 1);
  };

  const goNext = () => {
    if (index + 1 < slides.length) {
      setIndex((prev) => prev + 1);
      setRunKey((k) => k + 1);
    } else {
      onClose();
    }
  };

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onReply(story, trimmed);
    setReplyText('');
    onClose();
  };

  if (!activeSlide) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${story.name} story`}
      data-keep-dark="true"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/90 p-0 backdrop-blur-2xl sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={() => setIsPaused(true)}
        onPointerUp={() => setIsPaused(false)}
        onPointerLeave={() => setIsPaused(false)}
        className="mrdn-modal-in relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#111318] sm:h-[min(86dvh,700px)] sm:max-w-[410px] sm:rounded-[32px] sm:border sm:border-white/[0.14] sm:shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
      >
        <div className="absolute inset-0">
          <GlassMediaTile
            surfaceMode="media"
            title={activeSlide.caption || story.name}
            subtitle={activeSlide.mediaUrl ? undefined : story.name}
            initials={activeSlide.mediaUrl ? undefined : activeSlide.initials}
            gradient={activeSlide.gradient}
            accentGlow={activeSlide.accentGlow}
            mediaUrl={activeSlide.mediaUrl}
            mediaType={activeSlide.mediaType === 'video' ? 'video' : 'image'}
            filterCss={activeSlide.filter ? getCameraFilterCss(activeSlide.filter) : undefined}
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/68 via-transparent to-black/82"
        />

        <div className="relative z-20 px-4 pt-4">
          <div className="mb-3 flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <div key={s.id} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/25">
                {idx < index ? (
                  <div className="h-full w-full rounded-full bg-[#f59e0b]" />
                ) : idx === index ? (
                  <div
                    key={`${s.id}-${runKey}`}
                    className="mrdn-progress-bar h-full w-full rounded-full bg-white"
                    style={{
                      animation: `mrdn-progress-sweep ${STORY_SLIDE_MS}ms linear forwards`,
                      animationPlayState: isPaused ? 'paused' : 'running',
                    }}
                    onAnimationEnd={goNext}
                  />
                ) : null}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <MonogramBadge
                name={story.name}
                initials={story.initials}
                tone={story.tone}
                sizeClassName="h-9 w-9"
                textClassName="text-[11px]"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[13.5px] font-semibold text-[#f8fafc]">{story.name}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {story.isLive ? 'LIVE' : 'ACTIVE'}
                  </span>
                  {story.streakDays ? (
                    <span
                      title={`${story.streakDays}-day hangout streak`}
                      className="rounded-full border border-amber-400/30 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums text-[#f59e0b]"
                    >
                      {story.streakDays}d
                    </span>
                  ) : null}
                </div>
                <p className="text-[11px] text-[#b6c0d0]">{activeSlide.timestamp}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {activeSlide.mediaUrl && (
                <a
                  href={activeSlide.mediaUrl}
                  download={`meridian-story-${activeSlide.id}.${activeSlide.mediaType === 'video' ? 'webm' : 'jpg'}`}
                  aria-label="Save story to device"
                  title="Save story"
                  onClick={(e) => e.stopPropagation()}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-[#F2F0EC] backdrop-blur-md transition-colors hover:bg-black/65"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              )}
              {story.isMe && onDeleteSlide && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSlide(story.id, activeSlide.id);
                    if (slides.length <= 1) onClose();
                    else setIndex((i) => Math.max(0, Math.min(i, slides.length - 2)));
                  }}
                  aria-label="Delete slide"
                  title="Delete slide"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-rose-300 backdrop-blur-md transition-colors hover:bg-rose-500/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close story"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-[transform,background-color] duration-150 hover:bg-black/70 active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div onClick={handleStageTap} className="relative z-10 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous story"
            className="absolute inset-y-0 left-0 w-1/3 cursor-pointer"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next story"
            className="absolute inset-y-0 right-0 w-1/3 cursor-pointer"
          />
        </div>

        {/* Floating Emoji Burst Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-28 z-30 h-44 overflow-hidden"
        >
          {floatingBursts.map((burst) => (
            <span
              key={burst.id}
              style={{ left: `${burst.left}%` }}
              className="mrdn-float-emoji absolute bottom-0 text-[28px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
            >
              {burst.emoji}
            </span>
          ))}
        </div>

        {/* Seen-by Viewer Sheet for Own Stories */}
        {story.isMe && viewersOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mrdn-sheet-up absolute inset-x-3 bottom-3 z-40 rounded-[26px] border border-white/[0.14] bg-[#1c202a]/96 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[#f8fafc]">
                <Eye className="h-4 w-4 text-[#f59e0b]" />
                <span>{CALL_PEERS.length > 0 ? `Seen by ${CALL_PEERS.length}` : 'No viewers yet'}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewersOpen(false);
                  setIsPaused(false);
                }}
                aria-label="Close viewers"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-[#b6c0d0] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2">
              {CALL_PEERS.length === 0 ? (
                <p className="py-3 text-center text-[12px] text-[#94a3b8]">No viewers yet</p>
              ) : (
                CALL_PEERS.map((viewer) => (
                  <div
                    key={viewer.id}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2"
                  >
                    <MonogramBadge
                      name={viewer.name}
                      initials={viewer.initials}
                      tone={viewer.tone}
                      sizeClassName="h-8 w-8"
                      textClassName="text-[10.5px]"
                    />
                    <span className="text-[13px] font-medium text-[#f8fafc]">{viewer.name}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="relative z-20 space-y-2.5 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5">
          {activeSlide.caption && (
            <p className="rounded-2xl border border-white/[0.14] bg-[#1c202a]/85 px-4 py-2.5 text-[13.5px] leading-snug text-[#f8fafc] backdrop-blur-md">
              {activeSlide.caption}
            </p>
          )}

          {/* Quick Floating Emoji Reactions + Tappable Seen-by Pill on Own Stories */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-2"
          >
            {story.isMe ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewersOpen(true);
                    setIsPaused(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.16] bg-[#1c202a]/85 px-3 py-1.5 text-[12px] font-medium text-[#f8fafc] backdrop-blur-md transition-colors hover:bg-[#252a36]"
                >
                  <Eye className="h-3.5 w-3.5 text-[#f59e0b]" />
                  <span>Seen by {CALL_PEERS.length}</span>
                </button>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-[#1c202a]/85 px-2.5 py-1.5 text-[11.5px] font-medium tabular-nums text-rose-300 backdrop-blur-md">
                  ❤️ {reactionCount}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {['🔥', '❤️', '😂', '👏'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleReactBurst(emoji)}
                    aria-label={`React with ${emoji}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.14] bg-[#1c202a]/85 text-[16px] backdrop-blur-md transition-transform duration-150 hover:scale-110 active:scale-90"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmitReply} className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onFocus={() => setIsPaused(true)}
              onBlur={() => setIsPaused(false)}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${story.name}...`}
              className="h-11 flex-1 rounded-full border border-white/[0.14] bg-[#1c202a]/85 px-4 text-[14px] text-[#f8fafc] outline-none backdrop-blur-md placeholder:text-[#b6c0d0]/70 focus:border-[#f59e0b]/65"
            />
            <button
              type="submit"
              disabled={!replyText.trim()}
              aria-label="Send reply"
              className="mrdn-light-sweep flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#111318] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-amber-50 active:scale-[0.96] disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Full-Screen Media Lightbox Preview                                         */
/* -------------------------------------------------------------------------- */

export function PhotoLightboxModal({
  items,
  initialIndex,
  onClose,
}: {
  items: MediaStackItem[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(initialIndex);
  const current = items[idx] ?? items[0];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && items.length > 1) {
        setIdx((prev) => (prev - 1 + items.length) % items.length);
      }
      if (event.key === 'ArrowRight' && items.length > 1) {
        setIdx((prev) => (prev + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items.length, onClose]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Media preview"
      data-keep-dark="true"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111318]/94 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-2xl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] flex items-center justify-between"
      >
        <span className="rounded-full border border-white/[0.14] bg-[#252a36]/90 px-3 py-1 font-mono text-[11.5px] tabular-nums text-[#f8fafc]">
          {idx + 1} / {items.length}
        </span>
        <div className="flex items-center gap-2">
          {current.url && (
            <a
              href={current.url}
              download={`meridian-media-${idx + 1}.jpg`}
              aria-label="Download media"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-[#252a36]/90 text-[#f8fafc] transition-[transform,background-color] hover:bg-[#303748] active:scale-[0.96]"
            >
              <Download className="h-4 w-4" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-[#252a36]/90 text-[#f8fafc] transition-[transform,background-color] hover:bg-[#303748] active:scale-[0.96]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[82vh] max-w-[90vw] items-center justify-center"
      >
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setIdx((prev) => (prev - 1 + items.length) % items.length)}
            aria-label="Previous item"
            className="absolute -left-14 hidden h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.1] text-white transition-[transform,background-color] hover:bg-white/[0.18] active:scale-[0.96] sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          className={`relative overflow-hidden rounded-[28px] border border-white/[0.12] shadow-[0_32px_100px_rgba(0,0,0,0.9)] ${
            current.url ? 'max-h-[78vh] max-w-[86vw]' : 'h-[360px] w-[300px] sm:h-[420px] sm:w-[340px]'
          }`}
        >
          <GlassMediaTile
            surfaceMode="media"
            title={current.label}
            subtitle={current.subtitle}
            initials={current.initials}
            gradient={current.gradient}
            accentGlow={current.accentGlow}
            mediaUrl={current.url}
            mediaType={current.mediaType}
            filterCss={current.filter ? getCameraFilterCss(current.filter) : undefined}
          />
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setIdx((prev) => (prev + 1) % items.length)}
            aria-label="Next item"
            className="absolute -right-14 hidden h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.1] text-white transition-[transform,background-color] hover:bg-white/[0.18] active:scale-[0.96] sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      <p className="mt-4 text-[13.5px] font-medium text-[#f8fafc]">{current.label}</p>
      {current.subtitle && <p className="mt-0.5 text-[12px] text-[#b6c0d0]">{current.subtitle}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Create New Room / Group / Jump to merisnap Modal                           */
/* -------------------------------------------------------------------------- */

export function CreateChatModal({
  defaultMode = 'room',
  onCreate,
  onOpenCamera,
  onClose,
}: {
  defaultMode?: 'dm' | 'room' | 'group';
  onCreate: (payload: {
    name: string;
    isRoom: boolean;
    isGroup: boolean;
    category: Exclude<ChatFilter, 'all'>;
    memberHandles?: string[];
  }) => void;
  onOpenCamera: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [memberHandles, setMemberHandles] = useState('');
  const [mode, setMode] = useState<'dm' | 'room' | 'group'>(defaultMode);
  const [category, setCategory] = useState<Exclude<ChatFilter, 'all'>>(
    defaultMode === 'dm' ? 'dms' : defaultMode === 'room' ? 'rooms' : 'groups'
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (mode === 'dm') {
      onCreate({
        name: trimmed.replace(/^@/, ''),
        isRoom: false,
        isGroup: false,
        category: 'dms',
      });
      onClose();
      return;
    }
    onCreate({
      name: trimmed,
      isRoom: mode === 'room',
      isGroup: true,
      category,
      memberHandles: memberHandles
        .split(',')
        .map((handle) => handle.trim().replace(/^@+/, ''))
        .filter(Boolean),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create new direct message, room, or group"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#161e2f]/35 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xl dark:bg-[#1B1E23]/78"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in w-full max-w-[400px] space-y-4 rounded-[28px] border border-white/85 bg-white/82 p-6 shadow-[0_28px_80px_rgba(22,30,47,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl dark:border-white/[0.10] dark:bg-[#2B343B] dark:shadow-[0_28px_80px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(182,176,164,0.12)]"
      >
        <div className="flex items-center justify-between">
          <h2
            style={{ fontFamily: 'var(--font-display)' }}
            className="text-[18px] font-semibold tracking-tight text-[#161e2f] dark:text-[#F2F0EC]"
          >
            {mode === 'dm' ? 'New Direct Message' : 'Create'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] text-[#384358] transition-[transform,background-color,color] hover:bg-[#161e2f]/[0.12] hover:text-[#161e2f] active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4] dark:hover:bg-[#525E66] dark:hover:text-[#F2F0EC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick jump straight into live merisnap camera */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenCamera();
          }}
          className="mrdn-light-sweep flex w-full items-center justify-between rounded-2xl border border-[#ffa586]/50 bg-[#ffa586]/18 px-4 py-3 text-left transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#ffa586]/28 active:scale-[0.98] dark:border-[#B6B0A4]/30 dark:bg-[#525E66]/35 dark:hover:bg-[#525E66]/55"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffa586]/25 text-[#541a2e] dark:bg-[#525E66]/55 dark:text-[#B6B0A4]">
              <Camera className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">New merisnap</p>
              <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">Open live camera right away</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
        </button>

        <div className="grid grid-cols-3 gap-1 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] p-1 dark:border-white/[0.08] dark:bg-[#2B343B]">
          {[
            { id: 'dm' as const, label: 'Direct DM' },
            { id: 'room' as const, label: 'Room' },
            { id: 'group' as const, label: 'Group' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setMode(opt.id);
                setCategory(opt.id === 'dm' ? 'dms' : opt.id === 'room' ? 'rooms' : 'groups');
              }}
              className={`h-9 shrink-0 whitespace-nowrap rounded-full text-[12px] font-semibold transition-[background-color,color] duration-200 ${
                mode === opt.id
                  ? opt.id === 'dm'
                    ? 'bg-[#5865F2] text-white shadow-sm'
                    : 'bg-[#161e2f] text-white shadow-sm dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={
            mode === 'dm'
              ? 'Friend name or @handle'
              : mode === 'room'
                ? 'Room name (e.g. Hangout Room)'
                : 'Group name (e.g. Group B)'
          }
          className="h-11 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-4 text-[14px] text-[#161e2f] outline-none placeholder:text-[#384358] focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
        />

        {mode !== 'dm' && (
          <input
            type="text"
            value={memberHandles}
            onChange={(event) => setMemberHandles(event.target.value)}
            placeholder="Invite handles (optional, comma-separated)"
            aria-label="Invite members by handle"
            className="h-10 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-4 text-[12.5px] text-[#161e2f] outline-none placeholder:text-[#384358] focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
          />
        )}

        {mode !== 'dm' && (
          <div className="flex flex-wrap items-center gap-2">
            {(['rooms', 'groups', 'favorites', 'communities'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium capitalize transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.96] ${
                  category === cat
                    ? 'border-[#161e2f] bg-[#161e2f] text-white dark:border-[#B6B0A4] dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                    : 'border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] text-[#384358] hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={!name.trim()}
          className={`mrdn-light-sweep h-11 w-full rounded-full text-[14px] font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] disabled:opacity-40 ${
            mode === 'dm'
              ? 'bg-[#5865F2] text-white hover:bg-[#4752C4]'
              : 'bg-[#161e2f] text-white hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]'
          }`}
        >
          {mode === 'dm' ? 'Start Direct Message' : mode === 'room' ? 'Create Room' : 'Create Group'}
        </button>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Watch-Together Modal (Synced Video + Seek + Viewers + Quick Chat)          */
/* -------------------------------------------------------------------------- */

const WATCH_VIBE_LABELS: Record<WatchVibePreset, string> = {
  'cozy-chill': 'Cozy Chill',
  'hype-squad': 'Hype Squad',
  'focus-cinema': 'Focus Cinema',
};

export function WatchTogetherModal({
  roomName,
  defaultPlatform = 'youtube',
  watchVibe = 'cozy-chill',
  countdownSounds = true,
  hostName = 'You',
  onAddToQueue,
  onNotify,
  onClose,
}: {
  roomName: string;
  defaultPlatform?: WatchPlatform;
  watchVibe?: WatchVibePreset;
  countdownSounds?: boolean;
  hostName?: string;
  onAddToQueue?: (title: string, url: string) => void;
  onNotify: (text: string) => void;
  onClose: () => void;
}) {
  const [activePlatform, setActivePlatform] = useState<WatchPlatform>(defaultPlatform);
  const [isPlaying, setIsPlaying] = useState(false);
  const [quickMsg, setQuickMsg] = useState('');
  const [showSideChat, setShowSideChat] = useState<boolean>(watchVibe !== 'focus-cinema');
  const [watchChat, setWatchChat] = useState<
    { id: string; sender: string; text: string; timestamp: string }[]
  >([]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const appendWatchNote = (sender: string, text: string) => {
    setWatchChat((prev) => [
      ...prev,
      { id: `w-${Date.now()}-${Math.random()}`, sender, text, timestamp: nowISO() },
    ]);
  };

  const handleSelectYouTube = () => {
    setActivePlatform('youtube');
    onNotify('YouTube In-App Sync ready');
  };

  const handleLaunchOtt = (platform: OttPlatform, _targetUrl: string, title: string) => {
    setActivePlatform(platform);
    appendWatchNote(hostName, `Opened ${title} launcher`);
    onNotify(`${title} launcher ready`);
  };

  const handleSendWatchMsg = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickMsg.trim();
    if (!trimmed) return;
    appendWatchNote(hostName, trimmed);
    setQuickMsg('');
  };

  const sideChatCard = (
    <div className="flex max-h-[280px] flex-col overflow-hidden rounded-[22px] border border-[#161e2f]/[0.08] bg-white/75 dark:border-white/[0.08] dark:bg-[#1B1E23]/85 md:max-h-none">
      <div className="border-b border-[#161e2f]/[0.08] px-3.5 py-2.5 text-[12px] font-semibold text-[#161e2f] dark:border-white/[0.08] dark:text-[#F2F0EC]">
        Quick Chat
      </div>
      <div className="meridian-scroll-subtle flex-1 space-y-2 overflow-y-auto p-3">
        {watchChat.length === 0 ? (
          <p className="py-3 text-center text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
            No messages yet
          </p>
        ) : (
          watchChat.map((item) => (
            <div key={item.id} className="flex items-baseline justify-between gap-1.5 text-[12px] leading-snug">
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-[#541a2e] dark:text-[#B6B0A4]">{item.sender}: </span>
                <span className="text-[#161e2f]/90 dark:text-[#F2F0EC]/90">{item.text}</span>
              </div>
              <span
                title={formatExactDateTime(item.timestamp)}
                className="shrink-0 text-[10px] tabular-nums text-[#6B6860] dark:text-[#B6B0A4]"
              >
                {formatExactTime(item.timestamp)}
              </span>
            </div>
          ))
        )}
      </div>
      <form
        onSubmit={handleSendWatchMsg}
        className="flex items-center gap-1.5 border-t border-[#161e2f]/[0.08] p-2 dark:border-white/[0.08]"
      >
        <input
          type="text"
          value={quickMsg}
          onChange={(e) => setQuickMsg(e.target.value)}
          placeholder="Say something..."
          className="h-8 min-w-0 flex-1 rounded-full border border-[#161e2f]/[0.08] bg-white px-3 text-[12px] text-[#161e2f] outline-none placeholder:text-[#384358] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60"
        />
        <button
          type="submit"
          aria-label="Send watch message"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161e2f] text-white transition-transform active:scale-[0.95] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
        >
          <Send className="h-3 w-3" />
        </button>
      </form>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Watch Together"
      onClick={onClose}
      className={`mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-2xl transition-colors duration-300 sm:p-5 ${
        watchVibe === 'cozy-chill' && isPlaying
          ? 'bg-[#161e2f]/45 dark:bg-[#0A0B0E]/92'
          : 'bg-[#161e2f]/35 dark:bg-[#1B1E23]/84'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          boxShadow:
            '0 32px 96px rgba(0,0,0,0.62), 0 0 0 1px rgba(var(--meridian-accent-rgb), 0.22)',
        }}
        className="mrdn-modal-in meridian-scroll-subtle flex max-h-[92dvh] w-full max-w-[940px] flex-col gap-3.5 overflow-y-auto rounded-[30px] border border-white/85 bg-white/88 p-4 shadow-[0_32px_96px_rgba(22,30,47,0.20),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl sm:p-5 dark:border-white/[0.10] dark:bg-[#2B343B] dark:shadow-[0_32px_96px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(182,176,164,0.12)]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              style={{
                borderColor: 'var(--meridian-accent)',
                color: 'var(--meridian-accent-secondary)',
                boxShadow: '0 0 18px -6px var(--meridian-accent-glow)',
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] dark:bg-[#1B1E23]"
            >
              <Tv className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  style={{ fontFamily: 'var(--font-display)' }}
                  className="text-[16px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]"
                >
                  Watch Together
                </h2>
                <span
                  style={{
                    backgroundColor: 'var(--meridian-accent-soft)',
                    color: 'var(--meridian-accent-secondary)',
                  }}
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                >
                  {WATCH_VIBE_LABELS[watchVibe]}
                </span>
              </div>
              <p className="text-[12px] text-[#384358] dark:text-[#B6B0A4]">
                {roomName} · Hosted by {hostName}
                {countdownSounds ? ' · Sync Chime On' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center -space-x-2 sm:flex">
              {CALL_PEERS.map((peer) => (
                <MonogramBadge
                  key={peer.id}
                  name={peer.name}
                  initials={peer.initials}
                  tone={peer.tone}
                  sizeClassName="h-7 w-7"
                  textClassName="text-[9.5px]"
                  className="ring-2 ring-white dark:ring-[#2B343B]"
                />
              ))}
              <span className="pl-3.5 text-[11.5px] font-medium text-[#059669] dark:text-[#10B981]">
                {CALL_PEERS.length} watching
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Watch Together"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.12] active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <WatchPlatformBar
          activePlatform={activePlatform}
          onSelectYouTube={handleSelectYouTube}
          onLaunchOtt={handleLaunchOtt}
        />

        {activePlatform === 'youtube' ? (
          <YouTubePlayerView
            countdownSounds={countdownSounds}
            showSideChat={showSideChat}
            onToggleSideChat={() => setShowSideChat((s) => !s)}
            onNotify={onNotify}
            onPlayingChange={setIsPlaying}
            onAddToQueue={onAddToQueue}
            onAnnounceVideo={(title) => appendWatchNote(hostName, `Loaded "${title}"`)}
            sideChatSlot={sideChatCard}
          />
        ) : (
          <OttLauncherView
            platform={activePlatform}
            roomName={roomName}
            hostName={hostName}
            countdownSounds={countdownSounds}
            showSideChat={showSideChat}
            onToggleSideChat={() => setShowSideChat((s) => !s)}
            onNotify={onNotify}
            onPlayingChange={setIsPlaying}
            onAnnounceAction={(msg) => appendWatchNote(hostName, msg)}
            sideChatSlot={sideChatCard}
          />
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Interactive Games Modal (Tic-Tac-Toe + Rock-Paper-Scissors w/ Live Scores) */
/* -------------------------------------------------------------------------- */

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

type TicCell = 'X' | 'O' | null;
type RpsMove = 'rock' | 'paper' | 'scissors';

const RPS_META: { id: RpsMove; emoji: string; label: string }[] = [
  { id: 'rock', emoji: '✊', label: 'Rock' },
  { id: 'paper', emoji: '✋', label: 'Paper' },
  { id: 'scissors', emoji: '✌️', label: 'Scissors' },
];

function checkTicWinner(board: TicCell[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return board.every(Boolean) ? { winner: 'draw', line: [] } : { winner: null, line: [] };
}

export function GamesModal({
  roomName,
  initialTab = 'ttt',
  onGameEnd,
  onShareResult,
  onClose,
}: {
  roomName: string;
  initialTab?: 'ttt' | 'rps' | 'chess';
  onGameEnd?: (outcome: 'win' | 'lose' | 'draw', game: 'ttt' | 'rps' | 'chess') => void;
  onShareResult: (result: { title: string; summary: string; metric: string }) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'ttt' | 'chess' | 'rps'>(initialTab);
  const [youScore, setYouScore] = useState(0);
  const [roomScore, setRoomScore] = useState(0);
  const [board, setBoard] = useState<TicCell[]>(Array(9).fill(null));
  const tttResult = checkTicWinner(board);
  const [rpsState, setRpsState] = useState<{
    you: RpsMove;
    opp: RpsMove;
    outcome: 'win' | 'lose' | 'draw';
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleTicClick = (idx: number) => {
    if (board[idx] || tttResult.winner) return;
    const next = [...board];
    next[idx] = 'X';
    const afterX = checkTicWinner(next);
    if (afterX.winner === 'X') {
      setYouScore((s) => s + 1);
      onGameEnd?.('win', 'ttt');
      setBoard(next);
      return;
    }
    if (afterX.winner === 'draw') {
      onGameEnd?.('draw', 'ttt');
      setBoard(next);
      return;
    }
    if (!afterX.winner) {
      const empties = next.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
      if (empties.length > 0) {
        const pick = empties[Math.floor(Math.random() * empties.length)];
        next[pick] = 'O';
        const afterO = checkTicWinner(next);
        if (afterO.winner === 'O') {
          setRoomScore((s) => s + 1);
          onGameEnd?.('lose', 'ttt');
        } else if (afterO.winner === 'draw') {
          onGameEnd?.('draw', 'ttt');
        }
      }
    }
    setBoard(next);
  };

  const handleRpsPlay = (move: RpsMove) => {
    const choices: RpsMove[] = ['rock', 'paper', 'scissors'];
    const opp = choices[Math.floor(Math.random() * choices.length)];
    let outcome: 'win' | 'lose' | 'draw' = 'draw';
    if (move !== opp) {
      const win =
        (move === 'rock' && opp === 'scissors') ||
        (move === 'paper' && opp === 'rock') ||
        (move === 'scissors' && opp === 'paper');
      outcome = win ? 'win' : 'lose';
      if (win) setYouScore((s) => s + 1);
      else setRoomScore((s) => s + 1);
    }
    onGameEnd?.(outcome, 'rps');
    setRpsState({ you: move, opp, outcome });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inbuilt Games"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#161e2f]/35 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-2xl dark:bg-[#1B1E23]/84"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`mrdn-modal-in flex max-h-[92dvh] w-full flex-col gap-3.5 overflow-y-auto rounded-[30px] border border-white/85 bg-white/85 p-5 shadow-[0_32px_96px_rgba(22,30,47,0.20),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl dark:border-white/[0.10] dark:bg-[#2B343B] dark:shadow-[0_32px_96px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(182,176,164,0.12)] ${
          tab === 'chess' ? 'max-w-[440px]' : 'max-w-[390px]'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-[17px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]"
            >
              Games
            </h2>
            <p className="text-[12px] text-[#384358] dark:text-[#B6B0A4]">{roomName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Games"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.12] active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-4 py-2.5 dark:border-white/[0.08] dark:bg-[#1B1E23]">
          <div className="text-left">
            <p className="text-[11px] font-medium text-[#384358] dark:text-[#B6B0A4]">You</p>
            <p className="font-mono text-[19px] font-bold tabular-nums text-[#541a2e] dark:text-[#B6B0A4]">{youScore}</p>
          </div>
          <span className="text-[11px] font-medium text-[#384358] dark:text-[#B6B0A4]/70">Live Score</span>
          <div className="text-right">
            <p className="text-[11px] font-medium text-[#384358] dark:text-[#B6B0A4]">Room</p>
            <p className="font-mono text-[19px] font-bold tabular-nums text-[#161e2f] dark:text-[#F2F0EC]">{roomScore}</p>
          </div>
        </div>

        <div className="relative grid grid-cols-3 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] p-1 dark:border-white/[0.08] dark:bg-[#1B1E23]">
          <span
            aria-hidden="true"
            style={{
              transform: `translate3d(${
                (tab === 'ttt' ? 0 : tab === 'chess' ? 1 : 2) * 100
              }%, 0, 0)`,
            }}
            className="mrdn-slide-pill pointer-events-none absolute bottom-1 left-1 top-1 z-0 w-[calc((100%-8px)/3)] rounded-full bg-[#161e2f] shadow-sm dark:bg-[#B6B0A4]"
          />
          {(
            [
              { id: 'ttt', label: 'Tic-Tac-Toe' },
              { id: 'chess', label: 'Chess' },
              { id: 'rps', label: 'RPS' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTab(opt.id)}
              className={`relative z-10 h-9 shrink-0 whitespace-nowrap rounded-full text-[12px] font-semibold transition-colors duration-200 ${
                tab === opt.id
                  ? 'text-white dark:text-[#1B1E23]'
                  : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {tab === 'chess' ? (
          <ChessBoard
            onGameEnd={(outcome) => {
              if (outcome === 'win') setYouScore((s) => s + 1);
              else if (outcome === 'lose') setRoomScore((s) => s + 1);
              onGameEnd?.(outcome, 'chess');
            }}
            onShareResult={(res) => {
              onShareResult(res);
              onClose();
            }}
          />
        ) : tab === 'ttt' ? (
          <div className="space-y-3">
            <div className="mx-auto grid max-w-[260px] grid-cols-3 gap-2">
              {board.map((cell, idx) => {
                const isWin = tttResult.line.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTicClick(idx)}
                    className={`flex h-20 items-center justify-center rounded-2xl border font-mono text-2xl font-bold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.94] ${
                      isWin
                        ? 'border-[#ffa586]/65 bg-[#ffa586]/25 text-[#541a2e] dark:border-[#B6B0A4]/70 dark:bg-[#525E66]/55 dark:text-[#B6B0A4]'
                        : 'border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#161e2f] hover:bg-[#161e2f]/[0.10] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]'
                    }`}
                  >
                    {cell}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[12.5px] font-medium text-[#541a2e] dark:text-[#B6B0A4]">
                {tttResult.winner === 'X'
                  ? 'You won!'
                  : tttResult.winner === 'O'
                    ? 'Room won!'
                    : tttResult.winner === 'draw'
                      ? 'Draw!'
                      : 'Your turn (X)'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBoard(Array(9).fill(null))}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] px-3 text-[12px] text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.12] active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onShareResult({
                      title: 'Tic-Tac-Toe',
                      summary: `Score ${youScore} – ${roomScore}`,
                      metric: tttResult.winner ? `Result: ${tttResult.winner}` : 'In progress',
                    });
                    onClose();
                  }}
                  className="mrdn-light-sweep h-8 rounded-full bg-[#161e2f] px-3 text-[12px] font-semibold text-white transition-transform active:scale-[0.96] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                >
                  Share
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {RPS_META.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRpsPlay(item.id)}
                  className="mrdn-light-sweep flex flex-col items-center gap-1.5 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] py-4 text-[#161e2f] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#161e2f]/[0.10] active:scale-[0.95] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
                >
                  <span className="text-2xl">{item.emoji}</span>
                  <span className="text-[11.5px] font-medium text-[#161e2f]/90 dark:text-[#F2F0EC]/90">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="flex min-h-[76px] flex-col items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-white/70 px-4 py-3 text-center dark:border-white/[0.08] dark:bg-[#2B343B]">
              {rpsState ? (
                <>
                  <p className="text-[20px]">
                    {RPS_META.find((m) => m.id === rpsState.you)?.emoji}
                    <span className="mx-3 font-mono text-[12px] text-[#384358] dark:text-[#B6B0A4]">vs</span>
                    {RPS_META.find((m) => m.id === rpsState.opp)?.emoji}
                  </p>
                  <p className="mt-1 text-[12.5px] font-semibold text-[#541a2e] dark:text-[#B6B0A4]">
                    {rpsState.outcome === 'win'
                      ? 'You win this round!'
                      : rpsState.outcome === 'lose'
                        ? 'Room takes this round!'
                        : "It's a tie!"}
                  </p>
                </>
              ) : (
                <p className="text-[12.5px] text-[#384358] dark:text-[#B6B0A4]">Pick a move to play the room.</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onShareResult({
                  title: 'Rock-Paper-Scissors',
                  summary: `Score ${youScore} – ${roomScore}`,
                  metric: rpsState ? `Last: ${rpsState.outcome}` : 'Match live',
                });
                onClose();
              }}
              className="mrdn-light-sweep h-9 w-full rounded-full bg-[#161e2f] text-[12.5px] font-semibold text-white transition-transform active:scale-[0.97] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              Share Score to Room
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Edit Profile Modal (Monogram Badge Tone Picker — Zero Photos)              */
/* -------------------------------------------------------------------------- */

const PRONOUN_PRESETS = ['he/him', 'she/her', 'they/them'];

export function ProfileSettingsModal({
  displayName,
  handle,
  bio,
  pronouns = '',
  location = '',
  link = '',
  bannerPreset = 'slate',
  accentColor = '#B6B0A4',
  hobbies = [],
  customNote = '',
  initials,
  tone,
  notificationPref,
  onSave,
  onSignOut,
  onClose,
}: {
  displayName: string;
  handle: string;
  bio: string;
  pronouns?: string;
  location?: string;
  link?: string;
  bannerPreset?: string;
  accentColor?: string;
  hobbies?: string[];
  customNote?: string;
  initials: string;
  tone: MonogramTone;
  notificationPref: NotificationPref;
  onSave: (data: {
    displayName: string;
    handle: string;
    initials: string;
    tone: MonogramTone;
    bio: string;
    pronouns: string;
    location: string;
    link: string;
    bannerPreset: string;
    accentColor: string;
    hobbies: string[];
    customNote: string;
    notificationPref: NotificationPref;
  }) => void | Promise<void>;
  onSignOut: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(displayName);
  const [profileHandle, setProfileHandle] = useState(handle);
  const [nextBio, setNextBio] = useState(bio);
  const [nextPronouns, setNextPronouns] = useState(pronouns);
  const [nextLocation, setNextLocation] = useState(location);
  const [nextLink, setNextLink] = useState(link);
  const [nextBanner, setNextBanner] = useState(bannerPreset || 'slate');
  const [nextAccent, setNextAccent] = useState(accentColor || '#B6B0A4');
  const [nextHobbies, setNextHobbies] = useState<string[]>(hobbies);
  const [nextNote, setNextNote] = useState(customNote);
  const [selectedTone, setSelectedTone] = useState<MonogramTone>(tone);
  const [notif, setNotif] = useState<NotificationPref>(notificationPref);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const previewInitials = name.trim() ? getMonogramInitials(name) : initials;
  const activeBanner = getBannerPreset(nextBanner);

  const toggleHobby = (label: string) => {
    setNextHobbies((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(MERIDIAN_INVITE_CODE);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const resolvedName = name.trim();
    if (!resolvedName) {
      setSaveError('Enter a display name.');
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSave({
        displayName: resolvedName,
        handle: profileHandle.trim().replace(/^@+/, ''),
        initials: getMonogramInitials(resolvedName),
        tone: selectedTone,
        bio: nextBio.trim(),
        pronouns: nextPronouns.trim(),
        location: nextLocation.trim(),
        link: nextLink.trim(),
        bannerPreset: nextBanner,
        accentColor: nextAccent,
        hobbies: nextHobbies,
        customNote: nextNote.trim(),
        notificationPref: notif,
      });
      onClose();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Could not save your profile. Please try again.'
      );
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#161e2f]/65 p-0 backdrop-blur-md dark:bg-[#1B1E23]/92 sm:items-center sm:p-4"
    >
      <form
        onSubmit={(event) => void handleSubmit(event)}
        onClick={(e) => e.stopPropagation()}
        className="meridian-scroll-subtle max-h-[90dvh] w-full max-w-[410px] overflow-y-auto rounded-t-[30px] border border-white/85 bg-white shadow-[0_28px_80px_rgba(22,30,47,0.22)] dark:border-white/[0.12] dark:bg-[#2B343B] dark:shadow-[0_28px_80px_rgba(0,0,0,0.82)] sm:rounded-[30px]"
      >
        {/* Live Profile Card Preview Banner */}
        <div
          className={`relative h-24 w-full bg-gradient-to-br ${activeBanner.gradientClass} px-4 pt-3`}
        >
          <div className="flex items-start justify-between">
            {nextNote.trim() ? (
              <span className="max-w-[74%] truncate rounded-2xl border border-white/15 bg-[#1B1E23]/75 px-3 py-1 text-[11px] font-medium text-[#F2F0EC] backdrop-blur-md">
                {nextNote.trim()}
              </span>
            ) : (
              <span className="rounded-full border border-white/15 bg-[#1B1E23]/55 px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-[#F2F0EC]/85">
                Live Preview
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#1B1E23]/60 text-[#F2F0EC] transition-transform hover:bg-[#1B1E23]/80 active:scale-[0.95]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative z-10 space-y-4 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-0 sm:pb-6">
          <div className="flex items-end justify-between gap-3">
            <div className="relative -mt-8 inline-flex rounded-full bg-white p-[3px] shadow-lg dark:bg-[#2B343B]">
              <span
                style={{ boxShadow: `0 0 0 2.5px ${nextAccent}` }}
                className="rounded-full"
              >
                <MonogramBadge
                  name={name || displayName}
                  initials={previewInitials}
                  tone={selectedTone}
                  sizeClassName="h-14 w-14"
                  textClassName="text-[16px]"
                />
              </span>
            </div>
            <div className="mt-2 flex flex-wrap justify-end gap-1.5">
              {MONOGRAM_TONE_CHOICES.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => setSelectedTone(choice.id)}
                  aria-label={`Choose ${choice.label} badge`}
                  title={choice.label}
                  className={`rounded-full transition-transform duration-150 active:scale-[0.94] ${
                    selectedTone === choice.id
                      ? 'scale-105 ring-2 ring-[#541a2e] ring-offset-2 ring-offset-white dark:ring-[#B6B0A4] dark:ring-offset-[#2B343B]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <MonogramBadge
                    name={choice.label}
                    initials={previewInitials}
                    tone={choice.id}
                    sizeClassName="h-7 w-7"
                    textClassName="text-[9px]"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                  Display name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 text-[13.5px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                  Handle
                </label>
                <input
                  type="text"
                  value={profileHandle}
                  onChange={(e) => setProfileHandle(e.target.value)}
                  placeholder="@yourhandle"
                  className="h-10 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 text-[13.5px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Bio
              </label>
              <textarea
                rows={2}
                maxLength={180}
                value={nextBio}
                onChange={(e) => setNextBio(e.target.value)}
                placeholder="Tell friends what you're into..."
                className="w-full resize-none rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 py-2 text-[13px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Profile note bubble
              </label>
              <input
                type="text"
                maxLength={48}
                value={nextNote}
                onChange={(e) => setNextNote(e.target.value)}
                placeholder="Short status shown on your banner..."
                className="h-9 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 text-[12.5px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                  Pronouns
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={nextPronouns}
                  onChange={(e) => setNextPronouns(e.target.value)}
                  placeholder="he/him, she/her..."
                  className="h-9 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 text-[12.5px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
                />
                <div className="mt-1 flex flex-wrap gap-1">
                  {PRONOUN_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNextPronouns(p)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        nextPronouns === p
                          ? 'bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                          : 'bg-[#161e2f]/[0.06] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                  Location
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={nextLocation}
                  onChange={(e) => setNextLocation(e.target.value)}
                  placeholder="City / Country"
                  className="h-9 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 text-[12.5px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Link
              </label>
              <input
                type="text"
                maxLength={120}
                value={nextLink}
                onChange={(e) => setNextLink(e.target.value)}
                placeholder="https://yoursite.com"
                className="h-9 w-full rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3 text-[12.5px] text-[#161e2f] outline-none focus:border-[#541a2e]/60 dark:border-white/[0.09] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:focus:border-[#B6B0A4]/60"
              />
            </div>

            {/* Banner Style Picker */}
            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Banner style
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {PROFILE_BANNER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setNextBanner(preset.id)}
                    className={`h-9 rounded-xl bg-gradient-to-br ${preset.gradientClass} text-[10.5px] font-semibold text-[#F2F0EC] transition-transform active:scale-[0.96] ${
                      nextBanner === preset.id
                        ? 'ring-2 ring-[#B6B0A4] ring-offset-2 ring-offset-white dark:ring-offset-[#2B343B]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Accent Ring Color */}
            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Profile accent ring
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {PROFILE_ACCENT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => setNextAccent(swatch.hex)}
                    aria-label={swatch.label}
                    title={swatch.label}
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-7 w-7 rounded-full transition-transform active:scale-[0.92] ${
                      nextAccent === swatch.hex
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#2B343B]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Hobbies & Interests */}
            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Hobbies &amp; interests ({nextHobbies.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {HOBBY_OPTIONS.map((hobby) => {
                  const selected = nextHobbies.includes(hobby.label);
                  return (
                    <button
                      key={hobby.id}
                      type="button"
                      onClick={() => toggleHobby(hobby.label)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        selected
                          ? 'border-[#B6B0A4] bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                          : 'border-[#161e2f]/10 bg-[#161e2f]/[0.04] text-[#384358] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                      }`}
                    >
                      <span>{hobby.emoji}</span>
                      <span>{hobby.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                Notifications
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] p-1 dark:border-white/[0.08] dark:bg-[#1B1E23]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'mentions', label: 'Mentions' },
                    { id: 'muted', label: 'Muted' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNotif(opt.id)}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-full text-[12px] font-medium transition-[background-color,color] duration-200 ${
                      notif === opt.id
                        ? 'bg-[#161e2f] text-white shadow-sm dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                        : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-[#1B1E23]">
              <div>
                <p className="text-[11px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                  Invite Code
                </p>
                <p className="font-mono text-[13px] font-semibold tracking-wider text-[#161e2f] dark:text-[#F2F0EC]">
                  {MERIDIAN_INVITE_CODE}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#161e2f]/[0.08] bg-white px-3 text-[12px] font-medium text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.10] active:scale-[0.96] dark:border-white/[0.09] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {saveError && (
            <p role="alert" className="text-[12px] font-medium text-red-600 dark:text-red-300">
              {saveError}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#b51a2b]/30 bg-[#b51a2b]/10 px-4 text-[13px] font-medium text-[#b51a2b] transition-[transform,background-color] hover:bg-[#b51a2b]/18 active:scale-[0.96] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/12 dark:text-[#F43F5E] dark:hover:bg-[#F43F5E]/22"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="mrdn-light-sweep h-11 flex-1 rounded-full bg-[#161e2f] text-[14px] font-semibold text-white transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#242f49] active:scale-[0.97] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Security & End-to-End Encryption Modal                                     */
/* -------------------------------------------------------------------------- */

export function SecurityEncryptionModal({
  roomId,
  roomName,
  lockChatEnabled,
  onToggleLockChat,
  onClose,
}: {
  roomId: string;
  roomName: string;
  lockChatEnabled: boolean;
  onToggleLockChat: () => void;
  onClose: () => void;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const safetyGroups = deriveSafetyCodeGroups(roomId);
  const keyId = deriveRoomKeyId(roomId);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(safetyGroups.join(' '));
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Security and Encryption"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#161e2f]/35 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xl dark:bg-[#1B1E23]/78"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in w-full max-w-[400px] space-y-4 rounded-[30px] border border-white/85 bg-white/82 p-6 shadow-[0_28px_80px_rgba(22,30,47,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl dark:border-white/[0.10] dark:bg-[#2B343B] dark:shadow-[0_28px_80px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(182,176,164,0.12)]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-[#059669]/10 text-[#059669] dark:border-emerald-400/25 dark:bg-[#10B981]/12 dark:text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-[16.5px] font-semibold tracking-tight text-[#161e2f] dark:text-[#F2F0EC]"
              >
                Security &amp; Encryption
              </h2>
              <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]/75">{roomName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Security & Encryption"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] text-[#384358] transition-[transform,background-color,color] hover:bg-[#161e2f]/[0.12] hover:text-[#161e2f] active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4] dark:hover:bg-[#525E66] dark:hover:text-[#F2F0EC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Key Status */}
        <div className="flex items-center justify-between rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3.5 py-3 dark:border-white/[0.08] dark:bg-[#2B343B]">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#059669] shadow-[0_0_10px_rgba(5,150,105,0.45)] dark:bg-[#10B981] dark:shadow-[0_0_10px_rgba(52,211,153,0.6)]"
            />
            <div>
              <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                AES-256-GCM · Keys stored on this device
              </p>
              <p className="font-mono text-[10.5px] text-[#384358] dark:text-[#B6B0A4]/75">{keyId}</p>
            </div>
          </div>
        </div>

        {/* Verification / Safety Code Grid */}
        <div className="space-y-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-3.5 dark:border-white/[0.08] dark:bg-[#2B343B]">
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
              Verification / Safety Code
            </p>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-white px-2.5 py-1 text-[11px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.10] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3 w-3 text-[#059669] dark:text-[#10B981]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#161e2f]/[0.08] bg-white p-3 text-center dark:border-white/[0.08] dark:bg-[#2B343B]">
            {safetyGroups.map((group, idx) => (
              <span
                key={`${group}-${idx}`}
                className="font-mono text-[12px] font-semibold tracking-wider tabular-nums text-[#161e2f] dark:text-[#F2F0EC]"
              >
                {group}
              </span>
            ))}
          </div>
          <p className="text-[11.5px] leading-snug text-[#384358] dark:text-[#B6B0A4]/75">
            Compare this fingerprint with members in {roomName} to verify your end-to-end encrypted session.
          </p>
        </div>

        {/* Optional Local App Lock / PIN Toggle */}
        <div className="flex items-center justify-between rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3.5 py-3 dark:border-white/[0.08] dark:bg-[#2B343B]">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
            <div>
              <p className="text-[13px] font-medium text-[#161e2f] dark:text-[#F2F0EC]">Lock Chat</p>
              <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]/75">Blur chat preview until unlocked</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={lockChatEnabled}
            aria-label="Toggle local chat lock"
            onClick={onToggleLockChat}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
              lockChatEnabled ? 'bg-[#059669] dark:bg-[#10B981]' : 'bg-black/15 dark:bg-white/20'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                lockChatEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mrdn-light-sweep h-10 w-full rounded-full bg-[#161e2f] text-[13.5px] font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#242f49] active:scale-[0.97] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
        >
          Done
        </button>
      </div>
    </div>
  );
}
