'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Camera,
  Clock,
  Flame,
  Headphones,
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { MonogramBadge } from '@/src/components/MonogramBadge';
import {
  StatusIndicator,
  type StatusIndicatorStatus,
} from '@/src/components/StatusIndicator';
import {
  triggerHaptic,
  type ConversationItem,
} from '@/src/lib/meridian-chat-data';

const LOUNGE_EMOJIS = ['🔥', '❤️', '👏', '😂', '✨'];

/* -------------------------------------------------------------------------- */
/* #3 Active Now Strip (Top of Chats)                                         */
/* -------------------------------------------------------------------------- */

export function ActiveNowStrip({
  conversations,
  myDisplayName,
  myInitials,
  myStatus = 'online',
  hasActiveStory = false,
  storyJustPublished = false,
  onSelectConversation,
  onJoinLounge,
  onTapMyBubble,
}: {
  conversations: ConversationItem[];
  myDisplayName: string;
  myInitials: string;
  myStatus?: StatusIndicatorStatus;
  hasActiveStory?: boolean;
  storyJustPublished?: boolean;
  onSelectConversation: (convId: string) => void;
  onJoinLounge: () => void;
  onTapMyBubble?: () => void;
}) {
  const normalizedMe = (myDisplayName || '').trim().toLowerCase();

  return (
    <div className="mt-1 shrink-0 border-t border-[#161e2f]/[0.06] px-4 pb-3 pt-2.5 dark:border-white/[0.06]">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#525E66] dark:text-[#B6B0A4]">
          Active
        </span>
      </div>
      <div className="no-scrollbar flex items-start gap-3 overflow-x-auto pb-0.5">
        {/* Story camera tile */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onJoinLounge();
          }}
          aria-label="Open story camera"
          className="flex w-[56px] shrink-0 flex-col items-center gap-1.5 text-center transition-opacity active:opacity-75"
        >
          <span className="flex h-[50px] w-[50px] items-center justify-center">
            <span className="flex h-[44px] w-[44px] items-center justify-center rounded-full border border-[#B6B0A4]/50 bg-[#1B1E23] text-[#F2F0EC]">
              <Camera className="h-4 w-4 text-[#B6B0A4]" />
            </span>
          </span>
          <span className="w-[56px] truncate text-[10.5px] font-medium leading-tight text-[#161E2F] dark:text-[#F2F0EC]">
            Stories
          </span>
        </button>

        {/* Your presence / active story bubble */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            if (onTapMyBubble) onTapMyBubble();
            else onJoinLounge();
          }}
          aria-label={hasActiveStory ? 'View your published story' : 'Open story camera from your avatar'}
          className={`flex w-[56px] shrink-0 flex-col items-center gap-1.5 text-center transition-transform active:scale-[0.94] ${
            storyJustPublished ? 'mrdn-story-publish-pop' : ''
          }`}
        >
          <span className="relative inline-flex h-[50px] w-[50px] items-center justify-center">
            {hasActiveStory ? (
              <span className="relative inline-flex h-[50px] w-[50px] items-center justify-center rounded-full p-[2.5px]">
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-full ${
                    storyJustPublished ? 'mrdn-story-ring-sweep' : 'mrdn-story-ring-static'
                  }`}
                />
                <span className="relative inline-flex rounded-full bg-white p-[1.5px] dark:bg-[#2B343B]">
                  <MonogramBadge
                    name={myDisplayName || 'You'}
                    initials={myInitials || 'YO'}
                    tone="amber"
                    sizeClassName="h-[41px] w-[41px]"
                    textClassName="text-[11.5px]"
                  />
                </span>
              </span>
            ) : (
              <MonogramBadge
                name={myDisplayName || 'You'}
                initials={myInitials || 'YO'}
                tone="amber"
                sizeClassName="h-[44px] w-[44px]"
                textClassName="text-[12px]"
              />
            )}
            <StatusIndicator
              status={myStatus}
              size="sm"
              withRing
              ringClassName="ring-2 ring-white dark:ring-[#2B343B]"
              className="absolute bottom-0 right-0 z-10"
            />
          </span>
          <span className="w-[56px] truncate text-[10.5px] font-medium leading-tight text-[#161E2F] dark:text-[#F2F0EC]">
            {hasActiveStory ? 'Your story' : 'You'}
          </span>
        </button>

        {conversations.slice(0, 8).map((conv) => {
          const isSelf =
            !conv.isGroup &&
            !conv.isRoom &&
            Boolean(normalizedMe) &&
            conv.name.trim().toLowerCase() === normalizedMe;
          const status: StatusIndicatorStatus = isSelf
            ? myStatus
            : conv.isOnline
              ? 'online'
              : 'offline';

          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => onSelectConversation(conv.id)}
              className="flex w-[56px] shrink-0 flex-col items-center gap-1.5 text-center transition-transform active:scale-[0.94]"
            >
              <span className="relative inline-flex h-[50px] w-[50px] items-center justify-center">
                <MonogramBadge
                  name={conv.name}
                  initials={conv.initials}
                  tone={conv.tone}
                  sizeClassName="h-[44px] w-[44px]"
                  textClassName="text-[12px]"
                />
                <StatusIndicator
                  status={status}
                  size="sm"
                  withRing
                  ringClassName="ring-2 ring-white dark:ring-[#2B343B]"
                  className="absolute bottom-0 right-0"
                />
              </span>
              <span className="w-[56px] truncate text-[10.5px] leading-tight text-[#384358] dark:text-[#B6B0A4]">
                {conv.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* #4 Drop-In Audio / Hangout Lounge Modal                                    */
/* -------------------------------------------------------------------------- */

export function HangoutLoungeModal({
  roomName,
  myDisplayName,
  myInitials,
  onClose,
}: {
  roomName: string;
  myDisplayName: string;
  myInitials: string;
  onClose: () => void;
}) {
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [bursts, setBursts] = useState<{ id: number; emoji: string; left: number }[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const sendReaction = (emoji: string) => {
    triggerHaptic(8);
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const left = 20 + Math.floor(Math.random() * 60);
    setBursts((prev) => [...prev.slice(-6), { id, emoji, left }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1050);
  };

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Drop-in Audio Lounge"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[390px] overflow-hidden rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
      >
        {/* Floating reaction bursts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-24 z-20 h-32 overflow-hidden"
        >
          {bursts.map((b) => (
            <span
              key={b.id}
              style={{ left: `${b.left}%` }}
              className="mrdn-burst-pop absolute bottom-0 text-[28px]"
            >
              {b.emoji}
            </span>
          ))}
        </div>

        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/15 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#059669] dark:bg-[#10B981]/20 dark:text-[#10B981]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                Live Lounge
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#384358] dark:text-[#B6B0A4]">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-1 text-[17px] font-bold">
              {roomName || 'Meridian Lounge'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lounge"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Speaker stage */}
        <div className="mb-4 flex flex-col items-center gap-3 rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.04] px-4 py-6 text-center dark:border-white/[0.08] dark:bg-[#1B1E23]">
          <div className="relative flex items-center justify-center">
            {!isMuted && (
              <span
                aria-hidden="true"
                className="mrdn-speaker-breathe absolute -inset-2.5 rounded-full border border-[#10B981]/55"
              />
            )}
            <MonogramBadge
              name={myDisplayName || 'You'}
              initials={myInitials || 'YO'}
              tone="amber"
              sizeClassName="h-20 w-20"
              textClassName="text-[24px]"
            />
          </div>
          <div>
            <p className="text-[14px] font-bold">{myDisplayName || 'You'}</p>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#059669] dark:text-[#10B981]">
              {isMuted ? 'Mic muted · Listening' : 'Speaking in Lounge'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#161E2F]/[0.07] px-2.5 py-1 text-[11px] text-[#384358] dark:bg-[#2B343B] dark:text-[#B6B0A4]">
            <Users className="h-3 w-3" />
            <span>1 in lounge (invite friends from Chats!)</span>
          </span>
        </div>

        {/* Live floating reactions */}
        <div className="mb-4 flex items-center justify-center gap-2">
          {LOUNGE_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => sendReaction(emoji)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#161E2F]/10 bg-[#161E2F]/[0.04] text-[18px] transition-transform active:scale-[0.88] dark:border-white/[0.10] dark:bg-[#1B1E23]"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setIsMuted((m) => !m);
            }}
            className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[13px] font-semibold transition-colors ${
              isMuted
                ? 'bg-[#161E2F] text-white dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                : 'border border-[#161E2F]/12 bg-[#161E2F]/[0.06] text-[#161E2F] dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]'
            }`}
          >
            {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{isMuted ? 'Unmute' : 'Mute'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#E11D48] text-[13px] font-semibold text-white transition-transform active:scale-[0.96]"
          >
            <PhoneOff className="h-4 w-4" />
            <span>Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* #5 Streak Flame & Memories Calendar Card (Updates Hub)                     */
/* -------------------------------------------------------------------------- */

const STREAK_STORAGE_KEY = 'meridian_streak_v1';

export function MemoriesStreakCard({ messageCount }: { messageCount: number }) {
  const [streakDays] = useState<number>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STREAK_STORAGE_KEY) : null;
      if (saved) {
        const parsed = JSON.parse(saved) as { days?: number; lastDay?: string };
        const today = new Date().toDateString();
        if (parsed.lastDay === today && typeof parsed.days === 'number') return parsed.days;
        const nextDays = typeof parsed.days === 'number' ? parsed.days + 1 : 1;
        window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify({ days: nextDays, lastDay: today }));
        return nextDays;
      }
      const today = new Date().toDateString();
      window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify({ days: 1, lastDay: today }));
      return 1;
    } catch {
      return 1;
    }
  });

  const now = new Date();
  const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const activeTodayIdx = (now.getDay() + 6) % 7;

  return (
    <div className="rounded-[22px] border border-[#161e2f]/[0.08] bg-white/70 p-3.5 dark:border-white/[0.08] dark:bg-[#1B1E23]/90">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
          <Calendar className="h-3.5 w-3.5 text-[#541a2e] dark:text-[#B6B0A4]" />
          Memories · {monthLabel}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-500 dark:text-amber-300">
          <Flame className="h-3 w-3" />
          <span>{streakDays}d streak</span>
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((d, idx) => {
          const isToday = idx === activeTodayIdx;
          const isPast = idx < activeTodayIdx && idx >= Math.max(0, activeTodayIdx - streakDays + 1);
          return (
            <div
              key={`${d}-${idx}`}
              className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10.5px] font-semibold ${
                isToday
                  ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : isPast
                    ? 'bg-[#059669]/15 text-[#059669] dark:bg-[#10B981]/20 dark:text-[#10B981]'
                    : 'bg-[#161E2F]/[0.04] text-[#384358] dark:bg-[#2B343B] dark:text-[#B6B0A4]'
              }`}
            >
              <span>{d}</span>
              <span className="mt-0.5 text-[9px]">{isToday ? '★' : isPast ? '●' : '·'}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#384358] dark:text-[#B6B0A4]">
        <Sparkles className="h-3 w-3 shrink-0 text-[#B6B0A4]" />
        <span>
          {messageCount > 0
            ? `${messageCount} recent moments active in this session`
            : 'Send a message or post daily to build your streak!'}
        </span>
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* #6 Smart Message Scheduling Modal                                          */
/* -------------------------------------------------------------------------- */

export function ScheduleMessageModal({
  chatName,
  onSchedule,
  onClose,
}: {
  chatName: string;
  onSchedule: (text: string, sendAtMs: number, label: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [delaySec, setDelaySec] = useState(10);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const OPTIONS = [
    { sec: 10, label: '10s Demo' },
    { sec: 60, label: '1 Min' },
    { sec: 3600, label: '1 Hour' },
    { sec: 86400, label: 'Tomorrow' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    const chosen = OPTIONS.find((o) => o.sec === delaySec) ?? OPTIONS[0];
    onSchedule(trimmed, Date.now() + delaySec * 1000, chosen.label);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Schedule message"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)' }} className="text-[16px] font-bold">
              Schedule Message
            </h3>
            <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
              Auto-sends to {chatName} when timer hits zero
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-2.5 grid grid-cols-4 gap-1.5">
          {OPTIONS.map((opt) => (
            <button
              key={opt.sec}
              type="button"
              onClick={() => setDelaySec(opt.sec)}
              className={`h-9 rounded-xl text-[11px] font-semibold ${
                delaySec === opt.sec
                  ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : 'bg-[#161E2F]/[0.05] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message to auto-send..."
          className="h-11 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[14px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
        />

        <button
          type="submit"
          disabled={!text.trim()}
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
        >
          <Clock className="h-4 w-4" />
          <span>Schedule Send</span>
        </button>
      </form>
    </div>
  );
}
