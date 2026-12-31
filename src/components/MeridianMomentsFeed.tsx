'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Film,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Palette,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MonogramBadge, getMonogramInitials } from '@/src/components/MonogramBadge';
import { formatExactTime, nowISO } from '@/src/lib/date';
import { triggerHaptic } from '@/src/lib/meridian-chat-data';

export interface PostComment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
}

export interface DailyMomentPost {
  id: string;
  authorName: string;
  authorHandle: string;
  mediaType: 'image' | 'video' | 'card';
  mediaUrl?: string;
  caption: string;
  hobbyTag: string;
  location?: string;
  likes: number;
  likedByMe: boolean;
  saved: boolean;
  comments: PostComment[];
  timestamp: string;
  gradientClass: string;
}

export interface HobbyOption {
  id: string;
  emoji: string;
  label: string;
}

export interface AppThemePreset {
  id: string;
  label: string;
  description: string;
  swatch: string;
  accentHex: string;
  ringClass: string;
  bubbleHex: string;
}

const POSTS_STORAGE_KEY = 'meridian_daily_posts_v1';
const HOBBIES_STORAGE_KEY = 'meridian_hobbies_v1';
const THEME_PRESET_KEY = 'meridian_custom_theme_preset_v1';

export const HOBBY_OPTIONS: HobbyOption[] = [
  { id: 'gaming', emoji: '🎮', label: 'Gaming' },
  { id: 'movies', emoji: '🎬', label: 'Movies' },
  { id: 'photography', emoji: '📸', label: 'Photography' },
  { id: 'music', emoji: '🎧', label: 'Music' },
  { id: 'fitness', emoji: '🏋️', label: 'Fitness' },
  { id: 'coffee', emoji: '☕', label: 'Coffee' },
  { id: 'coding', emoji: '💻', label: 'Coding' },
  { id: 'travel', emoji: '✈️', label: 'Travel' },
  { id: 'art', emoji: '🎨', label: 'Art' },
  { id: 'reading', emoji: '📚', label: 'Reading' },
  { id: 'cooking', emoji: '🍳', label: 'Cooking' },
  { id: 'sports', emoji: '⚽', label: 'Sports' },
];

export const THEME_PRESETS: AppThemePreset[] = [
  {
    id: 'original',
    label: 'Original Meridian',
    description: 'Your classic slate & titanium look (Default)',
    swatch: '#B6B0A4',
    accentHex: '#B6B0A4',
    ringClass: 'ring-[#B6B0A4]',
    bubbleHex: '#525E66',
  },
  {
    id: 'ocean',
    label: 'Midnight Ocean',
    description: 'Deep slate with crisp sky accent',
    swatch: '#38BDF8',
    accentHex: '#38BDF8',
    ringClass: 'ring-[#38BDF8]',
    bubbleHex: '#1E3A5F',
  },
  {
    id: 'forest',
    label: 'Emerald Calm',
    description: 'Natural green highlight accent',
    swatch: '#10B981',
    accentHex: '#10B981',
    ringClass: 'ring-[#10B981]',
    bubbleHex: '#1F4237',
  },
  {
    id: 'sunset',
    label: 'Coral Dusk',
    description: 'Warm peach-coral highlight accent',
    swatch: '#FFA586',
    accentHex: '#FFA586',
    ringClass: 'ring-[#FFA586]',
    bubbleHex: '#4E3131',
  },
  {
    id: 'violet',
    label: 'Studio Violet',
    description: 'Subtle creative lavender accent',
    swatch: '#A78BFA',
    accentHex: '#A78BFA',
    ringClass: 'ring-[#A78BFA]',
    bubbleHex: '#392E5C',
  },
];

const CARD_GRADIENTS = [
  'from-[#2B343B] via-[#1B1E23] to-[#525E66]',
  'from-[#263238] via-[#1B1E23] to-[#37474F]',
  'from-[#352F2C] via-[#1B1E23] to-[#524B45]',
  'from-[#1E2B2A] via-[#1B1E23] to-[#2F4A46]',
];

function readStoredPosts(): DailyMomentPost[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(POSTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is DailyMomentPost => Boolean(p) && typeof p.id === 'string' && typeof p.caption === 'string')
      .map((p) => ({
        ...p,
        // Strip dead ephemeral blob: URLs across full reloads while keeping data URLs/https URLs
        mediaUrl: p.mediaUrl?.startsWith('blob:') ? undefined : p.mediaUrl,
        comments: Array.isArray(p.comments) ? p.comments : [],
      }));
  } catch {
    return [];
  }
}

function persistPosts(posts: DailyMomentPost[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    // Skip storing gigantic inline base64 videos in localStorage so quota never crashes
    const safe = posts.map((p) => ({
      ...p,
      mediaUrl:
        p.mediaUrl && p.mediaUrl.startsWith('data:video') && p.mediaUrl.length > 200_000
          ? undefined
          : p.mediaUrl,
    }));
    window.localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function readStoredHobbies(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return ['movies', 'gaming', 'music'];
    const raw = window.localStorage.getItem(HOBBIES_STORAGE_KEY);
    if (!raw) return ['movies', 'gaming', 'music'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return ['movies', 'gaming', 'music'];
  }
}

export function readStoredThemePreset(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'original';
    return window.localStorage.getItem(THEME_PRESET_KEY) || 'original';
  } catch {
    return 'original';
  }
}

function applyAccentPreset(preset: AppThemePreset): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--mrdn-user-accent', preset.accentHex);
  document.documentElement.style.setProperty('--mrdn-user-bubble', preset.bubbleHex);
}

export function MeridianMomentsHub({
  myDisplayName,
  myHandle,
  onNotify,
}: {
  myDisplayName: string;
  myHandle: string;
  onNotify: (msg: string) => void;
}) {
  const [posts, setPosts] = useState<DailyMomentPost[]>(() => readStoredPosts());
  const [filter, setFilter] = useState<'all' | 'clips' | 'saved'>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [hobbiesOpen, setHobbiesOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [activeClip, setActiveClip] = useState<DailyMomentPost | null>(null);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const lastTapRef = useRef<{ id: string; at: number }>({ id: '', at: 0 });

  // Hobbies & Custom Accent Theme state
  const [selectedHobbies, setSelectedHobbies] = useState<string[]>(() => readStoredHobbies());
  const [themePresetId, setThemePresetId] = useState<string>(() => readStoredThemePreset());
  const activePreset =
    THEME_PRESETS.find((t) => t.id === themePresetId) ?? THEME_PRESETS[0];

  // Composer form state
  const [caption, setCaption] = useState('');
  const [hobbyTag, setHobbyTag] = useState('Daily Life');
  const [location, setLocation] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'card'>('card');
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [gradIdx, setGradIdx] = useState(0);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  // Clip player controls
  const [clipMuted, setClipMuted] = useState(false);
  const [clipPaused, setClipPaused] = useState(false);
  const clipVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    persistPosts(posts);
  }, [posts]);

  useEffect(() => {
    applyAccentPreset(activePreset);
  }, [activePreset]);

  const handleSelectThemePreset = (preset: AppThemePreset) => {
    triggerHaptic(8);
    setThemePresetId(preset.id);
    applyAccentPreset(preset);
    try {
      window.localStorage.setItem(THEME_PRESET_KEY, preset.id);
    } catch {
      // Ignore storage limits
    }
    onNotify(`Theme accent: ${preset.label}`);
  };

  const handleToggleHobby = (hobbyId: string) => {
    triggerHaptic(8);
    setSelectedHobbies((prev) => {
      const exists = prev.includes(hobbyId);
      let next: string[];
      if (exists) {
        next = prev.filter((id) => id !== hobbyId);
      } else if (prev.length >= 6) {
        onNotify('Pick up to 6 hobbies');
        return prev;
      } else {
        next = [...prev, hobbyId];
      }
      try {
        window.localStorage.setItem(HOBBIES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage limits
      }
      return next;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const maxBytes = isVideo ? 100 * 1024 * 1024 : 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      onNotify(isVideo ? 'Video clip must be under 100 MB' : 'Photo must be under 25 MB');
      return;
    }
    setMediaType(isVideo ? 'video' : 'image');
    if (isVideo) {
      setMediaUrl(URL.createObjectURL(file));
      onNotify('Video clip attached');
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setMediaUrl(reader.result);
      };
      reader.onerror = () => {
        setMediaUrl(URL.createObjectURL(file));
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = caption.trim();
    if (!trimmed && !mediaUrl) {
      onNotify('Add a caption or choose a photo/video');
      return;
    }
    const newPost: DailyMomentPost = {
      id: `post-${Date.now()}`,
      authorName: myDisplayName || 'You',
      authorHandle: myHandle ? myHandle.replace(/^@+/, '') : 'you',
      mediaType: mediaUrl ? mediaType : 'card',
      mediaUrl,
      caption: trimmed || (mediaType === 'video' ? 'Shared a new clip' : 'Daily moment'),
      hobbyTag,
      location: location.trim() || undefined,
      likes: 0,
      likedByMe: false,
      saved: false,
      comments: [],
      timestamp: nowISO(),
      gradientClass: CARD_GRADIENTS[gradIdx % CARD_GRADIENTS.length],
    };
    triggerHaptic(10);
    setPosts((prev) => [newPost, ...prev]);
    setCaption('');
    setLocation('');
    setMediaUrl(undefined);
    setMediaType('card');
    setComposerOpen(false);
    onNotify(newPost.mediaType === 'video' ? 'Video clip posted!' : 'Moment posted!');
  };

  const handleToggleLike = (postId: string) => {
    triggerHaptic(8);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? Math.max(0, p.likes - 1) : p.likes + 1 }
          : p
      )
    );
  };

  const handleDoubleTapLike = (postId: string) => {
    const now = Date.now();
    if (lastTapRef.current.id === postId && now - lastTapRef.current.at < 280) {
      lastTapRef.current = { id: '', at: 0 };
      setHeartBurstId(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId && !p.likedByMe
            ? { ...p, likedByMe: true, likes: p.likes + 1 }
            : p
        )
      );
      triggerHaptic(10);
      window.setTimeout(() => setHeartBurstId((cur) => (cur === postId ? null : cur)), 780);
    } else {
      lastTapRef.current = { id: postId, at: now };
    }
  };

  const handleToggleSave = (postId: string) => {
    triggerHaptic(8);
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p))
    );
  };

  const handleDeletePost = (postId: string) => {
    triggerHaptic(8);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    onNotify('Post removed');
  };

  const handleAddComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = commentDraft.trim();
    if (!text) return;
    triggerHaptic(8);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c-${Date.now()}`,
                  author: myDisplayName || 'You',
                  text,
                  timestamp: nowISO(),
                },
              ],
            }
          : p
      )
    );
    setCommentDraft('');
    onNotify('Comment posted');
  };

  const visiblePosts = useMemo(() => {
    if (filter === 'clips') return posts.filter((p) => p.mediaType === 'video');
    if (filter === 'saved') return posts.filter((p) => p.saved);
    return posts;
  }, [posts, filter]);

  const clipPosts = useMemo(() => posts.filter((p) => p.mediaType === 'video'), [posts]);

  return (
    <div className="space-y-4">
      {/* 1. Hobbies & Interests Showcase Card */}
      <div className="rounded-[22px] border border-[#161e2f]/[0.08] bg-white/70 p-3.5 dark:border-white/[0.08] dark:bg-[#1B1E23]/90">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
            <Sparkles className="h-3.5 w-3.5" style={{ color: activePreset.accentHex }} />
            My Hobbies &amp; Interests
          </span>
          <button
            type="button"
            onClick={() => setHobbiesOpen(true)}
            className="text-[11px] font-semibold text-[#541a2e] hover:underline dark:text-[#B6B0A4]"
          >
            Edit
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {selectedHobbies.length === 0 ? (
            <button
              type="button"
              onClick={() => setHobbiesOpen(true)}
              className="text-[11.5px] text-[#384358] underline dark:text-[#B6B0A4]"
            >
              + Pick your hobbies
            </button>
          ) : (
            selectedHobbies.map((id) => {
              const h = HOBBY_OPTIONS.find((item) => item.id === id);
              if (!h) return null;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#161e2f] dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
                >
                  <span>{h.emoji}</span>
                  <span>{h.label}</span>
                </span>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Accent Theme Picker Trigger (Defaults to Original Meridian) */}
      <button
        type="button"
        onClick={() => setThemesOpen(true)}
        className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-[#161e2f]/[0.08] bg-white/70 px-3.5 py-3 text-left transition-colors hover:bg-white/85 dark:border-white/[0.08] dark:bg-[#1B1E23]/90 dark:hover:bg-[#1B1E23]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#2B343B]"
          >
            <Palette className="h-4 w-4" style={{ color: activePreset.accentHex }} />
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              Accent &amp; Chat Colors
            </p>
            <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
              {activePreset.label}
            </p>
          </div>
        </div>
        <span
          className="h-5 w-5 shrink-0 rounded-full border border-white/25 shadow-sm"
          style={{ backgroundColor: activePreset.accentHex }}
        />
      </button>

      {/* 3. Daily Life Posts & Short Video Clips Feed */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
            Daily Posts &amp; Clips
          </p>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-[#161e2f] px-3 text-[11px] font-semibold text-white transition-transform active:scale-[0.95] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Post</span>
          </button>
        </div>

        {/* Feed Filter Pills */}
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${posts.length})` },
              { id: 'clips', label: `Clips (${clipPosts.length})` },
              { id: 'saved', label: `Saved (${posts.filter((p) => p.saved).length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                filter === f.id
                  ? 'bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                  : 'bg-[#161e2f]/[0.06] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Posts List */}
        {visiblePosts.length === 0 ? (
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="flex w-full flex-col items-center gap-2 rounded-[22px] border border-dashed border-[#161e2f]/18 bg-white/55 px-4 py-6 text-center dark:border-[#B6B0A4]/25 dark:bg-[#1B1E23]/75"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#161e2f]/[0.07] dark:bg-[#525E66]/45">
              {filter === 'clips' ? (
                <Film className="h-4 w-4 text-[#161e2f] dark:text-[#F2F0EC]" />
              ) : (
                <ImageIcon className="h-4 w-4 text-[#161e2f] dark:text-[#F2F0EC]" />
              )}
            </span>
            <p className="text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              {filter === 'saved'
                ? 'No saved posts yet'
                : filter === 'clips'
                  ? 'Post your first video clip'
                  : 'Share your daily life & hobbies'}
            </p>
            <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
              Upload a photo, video clip, or styled note card
            </p>
          </button>
        ) : (
          <div className="space-y-3">
            {visiblePosts.map((post) => (
              <article
                key={post.id}
                className="overflow-hidden rounded-[22px] border border-[#161e2f]/[0.08] bg-white/80 dark:border-white/[0.10] dark:bg-[#1B1E23]/95"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MonogramBadge
                      name={post.authorName}
                      initials={getMonogramInitials(post.authorName)}
                      tone="slate"
                      sizeClassName="h-8 w-8"
                      textClassName="text-[10.5px]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                        {post.authorName}
                      </p>
                      <p className="truncate text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
                        {post.hobbyTag}
                        {post.location ? ` · ${post.location}` : ''}
                        {' · '}
                        {formatExactTime(post.timestamp)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(post.id)}
                    aria-label="Delete post"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#384358] hover:text-[#b51a2b] dark:text-[#B6B0A4] dark:hover:text-[#F43F5E]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Media Stage (supports Photo, Video Clip, or Styled Card) */}
                <div
                  onClick={() => handleDoubleTapLike(post.id)}
                  className={`relative flex min-h-[170px] w-full cursor-pointer items-center justify-center overflow-hidden bg-gradient-to-br ${post.gradientClass}`}
                >
                  {post.mediaType === 'video' && post.mediaUrl ? (
                    <div className="relative w-full">
                      <video
                        src={post.mediaUrl}
                        muted
                        playsInline
                        loop
                        className="max-h-[280px] w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setClipPaused(false);
                          setActiveClip(post);
                        }}
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#1B1E23]/85 px-2.5 py-1 text-[11px] font-semibold text-[#F2F0EC]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Watch Clip</span>
                      </button>
                    </div>
                  ) : post.mediaType === 'image' && post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.caption}
                      className="max-h-[290px] w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
                      <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F2F0EC]">
                        {post.hobbyTag}
                      </span>
                      <p className="text-[15px] font-semibold leading-snug text-[#F2F0EC]">
                        {post.caption}
                      </p>
                    </div>
                  )}

                  {heartBurstId === post.id && (
                    <span className="mrdn-burst-pop pointer-events-none absolute text-5xl">
                      ❤️
                    </span>
                  )}
                </div>

                {/* Actions & Caption */}
                <div className="space-y-2 px-3.5 py-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post.id)}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            post.likedByMe
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-[#384358] dark:text-[#B6B0A4]'
                          }`}
                        />
                        <span className="tabular-nums">{post.likes}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCommentPostId((cur) => (cur === post.id ? null : post.id))
                        }
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]"
                      >
                        <MessageCircle className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                        <span className="tabular-nums">{post.comments.length}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSave(post.id)}
                      aria-label={post.saved ? 'Unsave post' : 'Save post'}
                      className="text-[#384358] dark:text-[#B6B0A4]"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          post.saved ? 'fill-[#B6B0A4] text-[#B6B0A4]' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {post.mediaType !== 'card' && post.caption && (
                    <p className="text-[12.5px] leading-snug text-[#161e2f] dark:text-[#F2F0EC]">
                      <span className="font-semibold">{post.authorName} </span>
                      {post.caption}
                    </p>
                  )}

                  {/* Inline Comments */}
                  {commentPostId === post.id && (
                    <div className="space-y-2 border-t border-[#161e2f]/[0.08] pt-2 dark:border-white/[0.08]">
                      {post.comments.length === 0 ? (
                        <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                          No comments yet. Say something nice!
                        </p>
                      ) : (
                        post.comments.map((c) => (
                          <div key={c.id} className="text-[11.5px]">
                            <span className="font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                              {c.author}:{' '}
                            </span>
                            <span className="text-[#384358] dark:text-[#B6B0A4]">{c.text}</span>
                          </div>
                        ))
                      )}
                      <form
                        onSubmit={(e) => handleAddComment(post.id, e)}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="Add a comment..."
                          className="h-8 min-w-0 flex-1 rounded-full border border-[#161e2f]/10 bg-[#161e2f]/[0.04] px-3 text-[12px] outline-none dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
                        />
                        <button
                          type="submit"
                          aria-label="Send comment"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Create Post / Video Clip Modal */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create post or video clip"
          onClick={() => setComposerOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <form
            onSubmit={handlePublishPost}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)' }} className="text-[16px] font-bold">
                  New Post or Video Clip
                </h3>
                <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                  Share a photo, clip (up to 100 MB), or daily note
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close post composer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={mediaInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => mediaInputRef.current?.click()}
              className="mb-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#161E2F]/20 bg-[#161E2F]/[0.04] text-[12.5px] font-semibold dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            >
              <Upload className="h-4 w-4" />
              <span>{mediaUrl ? `Replace ${mediaType === 'video' ? 'Clip' : 'Photo'}` : 'Upload Photo or Video Clip'}</span>
            </button>

            {mediaUrl && (
              <div className="relative mb-2.5 overflow-hidden rounded-xl border border-white/10">
                {mediaType === 'video' ? (
                  <video src={mediaUrl} muted playsInline controls className="max-h-[160px] w-full object-cover" />
                ) : (
                  <img src={mediaUrl} alt="Preview" className="max-h-[160px] w-full object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMediaUrl(undefined);
                    setMediaType('card');
                  }}
                  aria-label="Remove media"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1B1E23]/80 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {['Daily Life', 'Photography', 'Gaming', 'Music', 'Fitness', 'Travel', 'Food'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setHobbyTag(tag)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    hobbyTag === tag
                      ? 'bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                      : 'bg-[#161E2F]/[0.06] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {!mediaUrl && (
              <div className="mb-2.5 flex items-center gap-2">
                {CARD_GRADIENTS.map((g, i) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGradIdx(i)}
                    aria-label={`Card style ${i + 1}`}
                    className={`h-6 w-6 rounded-full bg-gradient-to-br ${g} ${
                      gradIdx === i ? 'ring-2 ring-[#B6B0A4]' : ''
                    }`}
                  />
                ))}
              </div>
            )}

            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write about your day or hobby..."
              className="mb-2 h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 text-[13.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className="h-9 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 text-[12.5px] outline-none dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC]"
            />

            <button
              type="submit"
              className="mt-3.5 flex h-11 w-full items-center justify-center rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              Publish Post
            </button>
          </form>
        </div>
      )}

      {/* Hobbies Picker Modal */}
      {hobbiesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit hobbies and interests"
          onClick={() => setHobbiesOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)' }} className="text-[16px] font-bold">
                  Pick Your Hobbies
                </h3>
                <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                  Select up to 6 ({selectedHobbies.length}/6)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHobbiesOpen(false)}
                aria-label="Close hobbies"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {HOBBY_OPTIONS.map((h) => {
                const picked = selectedHobbies.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleToggleHobby(h.id)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[12.5px] font-semibold ${
                      picked
                        ? 'border-[#B6B0A4] bg-[#161E2F] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                        : 'border-[#161E2F]/10 bg-[#161E2F]/[0.04] text-[#384358] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4]'
                    }`}
                  >
                    <span>
                      {h.emoji} {h.label}
                    </span>
                    {picked && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setHobbiesOpen(false);
                onNotify('Hobbies saved');
              }}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Custom Accent Theme Picker Modal (Original Meridian = Default!) */}
      {themesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Accent and chat colors"
          onClick={() => setThemesOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)' }} className="text-[16px] font-bold">
                  Accent &amp; Chat Colors
                </h3>
                <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                  Optional highlight accents — Original stays default
                </p>
              </div>
              <button
                type="button"
                onClick={() => setThemesOpen(false)}
                aria-label="Close themes"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {THEME_PRESETS.map((preset) => {
                const selected = preset.id === themePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectThemePreset(preset)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${
                      selected
                        ? 'border-[#B6B0A4] bg-[#161E2F]/[0.06] dark:bg-[#1B1E23]'
                        : 'border-[#161E2F]/[0.08] bg-[#161E2F]/[0.02] dark:border-white/[0.08] dark:bg-[#1B1E23]/60'
                    }`}
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded-full border border-white/20"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold">{preset.label}</p>
                      <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                        {preset.description}
                      </p>
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#10B981]" />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                handleSelectThemePreset(THEME_PRESETS[0]);
                setThemesOpen(false);
              }}
              className="mt-3.5 flex h-10 w-full items-center justify-center rounded-full border border-[#161E2F]/12 text-[12.5px] font-semibold dark:border-white/[0.12] dark:text-[#B6B0A4]"
            >
              Reset to Original Meridian
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Vertical Video Clip Player Modal */}
      {activeClip && activeClip.mediaUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Video clip player"
          onClick={() => setActiveClip(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1E23]/95 p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[100dvh] w-full max-w-[400px] flex-col overflow-hidden bg-black sm:h-[82dvh] sm:rounded-[28px]"
          >
            <video
              ref={clipVideoRef}
              src={activeClip.mediaUrl}
              autoPlay
              loop
              playsInline
              muted={clipMuted}
              onClick={() => {
                const v = clipVideoRef.current;
                if (!v) return;
                if (v.paused) {
                  void v.play();
                  setClipPaused(false);
                } else {
                  v.pause();
                  setClipPaused(true);
                }
              }}
              className="h-full w-full object-cover"
            />
            {clipPaused && (
              <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/55 p-4 text-white">
                <Pause className="h-7 w-7" />
              </span>
            )}
            <div className="absolute right-4 top-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setClipMuted((m) => !m)}
                aria-label={clipMuted ? 'Unmute clip' : 'Mute clip'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white"
              >
                {clipMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setActiveClip(null)}
                aria-label="Close clip player"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 text-white">
              <p className="text-[13px] font-bold">{activeClip.authorName}</p>
              <p className="mt-1 text-[12.5px] opacity-90">{activeClip.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MeridianMomentsHub;
