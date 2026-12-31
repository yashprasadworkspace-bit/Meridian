'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Hand,
  Headphones,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  Music,
  Palette,
  Sparkles,
  Tv,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getMoodAuraMeta } from '@/src/components/ProfileAuraStudio';
import {
  MonogramBadge,
  getMonogramInitials,
  type MonogramTone,
} from '@/src/components/MonogramBadge';
import {
  listDirectoryUsers,
  subscribeToFeedPosts,
  type RemotePostDocument,
  type UserProfileDocument,
} from '@/src/lib/firebase-data';
import { formatExactTime } from '@/src/lib/date';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

/* -------------------------------------------------------------------------- */
/* Shared Profile Banner, Accent & Follow Helpers                             */
/* -------------------------------------------------------------------------- */

export const MERIDIAN_FOLLOWING_KEY = 'meridian_following_uids_v1';

export interface ProfileBannerPreset {
  id: string;
  label: string;
  gradientClass: string;
}

export const PROFILE_BANNER_PRESETS: ProfileBannerPreset[] = [
  {
    id: 'slate',
    label: 'Slate',
    gradientClass: 'from-[#2B343B] via-[#525E66] to-[#1B1E23]',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    gradientClass: 'from-[#1B1E23] via-[#2B343B] to-[#0F1216]',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    gradientClass: 'from-[#134E4A] via-[#1B3A38] to-[#1B1E23]',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    gradientClass: 'from-[#1E3A5F] via-[#243B53] to-[#1B1E23]',
  },
  {
    id: 'ember',
    label: 'Ember',
    gradientClass: 'from-[#541A2E] via-[#3A232B] to-[#1B1E23]',
  },
  {
    id: 'violet',
    label: 'Violet',
    gradientClass: 'from-[#3B2E5A] via-[#2B2540] to-[#1B1E23]',
  },
];

export const PROFILE_ACCENT_SWATCHES: { id: string; label: string; hex: string }[] = [
  { id: 'titanium', label: 'Titanium', hex: '#B6B0A4' },
  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
  { id: 'sky', label: 'Sky', hex: '#38BDF8' },
  { id: 'coral', label: 'Coral', hex: '#FFA586' },
  { id: 'violet', label: 'Violet', hex: '#A78BFA' },
  { id: 'amber', label: 'Amber', hex: '#FBBF24' },
];

export function getBannerPreset(presetId?: string): ProfileBannerPreset {
  return (
    PROFILE_BANNER_PRESETS.find((p) => p.id === presetId) ?? PROFILE_BANNER_PRESETS[0]
  );
}

const VALID_TONES: MonogramTone[] = [
  'amber',
  'sapphire',
  'emerald',
  'violet',
  'rose',
  'slate',
  'bronze',
  'ember',
  'graphite',
  'copper',
  'sand',
  'iron',
];

export function normalizeProfileTone(tone?: string, fallback: MonogramTone = 'slate'): MonogramTone {
  return VALID_TONES.includes(tone as MonogramTone) ? (tone as MonogramTone) : fallback;
}

function readFollowingIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(MERIDIAN_FOLLOWING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function persistFollowingIds(ids: string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(MERIDIAN_FOLLOWING_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage limits
  }
}

function formatMemberSince(createdAt: unknown): string {
  try {
    let date: Date | null = null;
    if (
      createdAt &&
      typeof createdAt === 'object' &&
      'toDate' in createdAt &&
      typeof (createdAt as { toDate: () => Date }).toDate === 'function'
    ) {
      date = (createdAt as { toDate: () => Date }).toDate();
    } else if (typeof createdAt === 'string' && createdAt) {
      const parsed = new Date(createdAt);
      if (!Number.isNaN(parsed.getTime())) date = parsed;
    }
    if (!date) return 'Meridian Member';
    return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  } catch {
    return 'Meridian Member';
  }
}

function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Live Rich Presence Activity Types & Presets                                */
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
/* Live Activity Card (With Live Ticking Elapsed Timer)                     */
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
              Live status: Playing, Watching, Listening...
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
/* Live Activity Picker Modal                                                 */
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
      aria-label="Set live activity"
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
              Live rich presence with real-time elapsed timer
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
/* Reusable Friend Profile / Bio Drawer (Banner + Bio + Activity + Posts)     */
/* -------------------------------------------------------------------------- */

function FriendActivityPreview({ activity }: { activity: DiscordActivityState }) {
  const [elapsedMs, setElapsedMs] = useState(() =>
    Math.max(0, Date.now() - activity.startedAtMs)
  );

  useEffect(() => {
    setElapsedMs(Math.max(0, Date.now() - activity.startedAtMs));
    const id = window.setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - activity.startedAtMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activity.startedAtMs]);

  const meta = ACTIVITY_META[activity.kind] ?? ACTIVITY_META.custom;
  const Icon = meta.icon;

  return (
    <div className="mb-3 rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.04] p-3 dark:border-white/[0.10] dark:bg-[#1B1E23]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${meta.badgeClass}`}
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
          {meta.verb}
        </span>
        <span aria-hidden="true" className="flex h-3.5 items-end gap-[2px]">
          <span className="mrdn-eq-bar h-2 w-[2px] rounded-full bg-[#10B981]" />
          <span
            style={{ animationDelay: '140ms' }}
            className="mrdn-eq-bar h-3.5 w-[2px] rounded-full bg-[#10B981]"
          />
          <span
            style={{ animationDelay: '280ms' }}
            className="mrdn-eq-bar h-2.5 w-[2px] rounded-full bg-[#10B981]"
          />
        </span>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#161E2F] dark:bg-[#2B343B] dark:text-[#F2F0EC]">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-[#161E2F] dark:text-[#F2F0EC]">
            {activity.title}
          </p>
          <p className="flex items-center gap-1.5 truncate text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
            {activity.detail && <span className="truncate">{activity.detail}</span>}
            {activity.detail && <span>·</span>}
            <span className="shrink-0 font-mono tabular-nums text-[#059669] dark:text-[#10B981]">
              {formatElapsed(elapsedMs)}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export function FriendProfileDrawer({
  friend,
  currentUserId,
  onMessageFriend,
  onChallengeGame,
  onInviteWatch,
  onFollowChange,
  onNotify,
  onClose,
}: {
  friend: UserProfileDocument;
  currentUserId: string;
  onMessageFriend: (person: { name: string }) => void;
  onChallengeGame?: () => void;
  onInviteWatch?: () => void;
  onFollowChange?: (uid: string, following: boolean) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}) {
  const [friendTab, setFriendTab] = useState<'posts' | 'stories' | 'about'>('posts');
  const [remotePosts, setRemotePosts] = useState<RemotePostDocument[]>([]);
  const [waved, setWaved] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [following, setFollowing] = useState<boolean>(() =>
    readFollowingIds().includes(friend.uid)
  );

  useEffect(() => {
    setFollowing(readFollowingIds().includes(friend.uid));
  }, [friend.uid]);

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

  const banner = getBannerPreset(friend.bannerPreset);
  const aura = getMoodAuraMeta(friend.moodAura);
  const accentHex = friend.accentColor || aura.color || '#B6B0A4';
  const avatarTone = normalizeProfileTone(friend.avatarTone, 'amber');
  const hobbies = friend.hobbies ?? [];
  const safeLink = safeExternalUrl(friend.link);
  const memberSince = formatMemberSince(friend.createdAt);

  const handleToggleFollow = () => {
    triggerHaptic(8);
    const current = readFollowingIds();
    const isNowFollowing = !current.includes(friend.uid);
    const next = isNowFollowing
      ? [...current, friend.uid]
      : current.filter((id) => id !== friend.uid);
    persistFollowingIds(next);
    setFollowing(isNowFollowing);
    onFollowChange?.(friend.uid, isNowFollowing);
    onNotify(
      isNowFollowing ? `Following ${friend.displayName}` : `Unfollowed ${friend.displayName}`
    );
  };

  const handleCopyHandle = async () => {
    const text = friend.handle ? `@${friend.handle}` : friend.displayName;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be restricted
    }
    triggerHaptic(6);
    setCopiedHandle(true);
    onNotify(`Copied ${text}`);
    window.setTimeout(() => setCopiedHandle(false), 1600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${friend.displayName} profile`}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1B1E23]/82 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="meridian-scroll-subtle max-h-[88dvh] w-full max-w-[400px] overflow-y-auto rounded-t-[28px] border border-white/70 bg-white pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
      >
        {/* Customizable Profile Banner */}
        <div
          className={`relative h-24 w-full bg-gradient-to-br ${banner.gradientClass} px-4 pt-3`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.08] via-transparent to-[#1B1E23]/55"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close friend profile"
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#1B1E23]/60 text-[#F2F0EC] backdrop-blur-md transition-transform active:scale-[0.94]"
          >
            <X className="h-4 w-4" />
          </button>

          {friend.customNote && (
            <div className="relative z-10 mt-1 inline-flex max-w-[78%] items-center gap-1.5 rounded-2xl border border-white/15 bg-[#1B1E23]/75 px-3 py-1.5 text-[11px] font-medium text-[#F2F0EC] shadow-md backdrop-blur-md">
              <span className="truncate">{friend.customNote}</span>
            </div>
          )}
        </div>

        <div className="relative z-10 px-4">
          {/* Overlapping Avatar + Accent Ring + Presence Dot */}
          <div className="mb-2.5 flex items-end justify-between gap-3">
            <div className="relative -mt-9 inline-flex rounded-full bg-white p-[3px] shadow-lg dark:bg-[#2B343B]">
              <span
                style={{ boxShadow: friend.moodAura ? aura.glowShadow : `0 0 0 2.5px ${accentHex}` }}
                className="rounded-full"
              >
                <MonogramBadge
                  name={friend.displayName}
                  initials={getMonogramInitials(friend.displayName)}
                  tone={avatarTone}
                  sizeClassName="h-16 w-16"
                  textClassName="text-[19px]"
                />
              </span>
              <span
                aria-label={friend.activity ? 'Active now' : 'Offline or idle'}
                className={`absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-[2.5px] border-white dark:border-[#2B343B] ${
                  friend.activity ? 'bg-[#10B981]' : 'bg-[#525E66]'
                }`}
              />
            </div>

            {/* Compact Stats Pills */}
            <div className="mt-2 flex items-center gap-1.5 pb-0.5">
              <div className="rounded-xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.04] px-2.5 py-1 text-center dark:border-white/[0.08] dark:bg-[#1B1E23]">
                <p className="font-mono text-[12px] font-bold leading-none tabular-nums">
                  {friendPosts.length}
                </p>
                <p className="mt-0.5 text-[9px] uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
                  Posts
                </p>
              </div>
              <div className="rounded-xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.04] px-2.5 py-1 text-center dark:border-white/[0.08] dark:bg-[#1B1E23]">
                <p className="font-mono text-[12px] font-bold leading-none tabular-nums">
                  {hobbies.length}
                </p>
                <p className="mt-0.5 text-[9px] uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
                  Hobbies
                </p>
              </div>
            </div>
          </div>

          {/* Identity Block */}
          <div className="mb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3
                style={{ fontFamily: 'var(--font-display)' }}
                className="truncate text-[18px] font-bold leading-tight"
              >
                {friend.displayName}
              </h3>
              <span
                aria-hidden="true"
                style={{ backgroundColor: accentHex }}
                className="h-2 w-2 shrink-0 rounded-full"
              />
              {friend.signatureTitle && (
                <span
                  style={{ color: aura.color }}
                  className="rounded-full border border-white/[0.10] bg-[#1B1E23]/80 px-2 py-0.5 text-[9.5px] font-semibold"
                >
                  {friend.signatureTitle}
                </span>
              )}
            </div>

            {(friend.bestTime || friend.replyStyle || friend.moodAura) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                {friend.moodAura && (
                  <span
                    style={{ color: aura.color }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#161E2F]/[0.06] px-2 py-0.5 font-semibold dark:bg-[#1B1E23]"
                  >
                    <span
                      style={{ backgroundColor: aura.color }}
                      className="h-1.5 w-1.5 rounded-full"
                    />
                    {aura.label} Aura
                  </span>
                )}
                {friend.bestTime && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#161E2F]/[0.06] px-2 py-0.5 font-medium text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]">
                    <Clock className="h-2.5 w-2.5 text-[#10B981]" />
                    {friend.bestTime}
                  </span>
                )}
                {friend.replyStyle && (
                  <span className="rounded-full bg-[#161E2F]/[0.06] px-2 py-0.5 font-medium text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]">
                    {friend.replyStyle}
                  </span>
                )}
              </div>
            )}

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#384358] dark:text-[#B6B0A4]">
              <span>{friend.handle ? `@${friend.handle}` : 'Meridian Member'}</span>
              {friend.pronouns && (
                <>
                  <span>·</span>
                  <span>{friend.pronouns}</span>
                </>
              )}
              {friend.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" />
                    {friend.location}
                  </span>
                </>
              )}
            </div>

            {/* Full Bio */}
            {friend.status ? (
              <p className="mt-2 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#161E2F]/90 dark:text-[#F2F0EC]/92">
                {friend.status}
              </p>
            ) : (
              <p className="mt-2 text-[12px] italic text-[#384358]/75 dark:text-[#B6B0A4]/75">
                No bio added yet.
              </p>
            )}

            {/* Personal Link */}
            {safeLink && (
              <a
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex max-w-full items-center gap-1 text-[11.5px] font-medium text-[#059669] hover:underline dark:text-[#10B981]"
              >
                <Link2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{friend.link}</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
              </a>
            )}
          </div>

            {/* Live Rich Presence Activity */}
          {friend.activity && <FriendActivityPreview activity={friend.activity} />}

          {/* One-Tap Icebreaker Starter */}
          {friend.icebreaker && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                onMessageFriend({
                  name: friend.handle ? `@${friend.handle}` : friend.displayName,
                });
                onNotify(`Icebreaker ready for ${friend.displayName}!`);
                onClose();
              }}
              className="mb-3 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.04] px-3 py-2 text-left transition-transform active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#1B1E23]"
            >
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#384358] dark:text-[#B6B0A4]">
                  Ask me about
                </p>
                <p className="truncate text-[12px] font-medium text-[#161E2F] dark:text-[#F2F0EC]">
                  &ldquo;{friend.icebreaker}&rdquo;
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#161E2F] px-2.5 py-1 text-[10px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]">
                Reply
              </span>
            </button>
          )}

          {/* Quick Action Buttons */}
          <div className="mb-3 grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => {
                onMessageFriend({
                  name: friend.handle ? `@${friend.handle}` : friend.displayName,
                });
                onClose();
              }}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#161E2F] text-[11.5px] font-semibold text-white transition-transform active:scale-[0.96] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>DM</span>
            </button>
            <button
              type="button"
              onClick={handleToggleFollow}
              className={`inline-flex h-9 items-center justify-center gap-1 rounded-xl border text-[11px] font-semibold transition-transform active:scale-[0.96] ${
                following
                  ? 'border-[#10B981]/35 bg-[#10B981]/15 text-[#059669] dark:text-[#10B981]'
                  : 'border-[#161E2F]/12 bg-[#161E2F]/[0.04] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]'
              }`}
            >
              {following ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Follow</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setWaved(true);
                onNotify(`Waved at ${friend.displayName}!`);
              }}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#161E2F]/12 bg-[#161E2F]/[0.04] text-[11px] font-semibold transition-transform active:scale-[0.96] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            >
              <Hand className="h-3.5 w-3.5 text-[#10B981]" />
              <span>{waved ? 'Sent!' : 'Wave'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onInviteWatch?.();
              }}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#161E2F]/12 bg-[#161E2F]/[0.04] text-[11px] font-semibold transition-transform active:scale-[0.96] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            >
              <Tv className="h-3.5 w-3.5 text-[#B6B0A4]" />
              <span>Watch</span>
            </button>
          </div>

          {/* Profile Tabs: Posts | Stories (24h) | About */}
          <div className="mb-3 grid grid-cols-3 rounded-full border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.05] p-1 dark:border-white/[0.08] dark:bg-[#1B1E23]">
            {(
              [
                { id: 'posts', label: `Posts (${friendPosts.length})` },
                { id: 'stories', label: 'Stories' },
                { id: 'about', label: 'About' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFriendTab(tab.id)}
                className={`h-8 rounded-full text-[11.5px] font-semibold transition-colors ${
                  friendTab === tab.id
                    ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                    : 'text-[#384358] dark:text-[#B6B0A4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
              <div className="space-y-2">
                {friendPosts.map((p) => (
                  <div
                    key={p.id}
                    className="overflow-hidden rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.03] dark:border-white/[0.08] dark:bg-[#1B1E23]"
                  >
                    {p.mediaType === 'image' && p.mediaUrl && (
                      <img
                        src={p.mediaUrl}
                        alt={p.caption}
                        className="max-h-44 w-full object-cover"
                      />
                    )}
                    <div className="p-3">
                      <p className="text-[12.5px] font-medium leading-snug">{p.caption}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
                        <span>{p.hobbyTag}</span>
                        {p.songTag && (
                          <span className="inline-flex items-center gap-0.5 text-[#10B981]">
                            <Music className="h-2.5 w-2.5" />
                            {p.songTag}
                          </span>
                        )}
                        {p.timestamp && <span>· {formatExactTime(p.timestamp)}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : friendTab === 'stories' ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#161E2F]/15 bg-[#161E2F]/[0.03] px-4 py-5 text-center dark:border-white/[0.12] dark:bg-[#1B1E23]/75">
              <p className="text-[12.5px] font-semibold">No active 24h story</p>
              <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                Send a wave or DM {friend.displayName} to share a quick moment!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Hobbies & Interests */}
              <div className="rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.03] p-3 dark:border-white/[0.08] dark:bg-[#1B1E23]">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
                  Hobbies &amp; Interests
                </p>
                {hobbies.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {hobbies.map((hobby) => (
                      <span
                        key={hobby}
                        className="rounded-full border border-[#161E2F]/10 bg-white px-2.5 py-0.5 text-[11px] font-medium dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
                      >
                        {hobby}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                    No hobbies listed yet.
                  </p>
                )}
              </div>

              {/* Member Info & Customization Summary */}
              <div className="space-y-2 rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.03] p-3 text-[12px] dark:border-white/[0.08] dark:bg-[#1B1E23]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#384358] dark:text-[#B6B0A4]">
                    <Calendar className="h-3.5 w-3.5" />
                    Member since
                  </span>
                  <span className="font-semibold">{memberSince}</span>
                </div>
                {friend.pronouns && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#384358] dark:text-[#B6B0A4]">Pronouns</span>
                    <span className="font-semibold">{friend.pronouns}</span>
                  </div>
                )}
                {friend.location && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[#384358] dark:text-[#B6B0A4]">
                      <MapPin className="h-3.5 w-3.5" />
                      Location
                    </span>
                    <span className="font-semibold">{friend.location}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#384358] dark:text-[#B6B0A4]">
                    <Palette className="h-3.5 w-3.5" />
                    Profile style
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span>{banner.label}</span>
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: accentHex }}
                      className="h-3 w-3 rounded-full border border-white/25"
                    />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyHandle()}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#161E2F]/12 bg-[#161E2F]/[0.04] text-[11.5px] font-semibold dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
                >
                  {copiedHandle ? (
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedHandle ? 'Copied!' : 'Copy @handle'}</span>
                </button>
                {onChallengeGame && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onChallengeGame();
                    }}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#161E2F] text-[11.5px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Play Game</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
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
