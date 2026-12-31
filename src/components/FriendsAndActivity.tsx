'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Gamepad2,
  Hand,
  Headphones,
  Loader2,
  MessageCircle,
  Sparkles,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import {
  listDirectoryUsers,
  subscribeToFeedPosts,
  type RemotePostDocument,
  type UserProfileDocument,
} from '@/src/lib/firebase-data';
import { formatExactTime } from '@/src/lib/date';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

/* -------------------------------------------------------------------------- */
/* Discord-Style Rich Presence Activity Types & Presets                       */
/* -------------------------------------------------------------------------- */

export type DiscordActivityKind = 'playing' | 'watching' | 'listening' | 'studying' | 'custom';

export interface DiscordActivityState {
  kind: DiscordActivityKind;
  title: string;
  detail?: string;
  startedAtMs: number;
}

const DISCORD_ACTIVITY_KEY = 'meridian_discord_activity_v1';

const ACTIVITY_META: Record<
  DiscordActivityKind,
  { verb: string; label: string; icon: typeof Gamepad2; badgeClass: string; defaultTitle: string }
> = {
  playing: {
    verb: 'PLAYING A GAME',
    label: 'Playing',
    icon: Gamepad2,
    badgeClass: 'bg-[#059669]/15 text-[#059669] dark:bg-[#10B981]/20 dark:text-[#10B981]',
    defaultTitle: 'Chess',
  },
  watching: {
    verb: 'WATCHING',
    label: 'Watching',
    icon: Tv,
    badgeClass: 'bg-[#541a2e]/15 text-[#541a2e] dark:bg-[#B6B0A4]/20 dark:text-[#B6B0A4]',
    defaultTitle: 'YouTube Watch-Together',
  },
  listening: {
    verb: 'LISTENING TO',
    label: 'Listening',
    icon: Headphones,
    badgeClass: 'bg-[#1DB954]/15 text-[#1DB954]',
    defaultTitle: 'Lo-Fi Chill Beats',
  },
  studying: {
    verb: 'FOCUSING',
    label: 'Studying',
    icon: BookOpen,
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    defaultTitle: 'Late night study',
  },
  custom: {
    verb: 'ACTIVE NOW',
    label: 'Custom',
    icon: Sparkles,
    badgeClass: 'bg-[#161E2F]/[0.08] text-[#161E2F] dark:bg-[#525E66]/45 dark:text-[#F2F0EC]',
    defaultTitle: 'Hanging out on Meridian',
  },
};

export function readStoredDiscordActivity(): DiscordActivityState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(DISCORD_ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DiscordActivityState>;
    if (!parsed.kind || !parsed.title || typeof parsed.startedAtMs !== 'number') return null;
    return {
      kind: parsed.kind,
      title: parsed.title,
      detail: typeof parsed.detail === 'string' ? parsed.detail : undefined,
      startedAtMs: parsed.startedAtMs,
    };
  } catch {
    return null;
  }
}

export function persistDiscordActivity(activity: DiscordActivityState | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!activity) {
      window.localStorage.removeItem(DISCORD_ACTIVITY_KEY);
      return;
    }
    window.localStorage.setItem(DISCORD_ACTIVITY_KEY, JSON.stringify(activity));
  } catch {
    // Ignore storage limits
  }
}

function formatElapsed(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* Discord-Style Live Activity Card (With Live Ticking Elapsed Timer)         */
/* -------------------------------------------------------------------------- */

export function DiscordActivityCard({
  activity,
  onEdit,
  onClear,
}: {
  activity: DiscordActivityState | null;
  onEdit: () => void;
  onClear: () => void;
}) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!activity) {
      setElapsedMs(0);
      return;
    }
    setElapsedMs(Math.max(0, Date.now() - activity.startedAtMs));
    const id = window.setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - activity.startedAtMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activity]);

  if (!activity) {
    return (
      <button
        type="button"
        onClick={() => {
          triggerHaptic(8);
          onEdit();
        }}
        className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-dashed border-[#161E2F]/18 bg-white/60 px-3.5 py-3 text-left transition-colors hover:bg-white/80 dark:border-[#B6B0A4]/30 dark:bg-[#1B1E23]/80"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#161E2F]/[0.06] text-[#161E2F] dark:bg-[#2B343B] dark:text-[#B6B0A4]">
            <Gamepad2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
              Set Your Live Activity
            </p>
            <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
              Discord-style status: Playing, Watching, Listening...
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#161E2F] px-2.5 py-1 text-[10.5px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]">
          Set
        </span>
      </button>
    );
  }

  const meta = ACTIVITY_META[activity.kind];
  const Icon = meta.icon;

  return (
    <div className="rounded-[22px] border border-[#161E2F]/[0.10] bg-white/80 p-3.5 dark:border-[#B6B0A4]/30 dark:bg-[#1B1E23]/95">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider ${meta.badgeClass}`}>
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
          {meta.verb}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEdit}
            className="text-[11px] font-semibold text-[#541a2e] hover:underline dark:text-[#B6B0A4]"
          >
            Change
          </button>
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear activity"
            className="text-[#384358] hover:text-[#b51a2b] dark:text-[#B6B0A4] dark:hover:text-[#F43F5E]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#161E2F]/[0.06] text-[#161E2F] dark:bg-[#2B343B] dark:text-[#F2F0EC]">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-[#161E2F] dark:text-[#F2F0EC]">
            {activity.title}
          </p>
          {activity.detail && (
            <p className="truncate text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
              {activity.detail}
            </p>
          )}
          <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10.5px] tabular-nums text-[#059669] dark:text-[#10B981]">
            <Clock className="h-3 w-3" />
            <span>{formatElapsed(elapsedMs)} elapsed</span>
          </p>
        </div>
        <span aria-hidden="true" className="flex h-4 items-end gap-[2px]">
          <span className="mrdn-eq-bar h-2 w-[2.5px] rounded-full bg-[#10B981]" />
          <span style={{ animationDelay: '140ms' }} className="mrdn-eq-bar h-3.5 w-[2.5px] rounded-full bg-[#10B981]" />
          <span style={{ animationDelay: '280ms' }} className="mrdn-eq-bar h-2.5 w-[2.5px] rounded-full bg-[#10B981]" />
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Discord-Style Activity Picker Modal                                        */
/* -------------------------------------------------------------------------- */

export function DiscordActivityModal({
  current,
  onSave,
  onClose,
}: {
  current: DiscordActivityState | null;
  onSave: (activity: DiscordActivityState) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<DiscordActivityKind>(current?.kind ?? 'playing');
  const [title, setTitle] = useState(current?.title ?? 'Chess');
  const [detail, setDetail] = useState(current?.detail ?? '');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || ACTIVITY_META[kind].defaultTitle;
    onSave({
      kind,
      title: cleanTitle,
      detail: detail.trim() || undefined,
      startedAtMs: Date.now(),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Set Discord-style activity"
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
              Set Live Activity
            </h3>
            <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
              Discord-style rich presence with live elapsed timer
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity picker"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-1.5">
          {(['playing', 'watching', 'listening', 'studying', 'custom'] as const).map((k) => {
            const meta = ACTIVITY_META[k];
            const Icon = meta.icon;
            const selected = kind === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKind(k);
                  if (!current || current.kind !== k) setTitle(meta.defaultTitle);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11.5px] font-semibold ${
                  selected
                    ? 'border-[#B6B0A4] bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                    : 'border-[#161E2F]/10 bg-[#161E2F]/[0.04] text-[#384358] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        <input
          type="text"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What are you playing / watching?"
          className="mb-2 h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
        />
        <input
          type="text"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="Detail (e.g. Ranked match, Episode 4)"
          className="h-9 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 text-[12.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
        />

        <button
          type="submit"
          className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
        >
          <Check className="h-4 w-4" />
          <span>Go Live with Activity</span>
        </button>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reusable Friend Profile / Bio Drawer (Stories + Public Posts + Actions)    */
/* -------------------------------------------------------------------------- */

export function FriendProfileDrawer({
  friend,
  currentUserId,
  onMessageFriend,
  onChallengeGame,
  onInviteWatch,
  onNotify,
  onClose,
}: {
  friend: UserProfileDocument;
  currentUserId: string;
  onMessageFriend: (person: { name: string }) => void;
  onChallengeGame?: () => void;
  onInviteWatch?: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}) {
  const [friendTab, setFriendTab] = useState<'posts' | 'stories'>('posts');
  const [remotePosts, setRemotePosts] = useState<RemotePostDocument[]>([]);
  const [waved, setWaved] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!currentUserId) return;
    return subscribeToFeedPosts(
      currentUserId,
      (list) => setRemotePosts(list),
      () => {}
    );
  }, [currentUserId]);

  const friendPosts = remotePosts.filter(
    (p) =>
      p.authorId === friend.uid ||
      (friend.handle && p.authorHandle === friend.handle)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${friend.displayName} profile`}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1B1E23]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] overflow-hidden rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <MonogramBadge
              name={friend.displayName}
              initials={getMonogramInitials(friend.displayName)}
              tone="amber"
              sizeClassName="h-12 w-12"
              textClassName="text-[15px]"
            />
            <div className="min-w-0">
              <h3 style={{ fontFamily: 'var(--font-display)' }} className="truncate text-[16px] font-bold">
                {friend.displayName}
              </h3>
              <p className="truncate text-[12px] text-[#384358] dark:text-[#B6B0A4]">
                {friend.handle ? `@${friend.handle}` : 'Meridian Friend'}
              </p>
              {friend.status && (
                <p className="mt-0.5 line-clamp-2 text-[11.5px] text-[#161E2F]/85 dark:text-[#F2F0EC]/85">
                  {friend.status}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close friend profile"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Hangout Actions */}
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onMessageFriend({
                name: friend.handle ? `@${friend.handle}` : friend.displayName,
              });
              onClose();
            }}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#161E2F] text-[11.5px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>DM</span>
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setWaved(true);
              onNotify(`Waved at ${friend.displayName}!`);
            }}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#161E2F]/12 bg-[#161E2F]/[0.04] text-[11.5px] font-semibold dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
          >
            <Hand className="h-3.5 w-3.5 text-[#10B981]" />
            <span>{waved ? 'Waved!' : 'Wave'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onInviteWatch?.();
            }}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#161E2F]/12 bg-[#161E2F]/[0.04] text-[11.5px] font-semibold dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
          >
            <Tv className="h-3.5 w-3.5 text-[#B6B0A4]" />
            <span>Watch</span>
          </button>
        </div>

        {/* Tabs: Public Posts | Stories (24h) */}
        <div className="mb-3 grid grid-cols-2 rounded-full border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.05] p-1 dark:border-white/[0.08] dark:bg-[#1B1E23]">
          <button
            type="button"
            onClick={() => setFriendTab('posts')}
            className={`h-8 rounded-full text-[12px] font-semibold ${
              friendTab === 'posts'
                ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                : 'text-[#384358] dark:text-[#B6B0A4]'
            }`}
          >
            Public Posts ({friendPosts.length})
          </button>
          <button
            type="button"
            onClick={() => setFriendTab('stories')}
            className={`h-8 rounded-full text-[12px] font-semibold ${
              friendTab === 'stories'
                ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                : 'text-[#384358] dark:text-[#B6B0A4]'
            }`}
          >
            Stories (24h)
          </button>
        </div>

        {friendTab === 'posts' ? (
          friendPosts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#161E2F]/15 bg-[#161E2F]/[0.03] px-4 py-5 text-center dark:border-white/[0.12] dark:bg-[#1B1E23]/75">
              <p className="text-[12.5px] font-semibold">No public posts yet</p>
              <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                When {friend.displayName} shares a Public post (with live Firestore rules enabled), it shows up right here.
              </p>
              {onChallengeGame && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onChallengeGame();
                  }}
                  className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-full bg-[#161E2F] px-3.5 text-[11.5px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Challenge to Game</span>
                </button>
              )}
            </div>
          ) : (
            <div className="meridian-scroll-subtle max-h-[240px] space-y-2 overflow-y-auto">
              {friendPosts.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.03] p-3 dark:border-white/[0.08] dark:bg-[#1B1E23]"
                >
                  <p className="text-[12.5px] font-medium">{p.caption}</p>
                  <p className="mt-1 text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
                    {p.hobbyTag}
                    {p.timestamp ? ` · ${formatExactTime(p.timestamp)}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#161E2F]/15 bg-[#161E2F]/[0.03] px-4 py-5 text-center dark:border-white/[0.12] dark:bg-[#1B1E23]/75">
            <p className="text-[12.5px] font-semibold">No active 24h story</p>
            <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
              Send a wave or DM {friend.displayName} to share a merisnap!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Friends' Stories & Posts Strip (Reuses FriendProfileDrawer)                */
/* -------------------------------------------------------------------------- */

export function FriendsStoriesAndPostsStrip({
  currentUserId,
  onMessageFriend,
  onChallengeGame,
  onInviteWatch,
  onNotify,
}: {
  currentUserId: string;
  onMessageFriend: (person: { name: string }) => void;
  onChallengeGame: () => void;
  onInviteWatch: () => void;
  onNotify: (msg: string) => void;
}) {
  const [friends, setFriends] = useState<UserProfileDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFriend, setSelectedFriend] = useState<UserProfileDocument | null>(null);

  useEffect(() => {
    let active = true;
    void listDirectoryUsers(currentUserId, '', 16)
      .then((list) => {
        if (active) setFriends(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  return (
    <>
      <div className="rounded-[22px] border border-[#161e2f]/[0.08] bg-white/70 p-3.5 dark:border-white/[0.08] dark:bg-[#1B1E23]/90">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
            <Users className="h-3.5 w-3.5 text-[#541a2e] dark:text-[#B6B0A4]" />
            Friends&apos; Stories &amp; Posts
          </span>
          <span className="font-mono text-[10px] text-[#384358] dark:text-[#B6B0A4]">
            {friends.length} people
          </span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-3 text-[12px] text-[#384358] dark:text-[#B6B0A4]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading friends...</span>
          </div>
        ) : friends.length === 0 ? (
          <p className="py-2 text-[12px] text-[#384358] dark:text-[#B6B0A4]">
            No other Meridian friends yet — share your invite code!
          </p>
        ) : (
          <div className="no-scrollbar flex items-start gap-3 overflow-x-auto pb-1">
            {friends.map((friend) => (
              <button
                key={friend.uid}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setSelectedFriend(friend);
                }}
                className="flex w-14 shrink-0 flex-col items-center gap-1 text-center transition-transform active:scale-[0.94]"
              >
                <span className="relative rounded-full bg-gradient-to-tr from-[#B6B0A4] via-[#10B981] to-[#525E66] p-[2px]">
                  <span className="block rounded-full bg-[#1B1E23] p-[1.5px]">
                    <MonogramBadge
                      name={friend.displayName}
                      initials={getMonogramInitials(friend.displayName)}
                      tone="slate"
                      sizeClassName="h-11 w-11"
                      textClassName="text-[12px]"
                    />
                  </span>
                </span>
                <span className="w-14 truncate text-[10.5px] font-medium text-[#161E2F] dark:text-[#F2F0EC]">
                  {friend.displayName}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedFriend && (
        <FriendProfileDrawer
          friend={selectedFriend}
          currentUserId={currentUserId}
          onMessageFriend={onMessageFriend}
          onChallengeGame={onChallengeGame}
          onInviteWatch={onInviteWatch}
          onNotify={onNotify}
          onClose={() => setSelectedFriend(null)}
        />
      )}
    </>
  );
}
