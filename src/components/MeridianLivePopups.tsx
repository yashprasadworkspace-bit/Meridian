'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  MessageCircle,
  Phone,
  PhoneOff,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import { MERIDIAN_FOLLOWING_KEY } from '@/src/components/FriendsAndActivity';
import { listDirectoryUsers, type UserProfileDocument } from '@/src/lib/firebase-data';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

/* -------------------------------------------------------------------------- */
/* Web Audio Sound Synthesizer (Offline-Ready, Zero External Audio Files)     */
/* -------------------------------------------------------------------------- */

let sharedAudioCtx: AudioContext | null = null;
let ringIntervalId: number | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playMessageChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(784, now); // G5
    osc1.frequency.exponentialRampToValueAtTime(1046.5, now + 0.11); // C6
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.25);
  } catch {
    // Ignore audio restrictions
  }
}

function playSingleRingBurst(kind: 'voice' | 'video'): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const freqs = kind === 'video' ? [587.33, 880, 1174.66] : [440, 554.37, 659.25];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'video' ? 'triangle' : 'sine';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  } catch {
    // Ignore audio restrictions
  }
}

export function startCallRingtone(kind: 'voice' | 'video'): void {
  stopCallRingtone();
  playSingleRingBurst(kind);
  ringIntervalId = window.setInterval(() => {
    playSingleRingBurst(kind);
  }, 1900);
}

export function stopCallRingtone(): void {
  if (ringIntervalId !== null) {
    window.clearInterval(ringIntervalId);
    ringIntervalId = null;
  }
}

/* -------------------------------------------------------------------------- */
/* Types & Local Storage Helpers for Follow Requests                          */
/* -------------------------------------------------------------------------- */

export interface LivePopupPayload {
  id: string;
  kind: 'message' | 'voice' | 'video';
  senderName: string;
  senderHandle?: string;
  text: string;
  conversationId?: string;
}

export interface FollowRequestItem {
  id: string;
  uid: string;
  displayName: string;
  handle: string;
  status: 'pending' | 'accepted' | 'declined';
  timeLabel: string;
}

const FOLLOW_REQUESTS_KEY = 'meridian_follow_requests_v1';

function readStoredFollowRequests(): FollowRequestItem[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(FOLLOW_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FollowRequestItem[]) : [];
  } catch {
    return [];
  }
}

function persistFollowRequests(items: FollowRequestItem[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FOLLOW_REQUESTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage limits
  }
}

function addFollowingUid(uid: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(MERIDIAN_FOLLOWING_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list: string[] = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
    if (!list.includes(uid)) {
      window.localStorage.setItem(MERIDIAN_FOLLOWING_KEY, JSON.stringify([...list, uid]));
    }
  } catch {
    // Ignore storage limits
  }
}

/* -------------------------------------------------------------------------- */
/* Floating Live Pop-Up Banner (Message, Voice Call, Video Call + Sound)      */
/* -------------------------------------------------------------------------- */

export function LiveIncomingPopup({
  popup,
  onReplyMessage,
  onAcceptCall,
  onDismiss,
}: {
  popup: LivePopupPayload | null;
  onReplyMessage: (popup: LivePopupPayload) => void;
  onAcceptCall: (kind: 'voice' | 'video', callerName: string) => void;
  onDismiss: () => void;
}) {
  const [muted, setMuted] = useState(false);
  const autoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (!popup) {
      stopCallRingtone();
      setMuted(false);
      return;
    }

    triggerHaptic(popup.kind === 'message' ? 10 : 18);

    if (popup.kind === 'message') {
      playMessageChime();
      autoTimerRef.current = window.setTimeout(() => {
        onDismiss();
      }, 5500);
    } else if (!muted) {
      startCallRingtone(popup.kind);
    } else {
      stopCallRingtone();
    }

    return () => {
      if (autoTimerRef.current !== null) window.clearTimeout(autoTimerRef.current);
      stopCallRingtone();
    };
  }, [popup, muted, onDismiss]);

  if (!popup) return null;

  const isCall = popup.kind === 'voice' || popup.kind === 'video';
  const isVideo = popup.kind === 'video';

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="pointer-events-none fixed inset-x-0 top-[calc(0.65rem+env(safe-area-inset-top))] z-[80] flex justify-center px-3"
    >
      <div className="pointer-events-auto mrdn-modal-in w-full max-w-[388px] rounded-[24px] border border-[#B6B0A4]/30 bg-[#1B1E23] p-3 text-[#F2F0EC] shadow-[0_20px_54px_rgba(0,0,0,0.68)]">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <span
              className={`inline-flex rounded-full p-[2px] ${
                isCall
                  ? 'animate-pulse bg-[#10B981]/50 ring-2 ring-[#10B981]'
                  : 'ring-1 ring-[#B6B0A4]/45'
              }`}
            >
              <MonogramBadge
                name={popup.senderName}
                initials={getMonogramInitials(popup.senderName)}
                tone={isVideo ? 'sapphire' : isCall ? 'emerald' : 'amber'}
                sizeClassName="h-11 w-11"
                textClassName="text-[13px]"
              />
            </span>
            {isCall && (
              <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#1B1E23] bg-[#10B981] text-[#1B1E23]">
                {isVideo ? <Video className="h-2.5 w-2.5" /> : <Phone className="h-2.5 w-2.5" />}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                  isCall
                    ? 'bg-[#10B981]/18 text-[#10B981]'
                    : 'bg-[#B6B0A4]/18 text-[#B6B0A4]'
                }`}
              >
                {isVideo ? 'Video Call' : isCall ? 'Voice Call' : 'New Message'}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[14px] font-bold leading-tight text-[#F2F0EC]">
              {popup.senderName}
            </p>
            <p className="truncate text-[11.5px] text-[#B6B0A4]">{popup.text}</p>
          </div>

          {!isCall && (
            <button
              type="button"
              onClick={() => onDismiss()}
              aria-label="Dismiss popup"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2B343B] text-[#B6B0A4] transition-transform active:scale-[0.94]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {isCall ? (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? 'Unmute ringtone' : 'Mute ringtone'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.10] bg-[#2B343B] text-[#F2F0EC] transition-transform active:scale-[0.94]"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#B6B0A4]" /> : <Volume2 className="h-4 w-4 text-[#10B981]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopCallRingtone();
                onDismiss();
              }}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F43F5E]/20 text-[12px] font-semibold text-[#F43F5E] transition-transform active:scale-[0.96]"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopCallRingtone();
                onAcceptCall(isVideo ? 'video' : 'voice', popup.senderName);
              }}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#10B981] text-[12px] font-semibold text-[#1B1E23] transition-transform active:scale-[0.96]"
            >
              {isVideo ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
              <span>Accept</span>
            </button>
          </div>
        ) : (
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onReplyMessage(popup)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#B6B0A4] px-3.5 text-[11.5px] font-semibold text-[#1B1E23] transition-transform active:scale-[0.96]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Reply</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Notifications Slide Drawer (Follow Requests Accept/Decline + Pop-Up Tests) */
/* -------------------------------------------------------------------------- */

export function NotificationsSlideDrawer({
  currentUserId,
  requests,
  onAcceptRequest,
  onDeclineRequest,
  onTriggerPopup,
  onClose,
}: {
  currentUserId: string;
  requests: FollowRequestItem[];
  onAcceptRequest: (req: FollowRequestItem) => void;
  onDeclineRequest: (req: FollowRequestItem) => void;
  onTriggerPopup: (kind: 'message' | 'voice' | 'video') => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const pending = requests.filter((r) => r.status === 'pending');
  const resolved = requests.filter((r) => r.status !== 'pending');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex justify-end bg-[#1B1E23]/82 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[360px] flex-col border-l border-white/[0.10] bg-[#2B343B] text-[#F2F0EC] shadow-2xl"
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-4 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2">
            <Bell className="h-4.5 w-4.5 text-[#B6B0A4]" />
            <h2
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-[17px] font-bold leading-none"
            >
              Notifications
            </h2>
            {pending.length > 0 && (
              <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#10B981]">
                {pending.length} new
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1B1E23] text-[#B6B0A4] transition-transform active:scale-[0.94]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="meridian-scroll-subtle flex-1 space-y-4 overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4">
          {/* Friend Follow Requests */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#B6B0A4]">
                <UserPlus className="h-3.5 w-3.5 text-[#10B981]" />
                Follow Requests ({pending.length})
              </p>
            </div>

            {pending.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#1B1E23]/75 px-4 py-5 text-center">
                <p className="text-[12.5px] font-semibold text-[#F2F0EC]">All caught up</p>
                <p className="mt-0.5 text-[11px] text-[#B6B0A4]">
                  When a friend follows you, tap Accept right here.
                </p>
              </div>
            ) : (
              pending.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-white/[0.10] bg-[#1B1E23] p-3"
                >
                  <div className="flex items-center gap-3">
                    <MonogramBadge
                      name={req.displayName}
                      initials={getMonogramInitials(req.displayName)}
                      tone="slate"
                      sizeClassName="h-10 w-10"
                      textClassName="text-[12px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-bold text-[#F2F0EC]">
                        {req.displayName}
                      </p>
                      <p className="truncate text-[11px] text-[#B6B0A4]">
                        {req.handle ? `@${req.handle}` : 'Member'} · wants to follow you
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#B6B0A4]/80">
                      {req.timeLabel}
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(req)}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-full bg-[#B6B0A4] text-[11.5px] font-semibold text-[#1B1E23] transition-transform active:scale-[0.96]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(req)}
                      className="inline-flex h-8 items-center justify-center rounded-full border border-white/[0.12] bg-[#2B343B] text-[11.5px] font-semibold text-[#F2F0EC] transition-transform active:scale-[0.96]"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          {/* Live Pop-Up & Sound Preview Controls */}
          <section className="rounded-2xl border border-white/[0.10] bg-[#1B1E23] p-3">
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#B6B0A4]">
              Live Alerts &amp; Ringtone Preview
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerPopup('message');
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-white/[0.08] bg-[#2B343B] py-2.5 text-[10.5px] font-semibold text-[#F2F0EC] transition-transform active:scale-[0.95]"
              >
                <MessageCircle className="h-4 w-4 text-[#B6B0A4]" />
                <span>Message</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerPopup('voice');
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-white/[0.08] bg-[#2B343B] py-2.5 text-[10.5px] font-semibold text-[#F2F0EC] transition-transform active:scale-[0.95]"
              >
                <Phone className="h-4 w-4 text-[#10B981]" />
                <span>Voice Call</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerPopup('video');
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-white/[0.08] bg-[#2B343B] py-2.5 text-[10.5px] font-semibold text-[#F2F0EC] transition-transform active:scale-[0.95]"
              >
                <Video className="h-4 w-4 text-[#38BDF8]" />
                <span>Video Call</span>
              </button>
            </div>
          </section>

          {/* Recent History */}
          {resolved.length > 0 && (
            <section className="space-y-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#B6B0A4]">
                Recent
              </p>
              {resolved.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#1B1E23]/65 px-3 py-2 text-[11.5px]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <UserCheck
                      className={`h-3.5 w-3.5 shrink-0 ${
                        req.status === 'accepted' ? 'text-[#10B981]' : 'text-[#B6B0A4]'
                      }`}
                    />
                    <span className="truncate">
                      {req.status === 'accepted'
                        ? `Accepted ${req.displayName}'s follow request`
                        : `Declined ${req.displayName}`}
                    </span>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Seed Helper Using Real Directory Users When Available                      */
/* -------------------------------------------------------------------------- */

export async function loadOrSeedFollowRequests(
  currentUserId: string
): Promise<FollowRequestItem[]> {
  const stored = readStoredFollowRequests();
  if (stored.length > 0) return stored;
  try {
    const dir = await listDirectoryUsers(currentUserId, '', 3);
    if (dir.length > 0) {
      const seeded: FollowRequestItem[] = [
        {
          id: `req-${dir[0].uid}`,
          uid: dir[0].uid,
          displayName: dir[0].displayName,
          handle: dir[0].handle,
          status: 'pending',
          timeLabel: 'now',
        },
      ];
      persistFollowRequests(seeded);
      return seeded;
    }
  } catch {
    // Fallback silent
  }
  return [];
}

export function saveFollowRequests(items: FollowRequestItem[]): void {
  persistFollowRequests(items);
}

export function acceptFollowRequestUid(uid: string): void {
  addFollowingUid(uid);
}

export type { UserProfileDocument };
