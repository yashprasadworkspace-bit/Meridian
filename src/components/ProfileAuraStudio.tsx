'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Globe,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import {
  listDirectoryUsers,
  subscribeToFeedPosts,
  updateUserProfileExtras,
  type RemotePostDocument,
  type UserProfileDocument,
} from '@/src/lib/firebase-data';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

/* -------------------------------------------------------------------------- */
/* Unique Meridian Profile Personalization Traits                             */
/* -------------------------------------------------------------------------- */

export interface MoodAuraPreset {
  id: string;
  label: string;
  color: string;
  ringClass: string;
  glowShadow: string;
}

export const MOOD_AURAS: MoodAuraPreset[] = [
  {
    id: 'calm',
    label: 'Calm',
    color: '#B6B0A4',
    ringClass: 'ring-[#B6B0A4]',
    glowShadow: '0 0 0 2.5px #B6B0A4, 0 0 14px rgba(182, 176, 164, 0.35)',
  },
  {
    id: 'focused',
    label: 'Focused',
    color: '#38BDF8',
    ringClass: 'ring-[#38BDF8]',
    glowShadow: '0 0 0 2.5px #38BDF8, 0 0 14px rgba(56, 189, 248, 0.42)',
  },
  {
    id: 'vibing',
    label: 'Vibing',
    color: '#10B981',
    ringClass: 'ring-[#10B981]',
    glowShadow: '0 0 0 2.5px #10B981, 0 0 14px rgba(16, 185, 129, 0.42)',
  },
  {
    id: 'night',
    label: 'Night Owl',
    color: '#A78BFA',
    ringClass: 'ring-[#A78BFA]',
    glowShadow: '0 0 0 2.5px #A78BFA, 0 0 14px rgba(167, 139, 250, 0.42)',
  },
  {
    id: 'spark',
    label: 'Hyped',
    color: '#FFA586',
    ringClass: 'ring-[#FFA586]',
    glowShadow: '0 0 0 2.5px #FFA586, 0 0 14px rgba(255, 165, 134, 0.42)',
  },
];

export const BEST_TIME_PRESETS = [
  'Morning Bird',
  'Afternoon',
  'Night Owl',
  'Always Down',
  'Weekends',
];

export const REPLY_STYLE_PRESETS = [
  'Instant Replies',
  'Voice Notes',
  'Thoughtful Replies',
  'Call First',
];

export const SIGNATURE_TITLES = [
  'Midnight Thinker',
  'Co-op Carrier',
  'Movie Buff',
  'Quiet Observer',
  'Daydreamer',
  'Playlist Curator',
];

export interface UniqueProfileExtras {
  moodAura: string;
  bestTime: string;
  replyStyle: string;
  signatureTitle: string;
  icebreaker: string;
}

export const DEFAULT_UNIQUE_PROFILE: UniqueProfileExtras = {
  moodAura: 'calm',
  bestTime: 'Night Owl',
  replyStyle: 'Instant Replies',
  signatureTitle: 'Midnight Thinker',
  icebreaker: 'Best movie or game you played lately?',
};

const UNIQUE_PROFILE_KEY = 'meridian_unique_profile_v1';

export function getMoodAuraMeta(auraId?: string): MoodAuraPreset {
  return MOOD_AURAS.find((a) => a.id === auraId) ?? MOOD_AURAS[0];
}

export function readStoredUniqueProfile(): UniqueProfileExtras {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_UNIQUE_PROFILE;
    }
    const raw = window.localStorage.getItem(UNIQUE_PROFILE_KEY);
    if (!raw) return DEFAULT_UNIQUE_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UniqueProfileExtras>;
    return {
      moodAura: typeof parsed.moodAura === 'string' ? parsed.moodAura : DEFAULT_UNIQUE_PROFILE.moodAura,
      bestTime: typeof parsed.bestTime === 'string' ? parsed.bestTime : DEFAULT_UNIQUE_PROFILE.bestTime,
      replyStyle:
        typeof parsed.replyStyle === 'string'
          ? parsed.replyStyle
          : DEFAULT_UNIQUE_PROFILE.replyStyle,
      signatureTitle:
        typeof parsed.signatureTitle === 'string'
          ? parsed.signatureTitle
          : DEFAULT_UNIQUE_PROFILE.signatureTitle,
      icebreaker:
        typeof parsed.icebreaker === 'string'
          ? parsed.icebreaker
          : DEFAULT_UNIQUE_PROFILE.icebreaker,
    };
  } catch {
    return DEFAULT_UNIQUE_PROFILE;
  }
}

export function persistUniqueProfile(extras: UniqueProfileExtras): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(UNIQUE_PROFILE_KEY, JSON.stringify(extras));
  } catch {
    // Ignore storage limits
  }
}

/* -------------------------------------------------------------------------- */
/* Friend Public Stories & Unique Profile Studio Card (Replaces Lounge Card)  */
/* -------------------------------------------------------------------------- */

export function FriendPublicStoriesAndStudioCard({
  currentUserId,
  myDisplayName,
  onSelectFriend,
  onOpenEditProfile,
  onNotify,
}: {
  currentUserId: string;
  myDisplayName: string;
  onSelectFriend: (friend: UserProfileDocument) => void;
  onOpenEditProfile: () => void;
  onNotify: (msg: string) => void;
}) {
  const [friends, setFriends] = useState<UserProfileDocument[]>([]);
  const [publicPosts, setPublicPosts] = useState<RemotePostDocument[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [extras, setExtras] = useState<UniqueProfileExtras>(() => readStoredUniqueProfile());
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    let active = true;
    void listDirectoryUsers(currentUserId, '', 16)
      .then((list) => {
        if (active) setFriends(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingFriends(false);
      });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;
    return subscribeToFeedPosts(
      currentUserId,
      (list) => setPublicPosts(list.filter((p) => p.audience === 'public')),
      () => {}
    );
  }, [currentUserId]);

  const activeAura = getMoodAuraMeta(extras.moodAura);

  const countPublicPosts = (friend: UserProfileDocument) =>
    publicPosts.filter(
      (p) =>
        p.authorId === friend.uid || (friend.handle && p.authorHandle === friend.handle)
    ).length;

  const handleSave = async () => {
    setSaving(true);
    persistUniqueProfile(extras);
    try {
      await updateUserProfileExtras(currentUserId, extras);
      triggerHaptic(10);
      setSavedFlag(true);
      onNotify('Unique profile traits saved live!');
      window.setTimeout(() => setSavedFlag(false), 1800);
    } catch {
      onNotify('Saved locally — will sync when online.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mrdn-row-in relative overflow-hidden rounded-[26px] border border-[#161e2f]/[0.08] bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#1B1E23]/95 dark:shadow-[0_14px_38px_rgba(0,0,0,0.35)]">
      {/* Header: Friend Public Stories */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#161e2f]/10 bg-[#161e2f]/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:border-[#B6B0A4]/25 dark:bg-[#525E66]/45 dark:text-[#B6B0A4]">
            <Globe className="h-3 w-3" />
            Friend Public Stories
          </span>
          <h2
            style={{ fontFamily: 'var(--font-display)' }}
            className="mt-1.5 text-[17px] font-bold leading-tight text-[#161e2f] dark:text-[#F2F0EC]"
          >
            Stories &amp; Personalization Studio
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenEditProfile}
          className="shrink-0 rounded-full border border-[#161e2f]/12 bg-[#161e2f]/[0.05] px-2.5 py-1 text-[10.5px] font-semibold text-[#161e2f] transition-transform active:scale-[0.95] dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
        >
          Full Editor
        </button>
      </div>

      {/* Live Friend Public Story Rings */}
      <div className="mb-3.5 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.03] p-2.5 dark:border-white/[0.08] dark:bg-[#2B343B]/65">
        {loadingFriends ? (
          <div className="flex items-center gap-2 py-2 text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading friend stories...</span>
          </div>
        ) : friends.length === 0 ? (
          <p className="py-1.5 text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
            Invite friends to view their public stories &amp; custom mood auras here.
          </p>
        ) : (
          <div className="no-scrollbar flex items-start gap-3 overflow-x-auto pb-0.5">
            {friends.map((friend) => {
              const aura = getMoodAuraMeta(friend.moodAura);
              const postCount = countPublicPosts(friend);
              return (
                <button
                  key={friend.uid}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    onSelectFriend(friend);
                  }}
                  className="flex w-16 shrink-0 flex-col items-center gap-1 text-center transition-transform active:scale-[0.94]"
                >
                  <span
                    style={{ boxShadow: aura.glowShadow }}
                    className="relative rounded-full bg-[#1B1E23] p-[2px]"
                  >
                    <MonogramBadge
                      name={friend.displayName}
                      initials={getMonogramInitials(friend.displayName)}
                      tone="slate"
                      sizeClassName="h-11 w-11"
                      textClassName="text-[12px]"
                    />
                    {postCount > 0 && (
                      <span className="absolute -right-1 -top-1 rounded-full bg-[#10B981] px-1.5 py-0 font-mono text-[9px] font-bold text-[#1B1E23]">
                        {postCount}
                      </span>
                    )}
                  </span>
                  <span className="w-16 truncate text-[10.5px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
                    {friend.displayName}
                  </span>
                  <span className="w-16 truncate text-[9px] text-[#384358] dark:text-[#B6B0A4]">
                    {friend.signatureTitle || aura.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Preview of YOUR Unique Meridian Traits */}
      <div className="mb-3 flex items-center gap-3 rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.04] p-2.5 dark:border-white/[0.10] dark:bg-[#2B343B]/80">
        <span
          style={{ boxShadow: activeAura.glowShadow }}
          className="rounded-full bg-[#1B1E23] p-[2px]"
        >
          <MonogramBadge
            name={myDisplayName || 'You'}
            initials={getMonogramInitials(myDisplayName || 'You')}
            tone="amber"
            sizeClassName="h-10 w-10"
            textClassName="text-[11px]"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[12.5px] font-bold text-[#161e2f] dark:text-[#F2F0EC]">
            <span className="truncate">{myDisplayName || 'Your Profile'}</span>
            <span
              style={{ color: activeAura.color }}
              className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase"
            >
              {activeAura.label} Aura
            </span>
          </p>
          <p className="truncate text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
            {extras.signatureTitle} · {extras.bestTime} · {extras.replyStyle}
          </p>
        </div>
      </div>

      {/* 1. Mood Aura Ring */}
      <div className="mb-2.5">
        <p className="mb-1 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#384358] dark:text-[#B6B0A4]">
          <Sparkles className="h-3 w-3 text-[#B6B0A4]" />
          Mood Aura Ring
        </p>
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {MOOD_AURAS.map((aura) => {
            const active = extras.moodAura === aura.id;
            return (
              <button
                key={aura.id}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  setExtras((prev) => ({ ...prev, moodAura: aura.id }));
                }}
                className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-transform active:scale-[0.95] ${
                  active
                    ? 'border-white/30 bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                    : 'border-[#161e2f]/10 bg-[#161e2f]/[0.04] text-[#384358] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4]'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: aura.color }}
                  className="h-2.5 w-2.5 rounded-full"
                />
                <span>{aura.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Best Time to Reach Me */}
      <div className="mb-2.5">
        <p className="mb-1 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#384358] dark:text-[#B6B0A4]">
          <Clock className="h-3 w-3 text-[#10B981]" />
          Best Time to Reach Me
        </p>
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {BEST_TIME_PRESETS.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setExtras((prev) => ({ ...prev, bestTime: slot }))}
              className={`h-7 shrink-0 rounded-full border px-2.5 text-[10.5px] font-semibold ${
                extras.bestTime === slot
                  ? 'border-[#10B981]/40 bg-[#10B981]/18 text-[#059669] dark:text-[#10B981]'
                  : 'border-[#161e2f]/10 bg-[#161e2f]/[0.04] text-[#384358] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4]'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Reply Style & Signature Title */}
      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <div>
          <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#384358] dark:text-[#B6B0A4]">
            <Zap className="h-3 w-3 text-[#B6B0A4]" />
            Reply Style
          </p>
          <select
            aria-label="Reply style"
            value={extras.replyStyle}
            onChange={(e) => setExtras((prev) => ({ ...prev, replyStyle: e.target.value }))}
            className="h-8 w-full rounded-xl border border-[#161e2f]/10 bg-[#161e2f]/[0.04] px-2 text-[11px] font-medium text-[#161e2f] outline-none dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
          >
            {REPLY_STYLE_PRESETS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#384358] dark:text-[#B6B0A4]">
            Signature Title
          </p>
          <select
            aria-label="Signature title"
            value={extras.signatureTitle}
            onChange={(e) => setExtras((prev) => ({ ...prev, signatureTitle: e.target.value }))}
            className="h-8 w-full rounded-xl border border-[#161e2f]/10 bg-[#161e2f]/[0.04] px-2 text-[11px] font-medium text-[#161e2f] outline-none dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
          >
            {SIGNATURE_TITLES.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. One-Tap Icebreaker ("Ask Me About...") */}
      <div className="mb-3">
        <label className="mb-1 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#384358] dark:text-[#B6B0A4]">
          <MessageSquarePlus className="h-3 w-3 text-[#B6B0A4]" />
          One-Tap Icebreaker (shown on your profile)
        </label>
        <input
          type="text"
          maxLength={80}
          value={extras.icebreaker}
          onChange={(e) => setExtras((prev) => ({ ...prev, icebreaker: e.target.value }))}
          placeholder="Ask me about..."
          className="h-9 w-full rounded-xl border border-[#161e2f]/10 bg-[#161e2f]/[0.04] px-3 text-[12px] text-[#161e2f] outline-none focus:border-[#B6B0A4]/60 dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
        />
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="mrdn-light-sweep flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#161e2f] text-[12.5px] font-semibold text-white transition-transform active:scale-[0.97] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
      >
        {savedFlag ? (
          <>
            <Check className="h-4 w-4" />
            <span>Saved to Your Profile!</span>
          </>
        ) : (
          <>
            <Sparkles className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Unique Profile Traits'}</span>
          </>
        )}
      </button>
    </div>
  );
}
