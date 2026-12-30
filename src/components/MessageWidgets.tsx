'use client';

import React, { useEffect, useState } from 'react';
import {
  AtSign,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Globe,
  Hash,
  Image as ImageIcon,
  Music2,
  Pause,
  Play,
  Search,
  Video,
  X,
} from 'lucide-react';
import {
  EMOJI_PICKER_GROUPS,
  type ConversationNotificationSetting,
  type MessageAttachment,
  type MutePreset,
  type NotificationLevel,
  type VoiceNotePayload,
} from '@/src/lib/meridian-data';

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const VoiceElapsedClock = React.memo(function VoiceElapsedClock({
  isPlaying,
  durationSec,
  seekOffsetSec,
  playSession,
  onComplete,
}: {
  isPlaying: boolean;
  durationSec: number;
  seekOffsetSec: number;
  playSession: number;
  onComplete: () => void;
}) {
  const [elapsed, setElapsed] = useState(seekOffsetSec);

  useEffect(() => {
    setElapsed(seekOffsetSec);
  }, [seekOffsetSec, playSession]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= durationSec) {
          onComplete();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, durationSec, playSession, onComplete]);

  return (
    <span>
      {isPlaying || seekOffsetSec > 0 ? formatSeconds(Math.min(durationSec, elapsed)) : 'Voice note'}
    </span>
  );
});

export const VoiceNotePlayer = React.memo(function VoiceNotePlayer({
  voiceNote,
  isYou,
}: {
  voiceNote: VoiceNotePayload;
  isYou: boolean;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [seekRatio, setSeekRatio] = useState(0);
  const [playSession, setPlaySession] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  const handleComplete = React.useCallback(() => {
    setIsPlaying(false);
    setSeekRatio(0);
    setPlaySession((s) => s + 1);
  }, []);

  const remainingSec = Math.max(0.2, voiceNote.durationSec * (1 - seekRatio));
  const activeColor = isYou ? 'bg-indigo-200' : 'bg-[#22d3ee]';
  const transcriptText =
    voiceNote.transcript ||
    'Voice clip ready — live transcription hooks will appear here once connected.';

  return (
    <div className="w-full min-w-0 max-w-[320px]">
      <div
        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
          isYou ? 'border-indigo-300/20 bg-black/25' : 'border-white/[0.08] bg-black/28'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.92] ${
            isYou
              ? 'bg-white text-zinc-950 hover:bg-zinc-200'
              : 'border border-white/[0.14] bg-white/[0.1] text-white hover:bg-white/[0.18]'
          }`}
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          )}
        </button>

        <div className="flex flex-1 flex-col gap-1.5">
          <div
            className="relative flex h-6 cursor-pointer items-center gap-[3px] overflow-hidden"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              setSeekRatio(ratio);
              setPlaySession((s) => s + 1);
            }}
          >
            {voiceNote.bars.map((height, idx) => {
              const barRatio = idx / voiceNote.bars.length;
              const pastSeek = barRatio <= seekRatio && seekRatio > 0;
              return (
                <span
                  key={idx}
                  className={`w-[2.5px] flex-1 origin-center rounded-full transition-colors duration-150 ${
                    pastSeek ? activeColor : 'bg-white/25'
                  } ${isPlaying ? 'mrdn-rec-bar' : ''}`}
                  style={{
                    transform: `scaleY(${Math.max(0.22, height / 100)})`,
                    animationDelay: isPlaying ? `${(idx % 6) * 0.08}s` : undefined,
                    height: '100%',
                  }}
                />
              );
            })}
            {/* GPU-only scaleX playback progress hairline */}
            <span
              key={playSession}
              aria-hidden="true"
              className={`mrdn-progress-bar pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] rounded-full ${activeColor} opacity-80`}
              style={{
                transform: `scaleX(${seekRatio})`,
                animation: `mrdn-progress-sweep ${remainingSec}s linear forwards`,
                animationPlayState: isPlaying ? 'running' : 'paused',
              }}
              onAnimationEnd={handleComplete}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] tabular-nums text-zinc-400">
            <VoiceElapsedClock
              isPlaying={isPlaying}
              durationSec={voiceNote.durationSec}
              seekOffsetSec={Math.floor(seekRatio * voiceNote.durationSec)}
              playSession={playSession}
              onComplete={handleComplete}
            />
            <span>{formatSeconds(voiceNote.durationSec)}</span>
          </div>
        </div>
      </div>

      {/* Compact Voice-to-Text Transcript Toggle */}
      <div className="mt-1.5 flex items-center justify-between px-0.5">
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          aria-expanded={showTranscript}
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium tracking-tight transition-colors duration-150 ${
            showTranscript
              ? 'border-white/[0.16] bg-white/[0.08] text-white/90'
              : 'border-white/[0.07] bg-white/[0.03] text-white/50 hover:border-white/[0.14] hover:text-white/85'
          }`}
        >
          <span className="font-mono text-[10px] font-semibold">Aa</span>
          <span>{showTranscript ? 'Hide transcript' : 'Transcript'}</span>
        </button>
      </div>

      {showTranscript && (
        // TODO: wire server-side transcription API (Whisper / Deepgram)
        <p className="mrdn-preview-in mrdn-gpu mt-1.5 rounded-lg border border-white/[0.07] border-t-white/[0.11] bg-black/32 px-2.5 py-2 text-[12px] leading-relaxed text-white/70">
          {transcriptText}
        </p>
      )}
    </div>
  );
});

const TOKEN_REGEX = /(https?:\/\/[^\s]+|@(?:everyone|[\w.-]+)|#[\w-]+)/gi;

export function extractFirstUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s]+/i);
  return match ? match[0].replace(/[),.;]+$/, '') : null;
}

interface UrlMeta {
  host: string;
  title: string;
  subtitle: string;
  thumbKind: 'github' | 'youtube' | 'spotify' | 'web';
  thumbClass: string;
  badgeClass: string;
}

function describeUrl(rawUrl: string): UrlMeta | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.replace(/^www\./, '');
    const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';

    if (host.includes('github.com')) {
      const cleanPath = path.replace(/^\//, '') || 'Repository';
      return {
        host: 'github.com',
        title: cleanPath,
        subtitle: 'Source repository, session notes & workspace updates',
        thumbKind: 'github',
        thumbClass: 'from-indigo-500/20 via-[#10101b] to-white/[0.04] border-white/[0.1]',
        badgeClass: 'text-indigo-300',
      };
    }
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      return {
        host: 'youtube.com',
        title: path.includes('watch') ? 'Ambient Session — YouTube' : 'Video preview',
        subtitle: rawUrl.replace(/^https?:\/\//, '').slice(0, 52),
        thumbKind: 'youtube',
        thumbClass: 'from-[#525E66]/35 via-[#2B343B] to-[#1B1E23] border-white/[0.10]',
        badgeClass: 'text-[#B6B0A4]',
      };
    }
    if (host.includes('spotify.com') || host.includes('open.spotify')) {
      return {
        host: 'open.spotify.com',
        title: path ? path.replace(/^\//, '').replace(/[-_/]+/g, ' ') : 'Shared Playlist',
        subtitle: 'Open in Spotify · Listen Together compatible',
        thumbKind: 'spotify',
        thumbClass: 'from-emerald-500/20 via-[#091511] to-white/[0.04] border-white/[0.1]',
        badgeClass: 'text-emerald-300',
      };
    }
    return {
      host,
      title: path ? path.replace(/^\//, '').replace(/[-_]/g, ' ') : host,
      subtitle: rawUrl.replace(/^https?:\/\//, '').slice(0, 52),
      thumbKind: 'web',
      thumbClass: 'from-cyan-500/15 via-[#0a1218] to-white/[0.04] border-white/[0.1]',
      badgeClass: 'text-cyan-300',
    };
  } catch {
    return null;
  }
}

export const LinkPreviewCard = React.memo(function LinkPreviewCard({ url }: { url: string }) {
  const meta = describeUrl(url);
  if (!meta) return null;

  // TODO: replace client URL parser with cached Open Graph unfurl endpoint
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group/og mt-2.5 flex w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-xl border border-white/[0.08] border-t-white/[0.13] bg-[#09090f]/92 p-2.5 transition-colors duration-200 hover:border-white/[0.18]"
    >
      <span
        aria-hidden="true"
        className={`relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-gradient-to-br ${meta.thumbClass}`}
      >
        {meta.thumbKind === 'youtube' ? (
          <Video className="h-5 w-5 text-rose-300/90" />
        ) : meta.thumbKind === 'spotify' ? (
          <Music2 className="h-5 w-5 text-emerald-300/90" />
        ) : (
          <Globe className="h-5 w-5 text-white/75" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block font-mono text-[9.5px] uppercase tracking-[0.1em] ${meta.badgeClass}`}
        >
          {meta.host}
        </span>
        <span className="mt-0.5 block break-words text-[12.5px] font-semibold tracking-tight text-white/95 group-hover/og:text-white sm:truncate">
          {meta.title}
        </span>
        <span className="block break-words text-[11px] text-white/45 sm:truncate">{meta.subtitle}</span>
      </span>
      <ExternalLink className="mr-1 h-3.5 w-3.5 shrink-0 text-white/35 transition-colors group-hover/og:text-white/80" />
    </a>
  );
});

export function HighlightedText({
  text,
  query,
}: {
  text: string;
  query?: string;
}) {
  const trimmed = query?.trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, idx) =>
          part.toLowerCase() === trimmed.toLowerCase() ? (
            <mark
              key={idx}
              className="rounded bg-[#22d3ee]/28 px-0.5 text-white ring-1 ring-[#22d3ee]/35"
            >
              {part}
            </mark>
          ) : (
            <React.Fragment key={idx}>{part}</React.Fragment>
          )
        )}
      </>
    );
  }

  return (
    <>
      {text.split(TOKEN_REGEX).map((part, i) => {
        if (/^https?:\/\//i.test(part)) {
          return (
            <a
              key={i}
              href={part.replace(/[),.;]+$/, '')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-200 underline decoration-indigo-400/50 underline-offset-2 transition-colors hover:text-white"
            >
              {part}
            </a>
          );
        }
        if (/^@(?:everyone|[\w.-]+)$/i.test(part)) {
          return (
            <span
              key={i}
              className="inline-block rounded-md border border-indigo-400/25 bg-indigo-500/18 px-1.5 py-0.2 text-[0.92em] font-medium text-indigo-200"
            >
              {part}
            </span>
          );
        }
        if (/^#[\w-]+$/i.test(part)) {
          return (
            <span
              key={i}
              className="inline-block rounded-md border border-cyan-400/25 bg-cyan-500/14 px-1.5 py-0.2 text-[0.92em] font-medium text-cyan-200"
            >
              {part}
            </span>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}

/** Multi-image gallery grid inside a single bubble with hover zoom and lightbox trigger. */
export const MultiImageGrid = React.memo(function MultiImageGrid({
  images,
  failedMap,
  onImageError,
  onOpenIndex,
  hasTextAbove,
}: {
  images: MessageAttachment[];
  failedMap: Record<string, boolean>;
  onImageError: (attachmentId: string) => void;
  onOpenIndex: (index: number) => void;
  hasTextAbove: boolean;
}) {
  const visible = images.slice(0, 4);
  const overflowCount = images.length - 4;
  const gridCols = visible.length === 1 ? 'grid-cols-1' : 'grid-cols-2';

  return (
    <div
      className={`grid ${gridCols} gap-1.5 overflow-hidden rounded-xl ${
        hasTextAbove ? 'mt-2.5' : ''
      } w-full min-w-0 max-w-[380px]`}
    >
      {visible.map((img, idx) => {
        const spanFull = visible.length === 3 && idx === 0;
        const failed = failedMap[img.id];
        return (
          <button
            key={img.id}
            type="button"
            onClick={() => onOpenIndex(idx)}
            aria-label={`Open ${img.name}`}
            className={`group/img relative overflow-hidden rounded-lg border border-white/[0.08] bg-black/35 transition-colors hover:border-white/[0.22] ${
              spanFull ? 'col-span-2 aspect-[16/9]' : 'aspect-[4/3]'
            }`}
          >
            {failed ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-white/40">
                <ImageIcon className="h-4 w-4" />
                <span className="max-w-[90%] truncate text-[10px]">{img.name}</span>
              </div>
            ) : (
              <img
                src={img.url}
                alt={img.name}
                referrerPolicy="no-referrer"
                onError={() => onImageError(img.id)}
                className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/img:scale-[1.04]"
              />
            )}
            {overflowCount > 0 && idx === 3 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/62 font-mono text-sm font-semibold tabular-nums text-white backdrop-blur-sm">
                +{overflowCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
});

export interface AutocompleteOption {
  id: string;
  label: string;
  insertText: string;
  subtitle: string;
  kind: 'mention' | 'room';
}

export const AutocompletePopover = React.memo(function AutocompletePopover({
  trigger,
  options,
  activeIndex,
  onSelect,
}: {
  trigger: '@' | '#';
  options: AutocompleteOption[];
  activeIndex: number;
  onSelect: (option: AutocompleteOption) => void;
}) {
  if (options.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label={trigger === '@' ? 'Mention suggestions' : 'Room suggestions'}
      onClick={(e) => e.stopPropagation()}
      className="mrdn-preview-in mrdn-gpu absolute bottom-full left-0 z-30 mb-2 w-64 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-white/[0.1] border-t-white/[0.14] bg-[#0b0b12]/95 p-1.5 shadow-[0_20px_54px_rgba(0,0,0,0.88)] backdrop-blur-md"
    >
      <p className="px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/40">
        {trigger === '@' ? 'Mentions' : 'Rooms'}
      </p>
      <div className="space-y-0.5">
        {options.map((opt, idx) => (
          <button
            key={opt.id}
            type="button"
            role="option"
            aria-selected={idx === activeIndex}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(opt);
            }}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
              idx === activeIndex
                ? 'bg-white/[0.1] text-white'
                : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.04] text-white/70">
                {opt.kind === 'mention' ? (
                  <AtSign className="h-3 w-3 text-indigo-300" />
                ) : (
                  <Hash className="h-3 w-3 text-[#22d3ee]" />
                )}
              </span>
              <span className="truncate text-[12.5px] font-medium tracking-tight">
                {opt.label}
              </span>
            </span>
            <span className="shrink-0 font-mono text-[10px] text-white/35">
              {opt.subtitle}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
});

export type SearchFilterChip =
  | 'has:merishot'
  | 'has:poll'
  | 'has:file';

const SEARCH_FILTER_CHIPS: SearchFilterChip[] = [
  'has:merishot',
  'has:poll',
  'has:file',
];

export const InRoomSearchBar = React.memo(function InRoomSearchBar({
  query,
  activeFilters,
  matchCount,
  currentMatchIndex,
  onChangeQuery,
  onToggleFilter,
  onPrev,
  onNext,
  onClose,
}: {
  query: string;
  activeFilters: SearchFilterChip[];
  matchCount: number;
  currentMatchIndex: number;
  onChangeQuery: (value: string) => void;
  onToggleFilter: (chip: SearchFilterChip) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const hasCriteria = query.trim().length > 0 || activeFilters.length > 0;

  return (
    <div
      role="search"
      aria-label="Search in room"
      className="mrdn-preview-in mrdn-gpu shrink-0 border-b border-white/[0.07] bg-[#08080d]/92 px-4 py-2.5 backdrop-blur-md sm:px-6"
    >
      <div className="mx-auto flex max-w-[780px] flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8.5 flex-1 items-center gap-2 rounded-xl border border-white/[0.09] border-t-white/[0.13] bg-black/45 px-3 focus-within:border-white/[0.2]">
            <Search className="h-3.5 w-3.5 shrink-0 text-white/40" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => onChangeQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onClose();
                if (e.key === 'Enter') {
                  if (e.shiftKey) onPrev();
                  else onNext();
                }
              }}
              placeholder="Search messages in this room..."
              className="w-full bg-transparent text-base tracking-tight text-white/95 outline-none placeholder:text-white/35 md:text-[12.5px]"
            />
            {hasCriteria && (
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-white/45">
                {matchCount === 0 ? '0 matches' : `${currentMatchIndex + 1}/${matchCount}`}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={matchCount === 0}
              onClick={onPrev}
              aria-label="Previous match"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={matchCount === 0}
              onClick={onNext}
              aria-label="Next match"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/55 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SEARCH_FILTER_CHIPS.map((chip) => {
            const active = activeFilters.includes(chip);
            return (
              <button
                key={chip}
                type="button"
                onClick={() => onToggleFilter(chip)}
                className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] tracking-tight transition-colors ${
                  active
                    ? 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/[0.07] bg-white/[0.03] text-white/50 hover:border-white/[0.14] hover:text-white/85'
                }`}
              >
                {chip}
              </button>
            );
          })}
          <kbd className="ml-auto hidden rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9.5px] text-white/35 sm:inline-block">
            Esc
          </kbd>
        </div>
      </div>
    </div>
  );
});

export const NotificationMenuPopover = React.memo(function NotificationMenuPopover({
  setting,
  onSetLevel,
  onMutePreset,
}: {
  setting: ConversationNotificationSetting;
  onSetLevel: (level: Exclude<NotificationLevel, 'muted'>) => void;
  onMutePreset: (preset: MutePreset) => void;
}) {
  return (
    <div
      role="menu"
      aria-label="Notification settings"
      onClick={(e) => e.stopPropagation()}
      className="mrdn-preview-in mrdn-gpu absolute right-0 top-10 z-40 w-56 rounded-2xl border border-white/[0.1] border-t-white/[0.14] bg-[#0c0c13]/96 p-1.5 shadow-[0_22px_54px_rgba(0,0,0,0.9)] backdrop-blur-md"
    >
      <p className="px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/40">
        Notifications
      </p>
      <button
        type="button"
        role="menuitem"
        onClick={() => onSetLevel('all')}
        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[12px] tracking-tight transition-colors ${
          setting.level === 'all'
            ? 'bg-white/[0.09] text-white'
            : 'text-white/70 hover:bg-white/[0.05] hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2">
          <Bell className="h-3.5 w-3.5" />
          <span>All messages</span>
        </span>
        {setting.level === 'all' && <Check className="h-3.5 w-3.5 text-emerald-400" />}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => onSetLevel('mentions')}
        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[12px] tracking-tight transition-colors ${
          setting.level === 'mentions'
            ? 'bg-white/[0.09] text-white'
            : 'text-white/70 hover:bg-white/[0.05] hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2">
          <AtSign className="h-3.5 w-3.5" />
          <span>@Mentions only</span>
        </span>
        {setting.level === 'mentions' && <Check className="h-3.5 w-3.5 text-emerald-400" />}
      </button>

      <div className="my-1.5 border-t border-white/[0.07]" />

      <p className="flex items-center gap-1.5 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/40">
        <Clock className="h-3 w-3" />
        <span>Mute</span>
      </p>
      <div className="grid grid-cols-3 gap-1 px-1 pb-1">
        {(['1h', '8h', 'always'] as MutePreset[]).map((preset) => {
          const active = setting.level === 'muted' && setting.presetLabel === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onMutePreset(preset)}
              className={`h-7 rounded-lg border font-mono text-[10.5px] tabular-nums transition-colors ${
                active
                  ? 'border-[#B6B0A4]/40 bg-[#525E66] text-[#F2F0EC]'
                  : 'border-white/[0.07] bg-white/[0.03] text-white/60 hover:border-white/[0.14] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {preset === 'always' ? 'Always' : preset}
            </button>
          );
        })}
      </div>
      {setting.level === 'muted' && (
        <button
          type="button"
          onClick={() => onSetLevel('all')}
          className="mt-0.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.03] py-1.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          <BellOff className="h-3 w-3 text-rose-400" />
          <span>Unmute ({setting.presetLabel})</span>
        </button>
      )}
    </div>
  );
});

export const EmojiPickerPopover = React.memo(function EmojiPickerPopover({
  onSelect,
  align = 'right',
}: {
  onSelect: (emoji: string) => void;
  align?: 'left' | 'right';
}) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`mrdn-preview-in mrdn-gpu absolute bottom-full z-50 mb-3 w-[264px] max-w-[calc(100vw-24px)] rounded-2xl border border-white/[0.1] border-t-white/[0.14] bg-[#0b0b10]/95 p-3 shadow-[0_20px_54px_rgba(0,0,0,0.88)] backdrop-blur-xl ${
        align === 'right' ? 'right-0' : 'left-0'
      }`}
    >
      <div className="space-y-2.5">
        {EMOJI_PICKER_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1 px-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-500">
              {group.label}
            </p>
            <div className="grid grid-cols-8 gap-0.5">
              {group.emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onSelect(emoji)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[15px] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 hover:bg-white/[0.12]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
