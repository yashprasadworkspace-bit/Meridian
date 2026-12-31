'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  MessageCircle,
  Phone,
  PhoneOff,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import { MERIDIAN_FOLLOWING_KEY } from '@/src/components/FriendsAndActivity';
import { listDirectoryUsers, type UserProfileDocument } from '@/src/lib/firebase-data';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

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
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    // Ignore browser audio policy errors.
  }
}

function playRingBurst(kind: 'voice' | 'video'): void {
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
      gain.gain.exponentialRampToValueAtTime(0.065, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  } catch {
    // Ignore browser audio policy errors.
  }
}

export function startCallRingtone(kind: 'voice' | 'video'): void {
  stopCallRingtone();
  playRingBurst(kind);
  ringIntervalId = window.setInterval(() => playRingBurst(kind), 1900);
}

export function stopCallRingtone(): void {
  if (ringIntervalId !== null) {
    window.clearInterval(ringIntervalId);
    ringIntervalId = null;
  }
}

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
    // Storage unavailable.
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
    // Storage unavailable.
  }
}

/** Heads-up notification banner for messages, voice calls, and video calls. */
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
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!popup) {
      stopCallRingtone();
      setMuted(false);
      return;
    }

    triggerHaptic(popup.kind === 'message' ? 8 : 16);

    if (popup.kind === 'message') {
      playMessageChime();
      timerRef.current = window.setTimeout(onDismiss, 5500);
    } else if (!muted) {
      startCallRingtone(popup.kind);
    } else {
      stopCallRingtone();
    }

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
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
      <div className="pointer-events-auto w-full max-w-[386px] rounded-[24px] border border-white/[0.12] bg-[#1B1E23] p-3.5 text-[#F2F0EC] shadow-[0_18px_48px_rgba(0,0,0,0.62)]">
        <div className="flex items-center gap-3">
          <MonogramBadge
            name={popup.senderName}
            initials={getMonogramInitials(popup.senderName)}
            tone={isCall ? 'emerald' : 'slate'}
            sizeClassName="h-11 w-11"
            textClassName="text-[13px]"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-[14.5px] font-semibold leading-tight text-[#F2F0EC]">
              {popup.senderName}
            </p>
            <p className="mt-0.5 truncate text-[12px] text-[#B6B0A4]">
              {isVideo ? 'Incoming video call' : isCall ? 'Incoming voice call' : popup.text}
            </p>
          </div>

          {!isCall && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#B6B0A4] transition-colors hover:bg-white/[0.08] hover:text-[#F2F0EC]"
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
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2B343B] text-[#F2F0EC] transition-opacity active:opacity-80"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#B6B0A4]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#F2F0EC]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopCallRingtone();
                onDismiss();
              }}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#4A252B] text-[13px] font-medium text-[#FDA4AF] transition-opacity active:opacity-85"
            >
              <PhoneOff className="h-4 w-4" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopCallRingtone();
                onAcceptCall(isVideo ? 'video' : 'voice', popup.senderName);
              }}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#10B981] text-[13px] font-medium text-[#0B1F17] transition-opacity active:opacity-85"
            >
              {isVideo ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              <span>Accept</span>
            </button>
          </div>
        ) : (
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => onReplyMessage(popup)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#B6B0A4] px-4 text-[12px] font-medium text-[#1B1E23] transition-opacity active:opacity-85"
            >
              Reply
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Right-side notifications panel with follow request controls. */
export function NotificationsSlideDrawer({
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
      className="fixed inset-0 z-[70] flex justify-end bg-black/60 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[356px] flex-col border-l border-white/[0.08] bg-[#2B343B] text-[#F2F0EC] shadow-2xl"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-5 pt-[env(safe-area-inset-top)]">
          <div className="flex items-baseline gap-2">
            <h2
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-[18px] font-semibold tracking-[-0.02em]"
            >
              Notifications
            </h2>
            {pending.length > 0 && (
              <span className="text-[12px] font-medium text-[#B6B0A4]">{pending.length}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#B6B0A4] transition-colors hover:bg-white/[0.08] hover:text-[#F2F0EC]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="meridian-scroll-subtle flex-1 overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4">
          {/* Follow Requests */}
          <section>
            <h3 className="mb-2 text-[12px] font-medium text-[#B6B0A4]">
              Follow requests
            </h3>

            {pending.length === 0 ? (
              <p className="py-5 text-center text-[12.5px] text-[#B6B0A4]">
                No pending requests.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.07]">
                {pending.map((req) => (
                  <div key={req.id} className="py-3">
                    <div className="flex items-center gap-3">
                      <MonogramBadge
                        name={req.displayName}
                        initials={getMonogramInitials(req.displayName)}
                        tone="slate"
                        sizeClassName="h-10 w-10"
                        textClassName="text-[12px]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium text-[#F2F0EC]">
                          {req.displayName}
                        </p>
                        <p className="truncate text-[12px] text-[#B6B0A4]">
                          {req.handle ? `@${req.handle}` : 'Member'} · {req.timeLabel}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2 pl-[52px]">
                      <button
                        type="button"
                        onClick={() => onAcceptRequest(req)}
                        className="inline-flex h-8 flex-1 items-center justify-center rounded-full bg-[#B6B0A4] text-[12px] font-medium text-[#1B1E23] transition-opacity active:opacity-85"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineRequest(req)}
                        className="inline-flex h-8 flex-1 items-center justify-center rounded-full bg-[#1B1E23] text-[12px] font-medium text-[#F2F0EC] transition-opacity active:opacity-85"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Subtle history */}
          {resolved.length > 0 && (
            <section className="mt-5 border-t border-white/[0.07] pt-4">
              <h3 className="mb-2 text-[12px] font-medium text-[#B6B0A4]">Recent</h3>
              <div className="divide-y divide-white/[0.06]">
                {resolved.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center gap-2.5 py-2.5 text-[12.5px] text-[#F2F0EC]"
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        req.status === 'accepted' ? 'text-[#10B981]' : 'text-[#B6B0A4]'
                      }`}
                    />
                    <span className="truncate">
                      {req.status === 'accepted'
                        ? `Accepted ${req.displayName}`
                        : `Declined ${req.displayName}`}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Quiet alert test controls */}
          <section className="mt-6 border-t border-white/[0.07] pt-4">
            <h3 className="mb-2.5 text-[12px] font-medium text-[#B6B0A4]">
              Preview alerts
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerPopup('message');
                }}
                className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1B1E23] text-[12px] font-medium text-[#F2F0EC] transition-opacity active:opacity-80"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#B6B0A4]" />
                <span>Message</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerPopup('voice');
                }}
                className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1B1E23] text-[12px] font-medium text-[#F2F0EC] transition-opacity active:opacity-80"
              >
                <Phone className="h-3.5 w-3.5 text-[#B6B0A4]" />
                <span>Voice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerPopup('video');
                }}
                className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1B1E23] text-[12px] font-medium text-[#F2F0EC] transition-opacity active:opacity-80"
              >
                <Video className="h-3.5 w-3.5 text-[#B6B0A4]" />
                <span>Video</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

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
          timeLabel: 'just now',
        },
      ];
      persistFollowRequests(seeded);
      return seeded;
    }
  } catch {
    // Ignore directory fetch failure.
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
