'use client';

import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  CalendarClock,
  Check,
  Clock,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Receipt,
  Sparkles,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

export type SpecialFeatureKind = 'capsule' | 'mood' | 'split' | 'event' | 'spoiler';

export type ParsedSpecialMessage =
  | { kind: 'capsule'; unlockAtMs: number; secretText: string }
  | { kind: 'mood'; emoji: string; label: string; note: string }
  | { kind: 'split'; title: string; total: number; currency: string; peopleCount: number }
  | { kind: 'event'; title: string; targetMs: number }
  | { kind: 'spoiler'; teaser: string; secretText: string };

export function parseSpecialMessage(text?: string | null): ParsedSpecialMessage | null {
  if (!text) return null;
  if (/^\[CAPSULE\]\s*/i.test(text)) {
    const parts = text.replace(/^\[CAPSULE\]\s*/i, '').split('|').map((p) => p.trim());
    const unlockAtMs = Number(parts[0]);
    const secretText = parts.slice(1).join(' | ');
    if (Number.isFinite(unlockAtMs) && secretText) {
      return { kind: 'capsule', unlockAtMs, secretText };
    }
  }
  if (/^\[MOOD\]\s*/i.test(text)) {
    const parts = text.replace(/^\[MOOD\]\s*/i, '').split('|').map((p) => p.trim());
    if (parts.length >= 2) {
      return {
        kind: 'mood',
        emoji: parts[0] || '🫂',
        label: parts[1] || 'Thinking of you',
        note: parts.slice(2).join(' | '),
      };
    }
  }
  if (/^\[SPLIT\]\s*/i.test(text)) {
    const parts = text.replace(/^\[SPLIT\]\s*/i, '').split('|').map((p) => p.trim());
    const title = parts[0] || 'Bill Split';
    const total = Number(parts[1]);
    const peopleCount = Math.max(2, Math.min(12, Math.floor(Number(parts[2]) || 2)));
    const currency = parts[3] || '₹';
    if (Number.isFinite(total) && total > 0) {
      return { kind: 'split', title, total, currency, peopleCount };
    }
  }
  if (/^\[EVENT\]\s*/i.test(text)) {
    const parts = text.replace(/^\[EVENT\]\s*/i, '').split('|').map((p) => p.trim());
    const title = parts[0] || 'Hangout Event';
    const targetMs = Number(parts[1]);
    if (Number.isFinite(targetMs)) {
      return { kind: 'event', title, targetMs };
    }
  }
  if (/^\[SPOILER\]\s*/i.test(text)) {
    const parts = text.replace(/^\[SPOILER\]\s*/i, '').split('|').map((p) => p.trim());
    if (parts.length >= 2) {
      return {
        kind: 'spoiler',
        teaser: parts[0] || 'Hidden message',
        secretText: parts.slice(1).join(' | '),
      };
    }
  }
  return null;
}

function formatCountdown(remainingMs: number): string {
  const safe = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(safe / 86400);
  const hrs = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (days > 0) return `${days}d ${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SpecialMessageCard({
  parsed,
  messageId,
  footer,
  onHugBack,
  syncedPaidSlots,
  syncedRsvp,
  syncedRsvpCount,
  onTogglePaid,
  onToggleRsvp,
}: {
  parsed: ParsedSpecialMessage;
  messageId: string;
  footer: React.ReactNode;
  onHugBack?: () => void;
  syncedPaidSlots?: number[];
  syncedRsvp?: boolean;
  syncedRsvpCount?: number;
  onTogglePaid?: (slotIndex: number) => void;
  onToggleRsvp?: () => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [opened, setOpened] = useState(false);
  const [hugged, setHugged] = useState(false);
  const [localRsvp, setLocalRsvp] = useState(false);
  const [localPaidSlots, setLocalPaidSlots] = useState<number[]>([]);
  const paidSlots = syncedPaidSlots ?? localPaidSlots;
  const rsvp = syncedRsvp ?? localRsvp;

  useEffect(() => {
    if (parsed.kind !== 'capsule' && parsed.kind !== 'event') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [parsed.kind]);

  if (parsed.kind === 'capsule') {
    const remaining = parsed.unlockAtMs - nowMs;
    const isUnlocked = remaining <= 0;
    return (
      <div className="w-[252px] max-w-full rounded-2xl border border-[#161E2F]/15 bg-white/90 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
            {isUnlocked ? <Unlock className="h-3.5 w-3.5 text-[#10B981]" /> : <Lock className="h-3.5 w-3.5" />}
            Time Capsule
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums ${
              isUnlocked
                ? 'bg-[#059669]/12 text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]'
                : 'bg-[#161E2F]/[0.07] text-[#384358] dark:bg-[#2B343B] dark:text-[#B6B0A4]'
            }`}
          >
            {isUnlocked ? 'Unlocked' : formatCountdown(remaining)}
          </span>
        </div>
        {isUnlocked && opened ? (
          <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2.5 text-[13px] leading-snug text-[#161E2F] dark:text-[#F2F0EC]">
            {parsed.secretText}
          </div>
        ) : (
          <button
            type="button"
            disabled={!isUnlocked}
            onClick={() => {
              triggerHaptic(12);
              setOpened(true);
            }}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-transform active:scale-[0.97] ${
              isUnlocked
                ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                : 'cursor-not-allowed border border-dashed border-[#161E2F]/15 bg-[#161E2F]/[0.04] text-[#384358] dark:border-white/[0.12] dark:bg-[#2B343B]/65 dark:text-[#B6B0A4]'
            }`}
          >
            {isUnlocked ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Tap to Open Capsule</span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" />
                <span>Sealed until timer ends</span>
              </>
            )}
          </button>
        )}
        {footer}
      </div>
    );
  }

  if (parsed.kind === 'mood') {
    return (
      <div className="w-[248px] max-w-full rounded-2xl border border-[#161E2F]/15 bg-white/90 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#161E2F]/[0.06] text-[20px] dark:bg-[#2B343B]">
            {parsed.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
              Mood Check-In
            </p>
            <p className="truncate text-[13.5px] font-bold">{parsed.label}</p>
          </div>
        </div>
        {parsed.note && (
          <p className="mt-2 text-[12px] leading-snug text-[#384358] dark:text-[#B6B0A4]">
            {parsed.note}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            setHugged(true);
            onHugBack?.();
          }}
          className={`mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl text-[12px] font-semibold transition-transform active:scale-[0.96] ${
            hugged
              ? 'bg-[#059669]/15 text-[#059669] dark:bg-[#10B981]/20 dark:text-[#10B981]'
              : 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${hugged ? 'fill-current' : ''}`} />
          <span>{hugged ? 'Warmth Sent' : 'Send Hug Back'}</span>
        </button>
        {footer}
      </div>
    );
  }

  if (parsed.kind === 'split') {
    const perPerson = parsed.total / parsed.peopleCount;
    const paidPct = Math.round((paidSlots.length / parsed.peopleCount) * 100);
    const toggleSlot = (slot: number) => {
      triggerHaptic(8);
      setLocalPaidSlots((prev) =>
        prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
      );
      onTogglePaid?.(slot);
    };
    return (
      <div className="w-[258px] max-w-full rounded-2xl border border-[#161E2F]/15 bg-white/90 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
            <Receipt className="h-3.5 w-3.5" />
            Split Bill
          </span>
          <span className="font-mono text-[10.5px] font-semibold text-[#059669] dark:text-[#10B981]">
            {paidSlots.length}/{parsed.peopleCount} paid
          </span>
        </div>
        <p className="text-[13.5px] font-bold">{parsed.title}</p>
        <p className="mt-0.5 text-[12px] text-[#384358] dark:text-[#B6B0A4]">
          Total {parsed.currency}
          {parsed.total.toFixed(0)} ·{' '}
          <span className="font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
            {parsed.currency}
            {perPerson.toFixed(0)} each
          </span>
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#161E2F]/10 dark:bg-[#2B343B]">
          <div
            style={{ width: `${paidPct}%` }}
            className="h-full rounded-full bg-[#059669] transition-[width] duration-300 dark:bg-[#10B981]"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {Array.from({ length: parsed.peopleCount }, (_, i) => {
            const isPaid = paidSlots.includes(i);
            return (
              <button
                key={`${messageId}-p-${i}`}
                type="button"
                onClick={() => toggleSlot(i)}
                className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                  isPaid
                    ? 'border-[#059669]/40 bg-[#059669]/15 text-[#059669] dark:border-[#10B981]/45 dark:bg-[#10B981]/20 dark:text-[#10B981]'
                    : 'border-[#161E2F]/10 bg-[#161E2F]/[0.04] text-[#384358] dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#B6B0A4]'
                }`}
              >
                {isPaid && <Check className="h-3 w-3" />}
                <span>#{i + 1}</span>
              </button>
            );
          })}
        </div>
        {footer}
      </div>
    );
  }

  if (parsed.kind === 'event') {
    const remaining = parsed.targetMs - nowMs;
    const isNow = remaining <= 0;
    return (
      <div className="w-[252px] max-w-full rounded-2xl border border-[#161E2F]/15 bg-white/90 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
            <CalendarClock className="h-3.5 w-3.5" />
            Countdown
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-2 py-0.5 text-[9.5px] font-semibold uppercase text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
            {isNow ? 'Happening now' : 'Live'}
          </span>
        </div>
        <p className="text-[14px] font-bold">{parsed.title}</p>
        <p className="mt-1 font-mono text-[16px] font-bold tabular-nums text-[#541a2e] dark:text-[#B6B0A4]">
          {isNow ? '00:00' : formatCountdown(remaining)}
        </p>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            setLocalRsvp((prev) => !prev);
            onToggleRsvp?.();
          }}
          className={`mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl text-[12px] font-semibold transition-transform active:scale-[0.96] ${
            rsvp
              ? 'bg-[#059669]/15 text-[#059669] dark:bg-[#10B981]/20 dark:text-[#10B981]'
              : 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
          }`}
        >
          {rsvp ? <Check className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
          <span>
            {rsvp
              ? `You're In!${syncedRsvpCount && syncedRsvpCount > 0 ? ` (${syncedRsvpCount})` : ''}`
              : `I'm In! (RSVP)${syncedRsvpCount && syncedRsvpCount > 0 ? ` · ${syncedRsvpCount}` : ''}`}
          </span>
        </button>
        {footer}
      </div>
    );
  }

  // spoiler
  return (
    <div className="w-[248px] max-w-full rounded-2xl border border-[#161E2F]/15 bg-white/90 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
          {opened ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          Spoiler / Secret
        </span>
        <span className="text-[10px] text-[#384358] dark:text-[#B6B0A4]">{parsed.teaser}</span>
      </div>
      <div className="relative overflow-hidden rounded-xl border border-[#161E2F]/10 bg-[#161E2F]/[0.05] px-3 py-2.5 dark:border-white/[0.08] dark:bg-[#2B343B]">
        <p
          className={`text-[13px] leading-snug transition-[filter,opacity] duration-200 ${
            opened ? 'blur-0 opacity-100' : 'select-none blur-[6px] opacity-65'
          }`}
        >
          {parsed.secretText}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          triggerHaptic(8);
          setOpened((prev) => !prev);
        }}
        className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-[#161E2F] text-[12px] font-semibold text-white transition-transform active:scale-[0.96] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
      >
        {opened ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        <span>{opened ? 'Hide Secret' : 'Reveal Secret'}</span>
      </button>
      {footer}
    </div>
  );
}

const BATTERY_STORAGE_KEY = 'meridian_social_battery_v1';
const BATTERY_LEVELS = [
  { pct: 20, label: 'Low', hint: 'Quiet mode' },
  { pct: 50, label: 'Chill', hint: 'Texts welcome' },
  { pct: 80, label: 'Good', hint: 'Down to hang' },
  { pct: 100, label: 'Hyped', hint: 'Call or watch!' },
];

export function SocialBatteryCard({ onChange }: { onChange?: (pct: number, label: string) => void }) {
  const [levelPct, setLevelPct] = useState<number>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(BATTERY_STORAGE_KEY) : null;
      const num = Number(saved);
      return BATTERY_LEVELS.some((b) => b.pct === num) ? num : 80;
    } catch {
      return 80;
    }
  });
  const active = BATTERY_LEVELS.find((b) => b.pct === levelPct) ?? BATTERY_LEVELS[2];

  const handleSelect = (pct: number, label: string) => {
    triggerHaptic(8);
    setLevelPct(pct);
    try {
      window.localStorage.setItem(BATTERY_STORAGE_KEY, String(pct));
    } catch {
      // Ignore storage limits
    }
    onChange?.(pct, label);
  };

  return (
    <div className="rounded-[22px] border border-[#161e2f]/[0.08] bg-white/70 p-3.5 dark:border-white/[0.08] dark:bg-[#1B1E23]/90">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
          <BatteryCharging className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
          Social Battery
        </span>
        <span className="font-mono text-[11px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
          {active.pct}% · {active.hint}
        </span>
      </div>
      <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-[#161E2F]/10 dark:bg-[#2B343B]">
        <div
          style={{ width: `${active.pct}%` }}
          className={`h-full rounded-full transition-[width,background-color] duration-300 ${
            active.pct <= 20
              ? 'bg-rose-400'
              : active.pct <= 50
                ? 'bg-amber-400'
                : 'bg-[#10B981]'
          }`}
        />
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {BATTERY_LEVELS.map((b) => {
          const selected = b.pct === levelPct;
          return (
            <button
              key={b.pct}
              type="button"
              onClick={() => handleSelect(b.pct, b.label)}
              className={`h-8 rounded-full text-[11px] font-semibold transition-colors ${
                selected
                  ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : 'bg-[#161E2F]/[0.05] text-[#384358] dark:bg-[#2B343B] dark:text-[#B6B0A4]'
              }`}
            >
              {b.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SpecialFeatureModal({
  kind,
  chatName,
  onSend,
  onClose,
}: {
  kind: SpecialFeatureKind;
  chatName: string;
  onSend: (encodedText: string, preview: string) => void;
  onClose: () => void;
}) {
  const [capsuleText, setCapsuleText] = useState('');
  const [capsuleDelaySec, setCapsuleDelaySec] = useState(15);
  const [moodEmoji, setMoodEmoji] = useState('🫂');
  const [moodLabel, setMoodLabel] = useState('Thinking of you');
  const [moodNote, setMoodNote] = useState('');
  const [splitTitle, setSplitTitle] = useState('Movie Tickets');
  const [splitTotal, setSplitTotal] = useState('800');
  const [splitPeople, setSplitPeople] = useState(2);
  const [eventTitle, setEventTitle] = useState('Friday Movie Night');
  const [eventHours, setEventHours] = useState(2);
  const [spoilerTeaser, setSpoilerTeaser] = useState('Tap to reveal');
  const [spoilerSecret, setSpoilerSecret] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === 'capsule') {
      const secret = capsuleText.trim();
      if (!secret) return;
      onSend(
        `[CAPSULE] ${Date.now() + capsuleDelaySec * 1000} | ${secret}`,
        'Sent a Time Capsule'
      );
    } else if (kind === 'mood') {
      onSend(
        `[MOOD] ${moodEmoji} | ${moodLabel} | ${moodNote.trim()}`,
        `Mood check-in: ${moodLabel}`
      );
    } else if (kind === 'split') {
      const num = Number(splitTotal);
      if (!splitTitle.trim() || !Number.isFinite(num) || num <= 0) return;
      onSend(
        `[SPLIT] ${splitTitle.trim()} | ${num} | ${splitPeople} | ₹`,
        `Split bill: ${splitTitle.trim()} (₹${num})`
      );
    } else if (kind === 'event') {
      if (!eventTitle.trim()) return;
      const targetMs = Date.now() + Math.max(1, eventHours) * 3600 * 1000;
      onSend(`[EVENT] ${eventTitle.trim()} | ${targetMs}`, `Event: ${eventTitle.trim()}`);
    } else {
      const secret = spoilerSecret.trim();
      if (!secret) return;
      onSend(
        `[SPOILER] ${spoilerTeaser.trim() || 'Hidden'} | ${secret}`,
        'Sent a secret spoiler message'
      );
    }
    onClose();
  };

  const META: Record<SpecialFeatureKind, { title: string; subtitle: string; cta: string }> = {
    capsule: {
      title: 'Send Time Capsule',
      subtitle: `Stays sealed in ${chatName} until the timer unlocks`,
      cta: 'Seal & Send Capsule',
    },
    mood: {
      title: 'Mood Check-In',
      subtitle: `Send a private emotional pulse to ${chatName}`,
      cta: 'Send Check-In',
    },
    split: {
      title: 'Split a Bill',
      subtitle: 'Instant per-person math with Paid toggles in chat',
      cta: 'Send Split Card',
    },
    event: {
      title: 'Event Countdown',
      subtitle: 'Live ticking timer with RSVP button right in chat',
      cta: 'Post Countdown',
    },
    spoiler: {
      title: 'Secret / Spoiler Message',
      subtitle: 'Blurred until tapped — zero accidental spoilers',
      cta: 'Send Blurred Secret',
    },
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={META[kind].title}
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
              {META[kind].title}
            </h3>
            <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">{META[kind].subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {kind === 'capsule' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { sec: 15, label: '15s Demo' },
                { sec: 3600, label: '1 Hour' },
                { sec: 86400, label: 'Tomorrow' },
              ].map((opt) => (
                <button
                  key={opt.sec}
                  type="button"
                  onClick={() => setCapsuleDelaySec(opt.sec)}
                  className={`h-9 rounded-xl text-[12px] font-semibold ${
                    capsuleDelaySec === opt.sec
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
              value={capsuleText}
              onChange={(e) => setCapsuleText(e.target.value)}
              placeholder="Write a secret message for later..."
              className="h-11 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[14px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
          </div>
        )}

        {kind === 'mood' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { emoji: '🫂', label: 'Thinking of you' },
                { emoji: '💬', label: 'Need a chat?' },
                { emoji: '🌟', label: 'Proud of you' },
                { emoji: '☕', label: 'Take a break' },
              ].map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => {
                    setMoodEmoji(m.emoji);
                    setMoodLabel(m.label);
                  }}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[12px] font-semibold ${
                    moodLabel === m.label
                      ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                      : 'bg-[#161E2F]/[0.05] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
            <input
              type="text"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Optional personal note..."
              className="h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
          </div>
        )}

        {kind === 'split' && (
          <div className="space-y-2.5">
            <input
              type="text"
              autoFocus
              value={splitTitle}
              onChange={(e) => setSplitTitle(e.target.value)}
              placeholder="Dinner, Movie, Uber..."
              className="h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={splitTotal}
                onChange={(e) => setSplitTotal(e.target.value)}
                placeholder="Total ₹"
                className="h-10 rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
              />
              <div className="flex items-center justify-between rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 dark:border-white/[0.12] dark:bg-[#1B1E23]">
                <button
                  type="button"
                  onClick={() => setSplitPeople((p) => Math.max(2, p - 1))}
                  className="text-[16px] font-bold"
                >
                  -
                </button>
                <span className="text-[12.5px] font-semibold">{splitPeople} ppl</span>
                <button
                  type="button"
                  onClick={() => setSplitPeople((p) => Math.min(12, p + 1))}
                  className="text-[16px] font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}

        {kind === 'event' && (
          <div className="space-y-2.5">
            <input
              type="text"
              autoFocus
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="Event name..."
              className="h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { hrs: 2, label: 'In 2 hrs' },
                { hrs: 24, label: 'Tomorrow' },
                { hrs: 72, label: '3 Days' },
              ].map((opt) => (
                <button
                  key={opt.hrs}
                  type="button"
                  onClick={() => setEventHours(opt.hrs)}
                  className={`h-9 rounded-xl text-[12px] font-semibold ${
                    eventHours === opt.hrs
                      ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                      : 'bg-[#161E2F]/[0.05] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {kind === 'spoiler' && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={spoilerTeaser}
              onChange={(e) => setSpoilerTeaser(e.target.value)}
              placeholder="Teaser label (e.g. Plot twist)"
              className="h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
            <input
              type="text"
              autoFocus
              value={spoilerSecret}
              onChange={(e) => setSpoilerSecret(e.target.value)}
              placeholder="Secret text (will be blurred)..."
              className="h-11 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[14px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
          </div>
        )}

        <button
          type="submit"
          className="mt-4 flex h-11 w-full items-center justify-center rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
        >
          {META[kind].cta}
        </button>
      </form>
    </div>
  );
}
