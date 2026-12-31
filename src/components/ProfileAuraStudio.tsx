'use client';

import React, { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import {
  listDirectoryUsers,
  subscribeToFeedPosts,
  updateUserProfileExtras,
  type RemotePostDocument,
  type UserProfileDocument,
} from '@/src/lib/firebase-data';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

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
    glowShadow: '0 0 0 2px #B6B0A4',
  },
  {
    id: 'focused',
    label: 'Focused',
    color: '#60A5FA',
    ringClass: 'ring-[#60A5FA]',
    glowShadow: '0 0 0 2px #60A5FA',
  },
  {
    id: 'vibing',
    label: 'Active',
    color: '#34D399',
    ringClass: 'ring-[#34D399]',
    glowShadow: '0 0 0 2px #34D399',
  },
  {
    id: 'night',
    label: 'Night',
    color: '#A78BFA',
    ringClass: 'ring-[#A78BFA]',
    glowShadow: '0 0 0 2px #A78BFA',
  },
  {
    id: 'spark',
    label: 'Away',
    color: '#F59E0B',
    ringClass: 'ring-[#F59E0B]',
    glowShadow: '0 0 0 2px #F59E0B',
  },
];

export const BEST_TIME_PRESETS = [
  'Mornings',
  'Afternoons',
  'Evenings',
  'Anytime',
  'Weekends',
];

export const REPLY_STYLE_PRESETS = [
  'Quick texts',
  'Voice notes',
  'Thoughtful',
  'Calls preferred',
];

export const SIGNATURE_TITLES = [
  'Midnight Thinker',
  'Co-op Player',
  'Film Buff',
  'Quiet Observer',
  'Music Collector',
  'Night Owl',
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
  bestTime: 'Evenings',
  replyStyle: 'Quick texts',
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
      moodAura:
        typeof parsed.moodAura === 'string' ? parsed.moodAura : DEFAULT_UNIQUE_PROFILE.moodAura,
      bestTime:
        typeof parsed.bestTime === 'string' ? parsed.bestTime : DEFAULT_UNIQUE_PROFILE.bestTime,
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
    // Storage may be unavailable in restricted contexts.
  }
}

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
  const [saved, setSaved] = useState(false);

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
      triggerHaptic(8);
      setSaved(true);
      onNotify('Profile preferences saved');
      window.setTimeout(() => setSaved(false), 1800);
    } catch {
      onNotify('Saved on device');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Friend stories and profile preferences"
      className="rounded-3xl border border-[#161e2f]/[0.07] bg-white/85 p-4 text-[#161e2f] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
    >
      {/* Header */}
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <div>
          <h2
            style={{ fontFamily: 'var(--font-display)' }}
            className="text-[16px] font-semibold tracking-[-0.015em]"
          >
            Friend stories
          </h2>
          <p className="mt-0.5 text-[12px] text-[#525E66] dark:text-[#B6B0A4]">
            Public profiles and activity
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenEditProfile}
          className="shrink-0 text-[12px] font-medium text-[#161e2f] hover:underline dark:text-[#B6B0A4]"
        >
          Edit profile
        </button>
      </div>

      {/* Friend avatar row */}
      <div className="pb-4">
        {loadingFriends ? (
          <div className="flex items-center gap-2 py-2 text-[12px] text-[#525E66] dark:text-[#B6B0A4]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading...</span>
          </div>
        ) : friends.length === 0 ? (
          <p className="py-1 text-[12px] text-[#525E66] dark:text-[#B6B0A4]">
            Add friends to view their public stories here.
          </p>
        ) : (
          <div className="no-scrollbar flex items-start gap-4 overflow-x-auto pb-0.5">
            {friends.map((friend) => {
              const aura = getMoodAuraMeta(friend.moodAura);
              const postCount = countPublicPosts(friend);
              return (
                <button
                  key={friend.uid}
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    onSelectFriend(friend);
                  }}
                  className="flex w-14 shrink-0 flex-col items-center gap-1.5 text-center transition-opacity active:opacity-75"
                >
                  <span
                    style={{ boxShadow: aura.glowShadow }}
                    className="relative rounded-full bg-white p-[2px] dark:bg-[#1B1E23]"
                  >
                    <MonogramBadge
                      name={friend.displayName}
                      initials={getMonogramInitials(friend.displayName)}
                      tone="slate"
                      sizeClassName="h-11 w-11"
                      textClassName="text-[12px]"
                    />
                    {postCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B6B0A4] px-1 text-[9.5px] font-semibold text-[#1B1E23]">
                        {postCount}
                      </span>
                    )}
                  </span>
                  <span className="w-14 truncate text-[11px] font-medium text-[#161e2f] dark:text-[#F2F0EC]">
                    {friend.displayName}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Hairline divider into calm profile preferences */}
      <div className="border-t border-[#161e2f]/[0.07] pt-4 dark:border-white/[0.07]">
        <div className="mb-3.5 flex items-center gap-3">
          <span
            style={{ boxShadow: activeAura.glowShadow }}
            className="rounded-full bg-white p-[2px] dark:bg-[#1B1E23]"
          >
            <MonogramBadge
              name={myDisplayName || 'You'}
              initials={getMonogramInitials(myDisplayName || 'You')}
              tone="amber"
              sizeClassName="h-9 w-9"
              textClassName="text-[11px]"
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold leading-tight">
              {myDisplayName || 'Your profile'}
            </p>
            <p className="mt-0.5 truncate text-[11.5px] text-[#525E66] dark:text-[#B6B0A4]">
              {extras.signatureTitle} · {extras.bestTime} · {extras.replyStyle}
            </p>
          </div>
        </div>

        <div className="space-y-3.5">
          {/* Status ring */}
          <div>
            <p className="mb-1.5 text-[11.5px] font-medium text-[#525E66] dark:text-[#B6B0A4]">
              Ring color
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {MOOD_AURAS.map((aura) => {
                const selected = extras.moodAura === aura.id;
                return (
                  <button
                    key={aura.id}
                    type="button"
                    onClick={() => setExtras((prev) => ({ ...prev, moodAura: aura.id }))}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors ${
                      selected
                        ? 'bg-[#161e2f] text-white dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                        : 'bg-[#161e2f]/[0.05] text-[#384358] hover:bg-[#161e2f]/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: aura.color }}
                      className="h-2 w-2 rounded-full"
                    />
                    <span>{aura.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Availability */}
          <div>
            <p className="mb-1.5 text-[11.5px] font-medium text-[#525E66] dark:text-[#B6B0A4]">
              Usually reachable
            </p>
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {BEST_TIME_PRESETS.map((slot) => {
                const selected = extras.bestTime === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setExtras((prev) => ({ ...prev, bestTime: slot }))}
                    className={`h-8 shrink-0 rounded-full px-3 text-[12px] font-medium transition-colors ${
                      selected
                        ? 'bg-[#161e2f] text-white dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                        : 'bg-[#161e2f]/[0.05] text-[#384358] hover:bg-[#161e2f]/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reply preference & title */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#525E66] dark:text-[#B6B0A4]">
                Replies
              </label>
              <select
                aria-label="Reply preference"
                value={extras.replyStyle}
                onChange={(e) => setExtras((prev) => ({ ...prev, replyStyle: e.target.value }))}
                className="h-9 w-full rounded-xl border border-[#161e2f]/10 bg-transparent px-2.5 text-[12.5px] outline-none focus:border-[#B6B0A4] dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
              >
                {REPLY_STYLE_PRESETS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#525E66] dark:text-[#B6B0A4]">
                Title
              </label>
              <select
                aria-label="Profile title"
                value={extras.signatureTitle}
                onChange={(e) =>
                  setExtras((prev) => ({ ...prev, signatureTitle: e.target.value }))
                }
                className="h-9 w-full rounded-xl border border-[#161e2f]/10 bg-transparent px-2.5 text-[12.5px] outline-none focus:border-[#B6B0A4] dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
              >
                {SIGNATURE_TITLES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Prompt */}
          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-[#525E66] dark:text-[#B6B0A4]">
              Prompt on profile
            </label>
            <input
              type="text"
              maxLength={80}
              value={extras.icebreaker}
              onChange={(e) => setExtras((prev) => ({ ...prev, icebreaker: e.target.value }))}
              placeholder="Ask me about..."
              className="h-9 w-full rounded-xl border border-[#161e2f]/10 bg-transparent px-3 text-[12.5px] outline-none focus:border-[#B6B0A4] dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#161e2f] text-[13px] font-medium text-white transition-opacity active:opacity-85 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
          >
            {saved ? (
              <>
                <Check className="h-4 w-4" />
                <span>Saved</span>
              </>
            ) : (
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
