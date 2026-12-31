'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  MessageCircle,
  QrCode,
  Search,
  Share2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  FriendProfileDrawer,
  MERIDIAN_FOLLOWING_KEY,
} from '@/src/components/FriendsAndActivity';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import { listDirectoryUsers, type UserProfileDocument } from '@/src/lib/firebase-data';
import { MERIDIAN_INVITE_CODE, triggerHaptic } from '@/src/lib/meridian-chat-data';

function readFollowingIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(MERIDIAN_FOLLOWING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function persistFollowingIds(ids: string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(MERIDIAN_FOLLOWING_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage restrictions
  }
}

/** Deterministic decorative QR matrix derived from the user's handle/invite code. */
function InviteQrBadge({ seed }: { seed: string }) {
  const size = 9;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[] = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        if (isCorner) {
          const inner =
            (r === 1 && c === 1) ||
            (r === 1 && c === size - 2) ||
            (r === size - 2 && c === 1);
          const outerEdge =
            r === 0 ||
            c === 0 ||
            r === size - 1 ||
            c === size - 1 ||
            (r === 2 && (c <= 2 || c >= size - 3)) ||
            (c === 2 && (r <= 2 || r >= size - 3)) ||
            (r === size - 3 && c <= 2) ||
            (c === size - 3 && r <= 2);
          grid.push(inner || outerEdge);
        } else {
          hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
          grid.push((hash >>> 0) % 2 === 0);
        }
      }
    }
    return grid;
  }, [seed]);

  return (
    <div
      aria-label={`Invite QR for ${seed}`}
      className="grid h-20 w-20 shrink-0 grid-cols-9 gap-[2px] rounded-xl bg-[#F2F0EC] p-2 shadow-inner"
    >
      {cells.map((filled, idx) => (
        <span
          key={idx}
          className={`rounded-[1px] ${filled ? 'bg-[#1B1E23]' : 'bg-transparent'}`}
        />
      ))}
    </div>
  );
}

export interface FindFriendsModalProps {
  currentUserId: string;
  myDisplayName: string;
  myHandle: string;
  onStartDm: (person: { name: string; handle?: string }) => void;
  onChallengeGame?: () => void;
  onInviteWatch?: () => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

export function FindFriendsModal({
  currentUserId,
  myDisplayName,
  myHandle,
  onStartDm,
  onChallengeGame,
  onInviteWatch,
  onNotify,
  onClose,
}: FindFriendsModalProps) {
  const [tab, setTab] = useState<'discover' | 'invite'>('discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<UserProfileDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [followingIds, setFollowingIds] = useState<string[]>(() => readFollowingIds());
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const [viewingFriend, setViewingFriend] = useState<UserProfileDocument | null>(null);

  const inviteLink = useMemo(() => {
    const cleanHandle = (myHandle || 'meridian').replace(/^@+/, '');
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://meridian.app';
    return `${origin}/?invite=${encodeURIComponent(MERIDIAN_INVITE_CODE)}&ref=${encodeURIComponent(cleanHandle)}`;
  }, [myHandle]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setLoadError(null);
      void listDirectoryUsers(currentUserId, searchQuery)
        .then((list) => {
          if (active) setUsers(list);
        })
        .catch((err: unknown) => {
          if (active) {
            setLoadError(
              err instanceof Error ? err.message : 'Could not load people right now.'
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [currentUserId, searchQuery]);

  const handleToggleFollow = (user: UserProfileDocument) => {
    triggerHaptic(8);
    setFollowingIds((prev) => {
      const exists = prev.includes(user.uid);
      const next = exists ? prev.filter((id) => id !== user.uid) : [...prev, user.uid];
      persistFollowingIds(next);
      onNotify(
        exists ? `Unfollowed ${user.displayName}` : `Following ${user.displayName}`
      );
      return next;
    });
  };

  const handleCopy = async (kind: 'code' | 'link', value: string) => {
    triggerHaptic(8);
    try {
      await navigator.clipboard?.writeText?.(value);
    } catch {
      // Ignore clipboard restrictions
    }
    setCopiedKey(kind);
    onNotify(kind === 'code' ? `Copied ${MERIDIAN_INVITE_CODE}` : 'Invite link copied');
    window.setTimeout(() => setCopiedKey((k) => (k === kind ? null : k)), 1800);
  };

  const handleNativeShare = async () => {
    triggerHaptic(10);
    const shareText = `Join me on Meridian for private rooms, Watch-Together, and live games! Use invite code ${MERIDIAN_INVITE_CODE}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Join me on Meridian',
          text: shareText,
          url: inviteLink,
        });
        return;
      } catch {
        // User canceled or share sheet unavailable; fall back to copy
      }
    }
    await handleCopy('link', `${shareText}\n${inviteLink}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add and invite friends"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-sheet-up flex max-h-[88dvh] w-full max-w-[420px] flex-col overflow-hidden rounded-t-[28px] border border-white/70 bg-white text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#161E2F]/[0.08] px-5 pb-3 pt-4 dark:border-white/[0.10]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#161E2F]/[0.07] text-[#161E2F] dark:bg-[#525E66]/55 dark:text-[#F2F0EC]">
              <UserPlus className="h-4 w-4" />
            </span>
            <div>
              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-[16px] font-bold leading-tight text-[#161E2F] dark:text-[#F2F0EC]"
              >
                Add &amp; Invite Friends
              </h2>
              <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                Follow people or share your invite card
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close find friends"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] text-[#384358] hover:bg-[#161E2F]/[0.12] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:bg-[#525E66]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="shrink-0 px-5 pt-3">
          <div className="relative grid grid-cols-2 rounded-full border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.06] p-1 dark:border-white/[0.08] dark:bg-[#1B1E23]">
            <button
              type="button"
              onClick={() => setTab('discover')}
              className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                tab === 'discover'
                  ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : 'text-[#384358] hover:text-[#161E2F] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Find People</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('invite')}
              className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                tab === 'invite'
                  ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : 'text-[#384358] hover:text-[#161E2F] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Invite Card</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="meridian-scroll-subtle min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 sm:pb-5">
          {tab === 'discover' ? (
            <div className="space-y-3">
              <div className="flex h-10 items-center gap-2 rounded-full border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 dark:border-white/[0.10] dark:bg-[#1B1E23]">
                <Search className="h-4 w-4 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or @handle..."
                  aria-label="Search friends"
                  className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[#161E2F] outline-none placeholder:text-[#384358]/60 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/55"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="text-[#384358] dark:text-[#B6B0A4]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
                <span>{searchQuery.trim() ? 'Results' : 'People on Meridian'}</span>
                <span className="font-mono tabular-nums">
                  {followingIds.length} following
                </span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-[12.5px] text-[#384358] dark:text-[#B6B0A4]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Finding people...</span>
                </div>
              ) : loadError ? (
                <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-[12px] text-rose-200">
                  {loadError}
                </p>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#161E2F]/15 bg-[#161E2F]/[0.03] px-4 py-6 text-center dark:border-white/[0.12] dark:bg-[#1B1E23]/75">
                  <p className="text-[13px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
                    {searchQuery.trim() ? 'No matching accounts' : 'Invite your first friend'}
                  </p>
                  <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                    Share your invite card so friends can join Meridian in seconds.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('invite')}
                    className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-full bg-[#161E2F] px-4 text-[12px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Open Invite Card</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {users.map((person) => {
                    const isFollowing = followingIds.includes(person.uid);
                    return (
                      <div
                        key={person.uid}
                        className="flex items-center gap-3 rounded-2xl border border-[#161E2F]/[0.08] bg-[#161E2F]/[0.03] p-2.5 dark:border-white/[0.08] dark:bg-[#1B1E23]/85"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(8);
                            setViewingFriend(person);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-90"
                        >
                          <MonogramBadge
                            name={person.displayName}
                            initials={getMonogramInitials(person.displayName)}
                            tone="slate"
                            sizeClassName="h-10 w-10"
                            textClassName="text-[12px]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
                              {person.displayName}
                            </p>
                            <p className="truncate text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                              {person.handle ? `@${person.handle}` : person.status || 'Tap for bio & posts'}
                            </p>
                          </div>
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(person)}
                            className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold transition-transform active:scale-[0.95] ${
                              isFollowing
                                ? 'border border-[#161E2F]/12 bg-white text-[#161E2F] dark:border-white/[0.14] dark:bg-[#2B343B] dark:text-[#F2F0EC]'
                                : 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Following</span>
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
                              onStartDm({
                                name: person.handle ? `@${person.handle}` : person.displayName,
                                handle: person.handle,
                              });
                              onClose();
                            }}
                            aria-label={`Message ${person.displayName}`}
                            title={`Message ${person.displayName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#161E2F]/10 bg-white text-[#161E2F] transition-transform active:scale-[0.94] dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Shareable Invite Card */}
              <div className="rounded-3xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] p-4 dark:border-[#B6B0A4]/25 dark:bg-[#1B1E23]">
                <div className="flex items-center gap-3.5">
                  <InviteQrBadge seed={`${myHandle || myDisplayName}-${MERIDIAN_INVITE_CODE}`} />
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                      Invite Pass
                    </span>
                    <p
                      style={{ fontFamily: 'var(--font-display)' }}
                      className="mt-1.5 truncate text-[16px] font-bold text-[#161E2F] dark:text-[#F2F0EC]"
                    >
                      {myDisplayName || 'Meridian Member'}
                    </p>
                    <p className="truncate text-[12px] text-[#384358] dark:text-[#B6B0A4]">
                      {myHandle ? `@${myHandle.replace(/^@+/, '')}` : 'YP Studio · Meridian'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] font-semibold tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
                      {MERIDIAN_INVITE_CODE}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white shadow-sm transition-transform active:scale-[0.98] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
              >
                <Share2 className="h-4 w-4" />
                <span>Share Invite (Messages / Apps)</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy('link', inviteLink)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-2xl border border-[#161E2F]/[0.10] bg-white text-[12.5px] font-semibold text-[#161E2F] transition-transform active:scale-[0.97] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                >
                  {copiedKey === 'link' ? (
                    <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === 'link' ? 'Link Copied' : 'Copy Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy('code', MERIDIAN_INVITE_CODE)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-2xl border border-[#161E2F]/[0.10] bg-white text-[12.5px] font-semibold text-[#161E2F] transition-transform active:scale-[0.97] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                >
                  {copiedKey === 'code' ? (
                    <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === 'code' ? 'Code Copied' : 'Copy Code'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {viewingFriend && (
        <FriendProfileDrawer
          friend={viewingFriend}
          currentUserId={currentUserId}
          onMessageFriend={(person) => {
            onStartDm(person);
            onClose();
          }}
          onChallengeGame={() => {
            onChallengeGame?.();
            onClose();
          }}
          onInviteWatch={() => {
            onInviteWatch?.();
            onClose();
          }}
          onFollowChange={(uid, isNowFollowing) => {
            setFollowingIds((prev) =>
              isNowFollowing
                ? prev.includes(uid)
                  ? prev
                  : [...prev, uid]
                : prev.filter((id) => id !== uid)
            );
          }}
          onNotify={onNotify}
          onClose={() => setViewingFriend(null)}
        />
      )}
    </div>
  );
}

export default FindFriendsModal;
