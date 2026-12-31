'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Heart,
  Orbit,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LiveCameraModal, type LiveCameraResult } from '@/src/components/LiveCameraModal';
import { getCameraFilterCss } from '@/src/lib/camera-utils';
import {
  MERIARC_GRADIENTS,
  type Member,
  type MeriarcAudience,
  type MeriarcCaptionStyle,
  type MeriarcEntry,
  type MerishotPayload,
} from '@/src/lib/meridian-data';

const MERIARC_SLIDE_MS = 5000;
const MERIARC_REACTIONS = ['✨', '🔥', '❤️', '👍', '🙌'];

/* -------------------------------------------------------------------------- */
/* Meriarc Horizontal Strip (24h Stories)                                     */
/* -------------------------------------------------------------------------- */

interface MeriarcRowProps {
  currentUser: Member;
  currentUserAvatarUrl?: string | null;
  ownMeriarc?: MeriarcEntry;
  entries: MeriarcEntry[];
  membersById: Record<string, Member>;
  onOpenMeriarc: (entryId: string) => void;
  onCreateMeriarc: () => void;
}

export function MeriarcRow({
  currentUser,
  currentUserAvatarUrl,
  ownMeriarc,
  entries,
  membersById,
  onOpenMeriarc,
  onCreateMeriarc,
}: MeriarcRowProps) {
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const latestOwnSlide = ownMeriarc?.slides[ownMeriarc.slides.length - 1];
  const ownStatus = latestOwnSlide?.status ?? 'live';
  return (
    <div className="shrink-0 border-b border-[var(--border-subtle)] px-4 pb-3 pt-3.5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Orbit className="h-3 w-3 text-[var(--accent-cyan)]" />
          <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Meriarc
          </span>
        </div>
        <span className="font-mono text-[9.5px] tabular-nums text-[var(--text-muted)]">24h</span>
      </div>

      <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory items-start gap-2.5 overflow-x-auto px-1 pb-1 pt-1.5">
        {/* + Your Meriarc creator button */}
        <div className="group relative flex w-12 shrink-0 snap-start flex-col items-center text-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5">
          <button
            type="button"
            onClick={() => (ownMeriarc ? onOpenMeriarc(ownMeriarc.id) : onCreateMeriarc())}
            title={ownMeriarc ? 'View your Meriarc' : '+ Your Meriarc'}
            className="flex flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] focus-visible:rounded-xl"
          >
            <div className="relative h-10 w-10">
              {ownMeriarc && !ownMeriarc.viewed && (
                <span
                  aria-hidden="true"
                  className="mrdn-ring-sweep pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#6366f1,#a855f7,#22d3ee,#6366f1)] shadow-[0_0_14px_-3px_rgba(99,102,241,0.65)]"
                />
              )}
              <div
                className={`relative flex h-full w-full items-center justify-center rounded-full p-[2px] ${
                  ownMeriarc
                    ? ownMeriarc.viewed
                      ? 'border border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                      : ''
                    : 'border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 transition-colors group-hover:border-[var(--accent-cyan)]'
                }`}
              >
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[var(--bg-base)] ring-1 ring-[var(--bg-base)]">
                  {(() => {
                    if (
                      latestOwnSlide?.mediaType === 'video' &&
                      latestOwnSlide.videoUrl &&
                      !failedThumbIds[latestOwnSlide.id]
                    ) {
                      return (
                        <video
                          src={latestOwnSlide.videoUrl}
                          muted
                          playsInline
                          onError={() =>
                            setFailedThumbIds((prev) => ({ ...prev, [latestOwnSlide.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      );
                    }
                    if (latestOwnSlide?.imageUrl && !failedThumbIds[latestOwnSlide.id]) {
                      return (
                        <img
                          src={latestOwnSlide.imageUrl}
                          alt={`${currentUser.name} Meriarc`}
                          onError={() =>
                            setFailedThumbIds((prev) => ({ ...prev, [latestOwnSlide.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      );
                    }
                    if (currentUserAvatarUrl && !failedThumbIds['avatar-me']) {
                      return (
                        <img
                          src={currentUserAvatarUrl}
                          alt={currentUser.name}
                          onError={() =>
                            setFailedThumbIds((prev) => ({ ...prev, 'avatar-me': true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      );
                    }
                    if (ownMeriarc) {
                      return (
                        <span className="font-mono text-[10.5px] font-semibold text-[var(--text-primary)]">
                          {currentUser.initials}
                        </span>
                      );
                    }
                    return <Orbit className="h-4 w-4 text-indigo-400" />;
                  })()}
                </div>
              </div>
              {ownMeriarc && ownStatus !== 'live' && (
                <span
                  aria-label={ownStatus === 'failed' ? 'Upload failed' : 'Uploading'}
                  className={`pointer-events-none absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-base)] ${
                    ownStatus === 'failed' ? 'bg-rose-500' : 'animate-pulse bg-amber-400'
                  }`}
                />
              )}
              <span
                aria-hidden="true"
                data-unread-badge="true"
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-[17px] w-[17px] items-center justify-center rounded-full bg-[var(--unread-bg)] text-[var(--unread-fg)] ring-2 ring-[var(--bg-base)] transition-transform duration-200 group-hover:scale-105"
              >
                <Plus className="h-2.5 w-2.5 stroke-[2.75]" />
              </span>
            </div>
            <span className="w-12 truncate text-[10.5px] font-medium tracking-tight text-[var(--text-secondary)] transition-colors group-hover:text-[var(--text-primary)]">
              Your Arc
            </span>
          </button>
          <button
            type="button"
            onClick={onCreateMeriarc}
            aria-label="+ Your Meriarc"
            title="+ Your Meriarc"
            className="absolute right-0.5 top-6 z-10 h-5 w-5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)]"
          />
        </div>

        {/* Other participants' Meriarc circles */}
        {entries.map((entry) => {
          const member = membersById[entry.memberId];
          if (!member) return null;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onOpenMeriarc(entry.id)}
              className="group flex w-12 shrink-0 snap-start flex-col items-center gap-1.5 text-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] focus-visible:rounded-xl"
            >
              <div className="relative h-10 w-10">
                {!entry.viewed && (
                  <span
                    aria-hidden="true"
                    className="mrdn-ring-sweep pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#6366f1,#a855f7,#22d3ee,#6366f1)]"
                  />
                )}
                <div
                  className={`relative flex h-full w-full items-center justify-center rounded-full p-[2px] ${
                    entry.viewed ? 'border border-[var(--border-subtle)] bg-transparent' : ''
                  }`}
                >
                  <div
                    className={`flex h-full w-full items-center justify-center rounded-full border-2 border-[var(--bg-base)] bg-gradient-to-br font-mono text-[10.5px] font-semibold ${member.accentClass}`}
                  >
                    {member.initials}
                  </div>
                </div>
              </div>
              <span
                className={`w-full truncate text-[10.5px] tracking-tight transition-colors ${
                  entry.viewed
                    ? 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-primary)]'
                }`}
              >
                {member.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Fullscreen Meriarc Viewer Modal (5s auto-advancing segmented progress)     */
/* -------------------------------------------------------------------------- */

interface MeriarcViewerModalProps {
  entry: MeriarcEntry;
  author: Member;
  isOwn?: boolean;
  onReply: (memberId: string, captionPreview: string, text: string) => void;
  onDeleteSlide?: (entryId: string, slideId: string) => void;
  onRetrySlide?: (entryId: string, slideId: string) => void;
  onReactSlide?: (entryId: string, slideId: string, emoji: string) => void;
  onClose: () => void;
}

export function MeriarcViewerModal({
  entry,
  author,
  isOwn = false,
  onReply,
  onDeleteSlide,
  onRetrySlide,
  onReactSlide,
  onClose,
}: MeriarcViewerModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideRunKey, setSlideRunKey] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [localReactionCount, setLocalReactionCount] = useState<Record<string, number>>({});
  const lastTapRef = useRef<number>(0);

  const safeSlides = entry.slides ?? [];
  const clampedIndex = safeSlides.length > 0 ? Math.min(slideIndex, safeSlides.length - 1) : 0;
  const slide = safeSlides[clampedIndex];

  useEffect(() => {
    setMediaLoaded(false);
    setMediaFailed(false);
  }, [slide?.id, slide?.imageUrl, slide?.videoUrl]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!slide) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Empty Meriarc"
        data-keep-dark="true"
        onClick={onClose}
        className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4 backdrop-blur-xl"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="mrdn-modal-in flex w-full max-w-[340px] flex-col items-center gap-3 rounded-[28px] border border-white/[0.14] bg-[#0d1016]/95 p-6 text-center shadow-2xl"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.1] bg-white/[0.05] text-[#22d3ee]">
            <Orbit className="h-5 w-5" />
          </span>
          <p className="text-[15px] font-semibold text-white">No slides in this Meriarc</p>
          <p className="text-[12.5px] text-zinc-400">
            This story arc is empty or has expired after 24 hours.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-1 rounded-full bg-white px-5 py-2 text-[12.5px] font-semibold text-[#0d1016] transition hover:bg-zinc-200"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const goPrev = () => {
    if (clampedIndex > 0) {
      setSlideIndex(clampedIndex - 1);
    }
    setSlideRunKey((k) => k + 1);
  };

  const goNext = () => {
    if (clampedIndex + 1 < safeSlides.length) {
      setSlideIndex(clampedIndex + 1);
      setSlideRunKey((k) => k + 1);
    } else {
      onClose();
    }
  };

  const handleReact = (emoji: string) => {
    setFloatingEmoji(emoji);
    setBurstKey((k) => k + 1);
    setLocalReactionCount((prev) => ({ ...prev, [slide.id]: (prev[slide.id] ?? 0) + 1 }));
    onReactSlide?.(entry.id, slide.id, emoji);
    window.setTimeout(() => setFloatingEmoji((cur) => (cur === emoji ? null : cur)), 820);
  };

  const handleStageDoubleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      handleReact('❤️');
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onReply(entry.memberId, slide.caption, trimmed);
    setReplyText('');
    onClose();
  };

  const status = slide.status ?? 'live';
  const totalReactions = (slide.reactionCount ?? 0) + (localReactionCount[slide.id] ?? 0);
  const viewerCount = slide.viewerCount ?? (entry.viewed ? 1 : 0);
  const hasRemoteMedia =
    (slide.mediaType === 'video' && Boolean(slide.videoUrl)) || Boolean(slide.imageUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${author.name} Meriarc`}
      data-keep-dark="true"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-0 backdrop-blur-xl sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        className="mrdn-modal-in relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border-0 bg-[#06060a] shadow-[0_32px_100px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.2)] sm:h-full sm:max-h-[680px] sm:max-w-[400px] sm:rounded-[28px] sm:border sm:border-white/[0.14]"
      >
        {/* Slide Backdrop */}
        <div
          className={`absolute inset-0 bg-gradient-to-br ${slide.gradientClass}`}
        />
        {hasRemoteMedia && !mediaLoaded && !mediaFailed && (
          <div aria-hidden="true" className="mrdn-skeleton absolute inset-0" />
        )}
        {slide.mediaType === 'video' && slide.videoUrl && !mediaFailed ? (
          <video
            src={slide.videoUrl}
            autoPlay
            loop
            playsInline
            onLoadedData={() => setMediaLoaded(true)}
            onError={() => setMediaFailed(true)}
            style={{ filter: getCameraFilterCss(slide.filter) }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              mediaLoaded ? 'opacity-95' : 'opacity-0'
            }`}
          />
        ) : (
          slide.imageUrl &&
          !mediaFailed && (
            <img
              src={slide.imageUrl}
              alt={slide.caption}
              referrerPolicy="no-referrer"
              onLoad={() => setMediaLoaded(true)}
              onError={() => setMediaFailed(true)}
              style={{ filter: getCameraFilterCss(slide.filter) }}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                mediaLoaded ? 'opacity-95' : 'opacity-0'
              }`}
            />
          )
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/85"
        />

        {/* Segmented Progress Bars + Header */}
        <div className="relative z-20 px-4 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:pt-3.5">
          <div className="mb-3 flex items-center gap-1.5">
            {entry.slides.map((s, idx) => {
              const isPast = idx < slideIndex;
              const isCurrent = idx === slideIndex;
              return (
                <div
                  key={s.id}
                  className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/25"
                >
                  {isPast ? (
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-indigo-300 via-white to-cyan-200" />
                  ) : isCurrent ? (
                    <div
                      key={`${s.id}-${slideRunKey}`}
                      className="mrdn-progress-bar h-full w-full rounded-full bg-gradient-to-r from-indigo-300 via-white to-cyan-200"
                      style={{
                        animation: `mrdn-progress-sweep ${MERIARC_SLIDE_MS}ms linear forwards`,
                        animationPlayState: isPaused ? 'paused' : 'running',
                      }}
                      onAnimationEnd={goNext}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br font-mono text-[10.5px] font-semibold ${author.accentClass}`}
              >
                {author.initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[13px] font-semibold text-white">{author.name}</p>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide ${
                      status === 'failed'
                        ? 'bg-rose-500/25 text-rose-200'
                        : status === 'uploading'
                          ? 'bg-amber-400/25 text-amber-100'
                          : 'bg-emerald-500/20 text-emerald-200'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        status === 'failed'
                          ? 'bg-rose-400'
                          : status === 'uploading'
                            ? 'animate-pulse bg-amber-300'
                            : 'bg-emerald-400'
                      }`}
                    />
                    {status === 'failed' ? 'Failed' : status === 'uploading' ? 'Posting' : 'Live'}
                  </span>
                </div>
                <p className="flex items-center gap-1.5 font-mono text-[9.5px] text-zinc-300">
                  <Orbit className="h-2.5 w-2.5 text-[#22d3ee]" />
                  <span>
                    {slide.timestamp} · {entry.expiresInLabel}
                    {slide.audience === 'close' ? ' · Close circle' : ''}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {status === 'failed' && onRetrySlide && (
                <button
                  type="button"
                  onClick={() => onRetrySlide(entry.id, slide.id)}
                  aria-label="Retry posting slide"
                  className="flex h-8 items-center gap-1 rounded-full bg-rose-500/25 px-2.5 text-[11px] font-semibold text-rose-100 backdrop-blur-md transition hover:bg-rose-500/40"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </button>
              )}
              {isOwn && onDeleteSlide && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSlide(entry.id, slide.id);
                    if (safeSlides.length <= 1) onClose();
                    else setSlideIndex((i) => Math.max(0, Math.min(i, safeSlides.length - 2)));
                  }}
                  aria-label="Delete slide"
                  title="Delete slide"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-rose-300 backdrop-blur-md transition hover:bg-rose-500/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Meriarc viewer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-md transition hover:bg-black/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Slide Area with Left/Right Tap Zones & Double-Tap Burst */}
        <div
          onClick={handleStageDoubleTap}
          className="relative z-10 flex flex-1 items-center justify-center px-6"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous slide"
            className="absolute inset-y-0 left-0 w-1/3 cursor-pointer"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next slide"
            className="absolute inset-y-0 right-0 w-1/3 cursor-pointer"
          />

          {safeSlides.length > 1 && (
            <>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/35 p-1 text-white/60">
                <ChevronLeft className="h-4 w-4" />
              </span>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/35 p-1 text-white/60">
                <ChevronRight className="h-4 w-4" />
              </span>
            </>
          )}

          {floatingEmoji && (
            <span
              key={burstKey}
              className="mrdn-burst-pop pointer-events-none select-none text-6xl drop-shadow-[0_12px_28px_rgba(0,0,0,0.9)]"
            >
              {floatingEmoji}
            </span>
          )}
        </div>

        {/* Caption + Counters + Reactions + Reply to Meriarc Input */}
        <div className="relative z-20 space-y-2.5 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4">
          <div className="flex items-center gap-2 px-1 text-[11px] font-medium text-white/80">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 backdrop-blur-md">
              <Eye className="h-3 w-3 text-[#22d3ee]" />
              <span className="tabular-nums">{viewerCount}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 backdrop-blur-md">
              <Heart className="h-3 w-3 text-rose-400" />
              <span className="tabular-nums">{totalReactions}</span>
            </span>
            <span className="ml-auto text-[10px] text-white/55">Double-tap to react</span>
          </div>
          <p
            className={`rounded-2xl border border-white/[0.1] bg-black/45 px-3.5 py-2.5 leading-relaxed text-zinc-100 backdrop-blur-md ${
              slide.captionStyle === 'mono'
                ? 'font-mono text-[12px] tracking-tight'
                : slide.captionStyle === 'editorial'
                  ? 'font-serif text-[15px] italic'
                  : 'text-[13px]'
            }`}
          >
            {slide.caption}
          </p>

          <div className="flex items-center justify-center gap-1.5">
            {MERIARC_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleReact(emoji)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.12] bg-black/45 text-sm backdrop-blur-md transition hover:scale-110 hover:bg-white/[0.16] active:scale-[0.92]"
              >
                {emoji}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendReply} className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onFocus={() => setIsPaused(true)}
              onBlur={() => setIsPaused(false)}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Reply to Meriarc..."
              className="h-10 flex-1 rounded-full border border-white/[0.16] bg-black/55 px-4 text-base text-white outline-none backdrop-blur-md placeholder:text-zinc-400 focus:border-cyan-300/60 md:text-xs"
            />
            <button
              type="submit"
              disabled={!replyText.trim()}
              aria-label="Send Meriarc reply"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#050508] transition hover:bg-zinc-200 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Create Meriarc Modal (+ Your Meriarc)                                      */
/* -------------------------------------------------------------------------- */

const MERIARC_MAX_CHARS = 140;

const CAPTION_STYLES: { id: MeriarcCaptionStyle; label: string; previewClass: string }[] = [
  { id: 'sans', label: 'Sans', previewClass: 'font-sans text-[15px] font-medium tracking-tight' },
  { id: 'mono', label: 'Mono', previewClass: 'font-mono text-[13px] font-medium tracking-tight' },
  { id: 'editorial', label: 'Editorial', previewClass: 'font-serif text-[19px] font-normal italic tracking-[-0.01em]' },
];

export function CreateMeriarcModal({
  onPublish,
  onClose,
}: {
  onPublish: (slide: {
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: 'image' | 'video';
    filter?: string;
    file?: File | null;
    blob?: Blob | null;
    gradientClass: string;
    caption: string;
    captionStyle: MeriarcCaptionStyle;
    audience: MeriarcAudience;
  }) => void;
  onClose: () => void;
}) {
  const [caption, setCaption] = useState('');
  const [gradientIdx, setGradientIdx] = useState(0);
  const [captionStyle, setCaptionStyle] = useState<MeriarcCaptionStyle>('sans');
  const [audience, setAudience] = useState<MeriarcAudience>('all');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [isDragging, setIsDragging] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const publishTimerRef = useRef<number | null>(null);
  const imageUrlRef = useRef<string | undefined>(undefined);

  const canPost = (caption.trim().length > 0 || Boolean(imageUrl)) && !isPosting;
  const activeStyleMeta =
    CAPTION_STYLES.find((style) => style.id === captionStyle) ?? CAPTION_STYLES[0];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPosting && !cameraOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isPosting, cameraOpen]);

  useEffect(() => {
    return () => {
      if (publishTimerRef.current !== null) {
        window.clearTimeout(publishTimerRef.current);
      }
    };
  }, []);

  const applyImageFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    // TODO: wire Supabase Storage upload + 24h expires_at
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    imageUrlRef.current = nextUrl;
    setImageUrl(nextUrl);
  };

  const handleRemoveImage = () => {
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = undefined;
    }
    setImageUrl(undefined);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyImageFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current -= 1;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    applyImageFile(e.dataTransfer.files?.[0]);
  };

  const submitPost = () => {
    if (!canPost) return;
    // TODO: wire Supabase Storage upload + 24h expires_at
    setIsPosting(true);
    const trimmed = caption.trim() || 'Shared a new Meriarc.';
    publishTimerRef.current = window.setTimeout(() => {
      onPublish({
        imageUrl,
        gradientClass: MERIARC_GRADIENTS[gradientIdx],
        caption: trimmed,
        captionStyle,
        audience,
      });
      onClose();
    }, 360);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPost();
  };

  const handleCaptionKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      submitPost();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Meriarc"
      onClick={() => {
        if (!isPosting) onClose();
      }}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="mrdn-creator-in mrdn-gpu meridian-scroll-subtle relative flex max-h-[90dvh] w-full max-w-[420px] flex-col gap-4 overflow-y-auto rounded-t-2xl rounded-b-none border border-white/[0.08] border-t-white/[0.12] bg-[#0a0a0f]/94 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] antialiased shadow-[0_32px_96px_-16px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:overflow-hidden sm:rounded-[24px] sm:pb-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-[#22d3ee]">
              <Orbit className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[14.5px] font-semibold tracking-tight text-white/95">
                  Your Meriarc
                </h2>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-white/40">
                  24h
                </span>
              </div>
              <p className="truncate text-[11.5px] tracking-tight text-white/45">
                Ephemeral visual note across your feed
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAudience((prev) => (prev === 'all' ? 'close' : 'all'))}
              aria-label={`Audience: ${audience === 'all' ? 'All rooms' : 'Close circle'}`}
              title="Toggle audience"
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium tracking-tight transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                audience === 'close'
                  ? 'border-white/[0.18] bg-white/[0.09] text-white/95'
                  : 'border-white/[0.08] bg-white/[0.03] text-white/60 hover:border-white/[0.14] hover:text-white/90'
              }`}
            >
              {audience === 'all' ? (
                <Globe className="h-3 w-3 shrink-0 text-white/55" />
              ) : (
                <Sparkles className="h-3 w-3 shrink-0 text-[#22d3ee]" />
              )}
              <span>{audience === 'all' ? 'All rooms' : 'Close circle'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={isPosting}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-white/50 transition-colors hover:border-white/[0.14] hover:bg-white/[0.07] hover:text-white/95 disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Preview Canvas (supports drag-and-drop image upload) */}
        <div
          data-dragging={isDragging ? 'true' : 'false'}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative flex aspect-[16/10] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-br p-5 text-center transition-[transform,opacity,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDragging
              ? 'border-dashed border-white/45 bg-white/[0.06] ring-1 ring-white/15'
              : 'border-white/[0.08]'
          } ${MERIARC_GRADIENTS[gradientIdx]}`}
        >
          {imageUrl && (
            <>
              <img
                src={imageUrl}
                alt="Meriarc preview"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-black/25 to-black/55"
              />
              <button
                type="button"
                onClick={handleRemoveImage}
                aria-label="Remove image"
                title="Remove image"
                className="absolute right-2.5 top-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.14] bg-black/60 text-white/85 backdrop-blur-md transition hover:bg-black/80 hover:text-white active:scale-95"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {isDragging ? (
            <div className="relative z-10 flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-white/35 bg-black/55 px-4 py-3 backdrop-blur-md">
              <Upload className="h-4 w-4 text-white/90" />
              <span className="text-[12px] font-medium tracking-tight text-white/95">
                Drop image to frame
              </span>
            </div>
          ) : (
            <p
              data-caption-style={captionStyle}
              className={`relative z-10 max-w-[310px] break-words leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-[opacity,color] duration-200 ${activeStyleMeta.previewClass} ${
                caption.trim() ? 'opacity-95' : 'opacity-60'
              }`}
            >
              {caption.trim() || 'Add a caption or drop an image'}
            </p>
          )}
        </div>

        {/* Swatches + Caption Style Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            {MERIARC_GRADIENTS.map((grad, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setGradientIdx(idx)}
                aria-label={`Style ${idx + 1}`}
                aria-pressed={gradientIdx === idx}
                className={`h-5 w-5 rounded-full bg-gradient-to-br transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${grad} ${
                  gradientIdx === idx
                    ? 'scale-105 ring-2 ring-white/90 ring-offset-2 ring-offset-[#0a0a0f]'
                    : 'opacity-65 hover:opacity-100'
                }`}
              />
            ))}
          </div>

          <div
            role="group"
            aria-label="Caption style"
            className="flex items-center rounded-full border border-white/[0.08] bg-black/40 p-0.5"
          >
            {CAPTION_STYLES.map((style) => {
              const active = captionStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setCaptionStyle(style.id)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium tracking-tight transition-[background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active
                      ? 'bg-white/[0.12] text-white/95'
                      : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Media Actions: Live Camera + Upload */}
        <div className="grid grid-cols-2 gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            aria-label="Open camera"
            title="Capture live photo"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.16] bg-white/[0.1] px-3 text-[12px] font-semibold tracking-tight text-white transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/[0.26] hover:bg-white/[0.16] active:scale-[0.98]"
          >
            <Camera className="h-3.5 w-3.5 text-[#22d3ee]" />
            <span>Camera</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Upload image"
            title="Upload image"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-[12px] font-medium tracking-tight text-white/80 transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/[0.14] hover:bg-white/[0.08] hover:text-white active:scale-[0.98]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload</span>
          </button>
        </div>

        {/* Caption Input + Live Character Counter */}
        <div className="flex flex-col gap-1.5">
          <div className="relative">
            <input
              type="text"
              autoFocus
              maxLength={MERIARC_MAX_CHARS}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              onKeyDown={handleCaptionKeyDown}
              placeholder="Share a quick moment..."
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-black/45 pl-3.5 pr-16 text-base tracking-tight text-white/95 outline-none transition placeholder:text-white/35 focus:border-white/[0.22] focus:bg-black/60 md:text-[13px]"
            />
            <span
              className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tabular-nums transition-colors ${
                caption.length >= 125 ? 'text-amber-400/90' : 'text-white/35'
              }`}
            >
              {caption.length}/{MERIARC_MAX_CHARS}
            </span>
          </div>
        </div>

        {/* Footer: Shortcut Hint + Smart Post CTA */}
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <span className="flex items-center gap-1.5 text-[11px] text-white/35">
            <kbd className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-white/45">
              Ctrl+Enter
            </kbd>
            <span>to post</span>
          </span>

          <button
            type="submit"
            disabled={!canPost && !isPosting}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold tracking-tight transition-[transform,opacity,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isPosting
                ? 'bg-emerald-400 text-[#050508]'
                : canPost
                  ? 'bg-white text-[#050508] hover:bg-zinc-200 active:scale-[0.98]'
                  : 'cursor-not-allowed bg-white/15 text-white/35'
            }`}
          >
            {isPosting ? (
              <>
                <Check className="mrdn-presence-pop h-3.5 w-3.5 stroke-[2.5]" />
                <span>Posted</span>
              </>
            ) : (
              <span>Post Meriarc</span>
            )}
          </button>
        </div>
      </form>

      {cameraOpen && (
        <LiveCameraModal
          mode="meriarc"
          onConfirm={(result: LiveCameraResult) => {
            // TODO: upload result.file to Supabase Storage bucket 'meridian-media' + 24h expires_at
            onPublish({
              imageUrl: result.mediaType === 'image' ? result.dataUrl : undefined,
              videoUrl: result.mediaType === 'video' ? result.dataUrl : undefined,
              mediaType: result.mediaType,
              filter: result.filter,
              file: result.file,
              blob: result.blob,
              gradientClass: MERIARC_GRADIENTS[gradientIdx],
              caption: result.caption || caption.trim() || 'Shared a new Meriarc.',
              captionStyle,
              audience,
            });
            setCameraOpen(false);
            onClose();
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Merishot Feed Pill, Viewer Modal & Capture/Composer Modal                  */
/* -------------------------------------------------------------------------- */

export function MerishotMessagePill({
  merishot,
  onOpen,
}: {
  merishot: MerishotPayload;
  onOpen: () => void;
}) {
  if (merishot.viewed) {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-zinc-500">
        <Aperture className="h-4 w-4 shrink-0 text-zinc-500 stroke-[1.5]" />
        <span className="font-mono text-[11.5px] font-medium">Merishot · Viewed</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="mrdn-light-sweep inline-flex items-center gap-2.5 rounded-2xl border border-cyan-300/35 bg-gradient-to-r from-cyan-500/[0.14] via-[#0a131a]/90 to-[#08090f]/95 px-4 py-2.5 text-left shadow-[0_0_24px_-8px_rgba(34,211,238,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:border-cyan-300/60 hover:bg-cyan-500/[0.2] active:scale-[0.97]"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#22d3ee]/15 text-[#22d3ee] shadow-[0_0_14px_rgba(34,211,238,0.55)]">
        <Aperture className="h-4 w-4" />
      </span>
      <span className="font-mono text-[12px] font-medium text-cyan-100">
        Merishot · Tap to view
      </span>
    </button>
  );
}

export function MerishotViewerModal({
  merishot,
  authorName,
  onClose,
}: {
  merishot: MerishotPayload;
  authorName: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Merishot from ${authorName}`}
      data-keep-dark="true"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-0 backdrop-blur-xl sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in mrdn-gpu relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border-0 bg-[#050508] shadow-[0_32px_100px_rgba(0,0,0,0.96),0_0_40px_-14px_rgba(34,211,238,0.4)] sm:h-full sm:max-h-[640px] sm:max-w-[400px] sm:rounded-[28px] sm:border sm:border-cyan-300/30"
      >
        <div className={`absolute inset-0 bg-gradient-to-br ${merishot.gradientClass}`} />
        {merishot.mediaType === 'video' && merishot.videoUrl ? (
          <video
            src={merishot.videoUrl}
            autoPlay
            loop
            playsInline
            style={{ filter: getCameraFilterCss(merishot.filter) }}
            className="absolute inset-0 h-full w-full object-cover opacity-95"
          />
        ) : (
          merishot.imageUrl && (
            <img
              src={merishot.imageUrl}
              alt={merishot.caption || 'Merishot snapshot'}
              referrerPolicy="no-referrer"
              style={{ filter: getCameraFilterCss(merishot.filter) }}
              className="absolute inset-0 h-full w-full object-cover opacity-95"
            />
          )
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/85" />

        <div className="relative z-10 px-4 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:pt-3.5">
          <div className="mb-3 h-[2.5px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="mrdn-progress-bar h-full w-full rounded-full bg-[#22d3ee]"
              style={{ animation: 'mrdn-progress-sweep 6000ms linear forwards' }}
              onAnimationEnd={onClose}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Aperture className="h-4 w-4 text-[#22d3ee]" />
              <div>
                <p className="text-[12.5px] font-semibold text-white">
                  {authorName} · Merishot
                </p>
                <p className="font-mono text-[9.5px] text-cyan-200/80">
                  Ephemeral · View once
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Merishot"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1" />

        {merishot.caption && (
          <div className="relative z-10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4">
            <p className="rounded-2xl border border-white/[0.12] bg-black/50 px-3.5 py-2.5 text-[13px] text-zinc-100 backdrop-blur-md">
              {merishot.caption}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function MerishotComposerModal({
  roomName,
  onSend,
  onClose,
}: {
  roomName: string;
  onSend: (payload: {
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: 'image' | 'video';
    filter?: string;
    file?: File | null;
    blob?: Blob | null;
    gradientClass: string;
    caption: string;
  }) => void;
  onClose: () => void;
}) {
  return (
    <LiveCameraModal
      mode="merishot"
      roomName={roomName}
      onConfirm={(result: LiveCameraResult) => {
        // TODO: upload result.file to Supabase Storage bucket 'meridian-media' + 24h expiry timestamp
        onSend({
          imageUrl: result.mediaType === 'image' ? result.dataUrl : undefined,
          videoUrl: result.mediaType === 'video' ? result.dataUrl : undefined,
          mediaType: result.mediaType,
          filter: result.filter,
          file: result.file,
          blob: result.blob,
          gradientClass: MERIARC_GRADIENTS[2],
          caption: result.caption,
        });
        onClose();
      }}
      onClose={onClose}
    />
  );
}
