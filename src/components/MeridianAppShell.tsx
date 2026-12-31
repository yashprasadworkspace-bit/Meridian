'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  CalendarClock,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  Clock,
  Copy,
  Edit3,
  EyeOff,
  Gamepad2,
  Headphones,
  Heart,
  Image as ImageIcon,
  KeyRound,
  LayoutGrid,
  ListChecks,
  Lock,
  LogOut,
  MessageCircle,
  Mic,
  Monitor,
  Moon,
  MoreHorizontal,
  MoreVertical,
  Music,
  Pause,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Pin,
  Play,
  Plus,
  Receipt,
  Reply,
  RotateCcw,
  Search,
  SmilePlus,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Tv,
  User,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FindFriendsModal } from '@/src/components/FindFriendsModal';
import {
  LiveIncomingPopup,
  NotificationsSlideDrawer,
  acceptFollowRequestUid,
  loadOrSeedFollowRequests,
  saveFollowRequests,
  type FollowRequestItem,
  type LivePopupPayload,
} from '@/src/components/MeridianLivePopups';
import { FriendPublicStoriesAndStudioCard } from '@/src/components/ProfileAuraStudio';
import {
  DiscordActivityCard,
  DiscordActivityModal,
  FriendProfileDrawer,
  persistDiscordActivity,
  readStoredDiscordActivity,
  type DiscordActivityState,
} from '@/src/components/FriendsAndActivity';
import {
  ActiveNowStrip,
  HangoutLoungeModal,
  ScheduleMessageModal,
} from '@/src/components/MeridianLoungeAndExtras';
import { MeridianMomentsHub } from '@/src/components/MeridianMomentsFeed';
import {
  SpecialFeatureModal,
  SpecialMessageCard,
  parseSpecialMessage,
  type SpecialFeatureKind,
} from '@/src/components/MeridianSpecialCards';
import { LiveCameraModal, type LiveCameraResult } from '@/src/components/LiveCameraModal';
import { MeridianCallOverlay } from '@/src/components/MeridianCallOverlay';
import { MeridianLogo } from '@/src/components/MeridianLogo';
import {
  CreateChatModal,
  GamesModal,
  PhotoLightboxModal,
  ProfileSettingsModal,
  StoryViewerModal,
  WatchTogetherModal,
} from '@/src/components/MeridianModals';
import {
  GlassMediaTile,
  MonogramBadge,
  getMonogramInitials,
  type MonogramTone,
} from '@/src/components/MonogramBadge';
import { PersonalizationSettings } from '@/src/components/PersonalizationSettings';
import {
  LockedChatOverlay,
  PasscodeModal,
  type PasscodeModalMode,
} from '@/src/components/PasscodeModal';
import { RoomSpacesPanel, type RoomSpaceTab } from '@/src/components/RoomSpacesPanel';
import { SpotifyStatusBadge, SpotifyVectorMark } from '@/src/components/SpotifyStatusBadge';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import type { UseSpotifyStatusResult } from '@/src/hooks/useSpotifyStatus';
import {
  hasStoredPasscode,
  persistLockedChatIds,
  readLockedChatIds,
} from '@/src/lib/chat-lock';
import {
  persistSoundsEnabled,
  playNotificationSound,
  readSoundsEnabled,
} from '@/src/lib/sounds';
import {
  DISCONNECTED_SPOTIFY_STATE,
  hasActiveSpotifyTrack,
  persistSpotifyState,
  readStoredSpotifyState,
  type SpotifyConnectionState,
} from '@/src/lib/spotify';
import { getCameraFilterCss } from '@/src/lib/camera-utils';
import { createEncryptedEnvelope, type EncryptedEnvelope } from '@/src/lib/encryption';
import {
  formatExactDate,
  formatExactDateTime,
  formatExactTime,
  formatSmartDate,
  nowISO,
} from '@/src/lib/date';
import {
  TWILIGHT_MOON_WALLPAPER_URL,
  getAccentMeta,
  getWallpaperStyle,
  persistPersonalization,
  persistProfileAvatar,
  readPersonalization,
  readProfileAvatar,
  type PersonalizationPrefs,
} from '@/src/lib/personalization';
import { getPresenceMeta } from '@/src/lib/presence';
import type { PresenceStatus } from '@/src/lib/meridian-data';
import {
  loadUserProfile,
  subscribeToConversations,
  subscribeToMessages,
  subscribeToQueue,
  toggleMessagePollVote,
  toggleMessageRsvp,
  toggleMessageSplitPaid,
  updateUserActivity,
  type UserProfileDocument,
} from '@/src/lib/firebase-data';
import { resolveEffectiveTheme, type ThemePreference } from '@/src/lib/theme';
import {
  DEFAULT_MERIDIAN_PROFILE,
  MERIDIAN_PROFILE_STORAGE_KEY,
  readStoredMeridianProfile,
  type MeridianProfileState,
} from '@/src/components/WelcomeOnboarding';
import {
  ActivityIcon,
  formatActivityLine,
  formatActivityPill,
  getActivityActionLabel,
  getActivityMetaLabel,
} from '@/src/components/ActivityStatus';
import {
  ACTIVITY_STATUS_PRESETS,
  CURRENT_USER_PROFILE,
  INITIAL_CALL_HISTORY,
  INITIAL_CHECKLIST_BY_ROOM,
  INITIAL_CONVERSATIONS,
  INITIAL_DISCOVER_ROOMS,
  INITIAL_SCOREBOARD_BY_ROOM,
  INITIAL_STORIES,
  MERIDIAN_COHOST_PROMPTS,
  MERIDIAN_INVITE_CODE,
  buildMeridianCoHostReply,
  formatReactionCount,
  triggerHaptic,
  type CallHistoryEntry,
  type CallKind,
  type ChatFilter,
  type ChecklistItem,
  type ConversationItem,
  type DirectMessage,
  type DiscoverRoomItem,
  type DockTab,
  type MediaStackItem,
  type NotificationPref,
  type PresenceActivity,
  type ScoreboardEntry,
  type StoryUser,
  type WatchQueueItem,
} from '@/src/lib/meridian-chat-data';

export interface MeridianAppShellProps {
  currentUserId: string;
  /** Dual-theme preference (`dark` | `light` | `system`). */
  themePreference?: ThemePreference;
  /** Callback to switch and persist theme preference. */
  onChangeTheme?: (pref: ThemePreference) => void;
  /** Personalized profile choices collected during onboarding. */
  onboardingProfile?: MeridianProfileState | null;
  /** Open Watch Together immediately upon entering the workspace. */
  initialWatchOpen?: boolean;
  /** Re-open the Welcome & Personalization onboarding slides. */
  onOpenOnboarding?: () => void;
  onSignOut: () => void | Promise<void>;
  onSendMessage?: (payload: {
    conversationId: string;
    text: string;
    encrypted?: EncryptedEnvelope;
    senderName?: string;
    replyTo?: DirectMessage['replyTo'];
    isAiCoHost?: boolean;
    aiPrompt?: string;
  }) => void | string | Promise<string | void>;
  onCreateConversation?: (payload: {
    name: string;
    isRoom: boolean;
    isGroup: boolean;
    category: Exclude<ChatFilter, 'all'>;
    memberHandles?: string[];
  }) => Promise<ConversationItem>;
  onUpdateProfile?: (profile: {
    displayName: string;
    handle: string;
    status: string;
    pronouns?: string;
    location?: string;
    link?: string;
    bannerPreset?: string;
    accentColor?: string;
    avatarTone?: string;
    hobbies?: string[];
    customNote?: string;
  }) => void | Promise<void>;
  onAddQueueItem?: (
    conversationId: string,
    item: { title: string; url: string; addedBy: string }
  ) => void | Promise<void>;
  onReorderQueue?: (conversationId: string, orderedIds: string[]) => void | Promise<void>;
  onRemoveQueueItem?: (conversationId: string, itemId: string) => void | Promise<void>;
  onToggleReaction?: (
    conversationId: string,
    messageId: string,
    emoji: string
  ) => void | Promise<void>;
  /** Ready to wire Supabase Storage `meridian-media` upload with optional E2EE envelope. */
  onSendMedia?: (payload: {
    conversationId: string;
    file: File | null;
    dataUrl?: string;
    mediaType: 'image' | 'video';
    caption?: string;
    target: 'story' | 'chat';
    saveToHighlights?: boolean;
    encrypted?: EncryptedEnvelope;
  }) => void | Promise<void>;
  /** Ready to wire Supabase Storage voice note upload. */
  onSendVoiceNote?: (payload: {
    conversationId: string;
    blob: Blob | null;
    durationLabel: string;
  }) => void;
  /** Ready to wire LiveKit call session start. */
  onStartCall?: (payload: { conversationId: string; kind: CallKind }) => void;
  /** Ready to wire LiveKit token route (`/api/call-token`). */
  onRequestCallToken?: (params: {
    conversationId: string;
    kind: CallKind;
  }) => Promise<{ token: string; url: string } | null>;
  /** Ready to wire `@google/genai` co-host responses when `@meridian` is mentioned. */
  onAskMeridian?: (
    prompt: string,
    context: { conversationId: string; roomName: string; recentMessages: DirectMessage[] }
  ) => Promise<string> | string;
  /** Optional authenticated Spotify connection state (defaults strictly to disconnected). */
  spotifyConnection?: SpotifyConnectionState | null;
  spotifyStatus: UseSpotifyStatusResult;
  /** Optional Spotify OAuth connect handler. */
  onConnectSpotify?: () => void | Promise<void>;
  /** Optional Spotify disconnect handler. */
  onDisconnectSpotify?: () => void | Promise<void>;
  /** Optional Spotify live listening share toggle handler. */
  onToggleSpotifyShare?: (share: boolean) => void;
  /** Optional message edit persistence callback. */
  onEditMessage?: (payload: { conversationId: string; messageId: string; text: string }) => void;
  /** Optional message delete persistence callback. */
  onDeleteMessage?: (payload: { conversationId: string; messageId: string }) => void;
}

type CameraLaunchTarget = 'story' | 'chat';
type MobileScreen = 'list' | 'chat' | 'profile';

const EMPTY_CONVERSATION: ConversationItem = {
  id: '',
  name: 'Select a conversation',
  initials: '',
  tone: 'slate',
  isOnline: false,
  isRoom: false,
  isGroup: false,
  category: ['dms'],
  isFavorite: false,
  isMuted: false,
  lastMessage: '',
  lastMessageOutgoing: false,
  lastMessageRead: false,
  timeLabel: '',
  unreadCount: 0,
};

const FILTER_OPTIONS: { id: ChatFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'dms', label: 'DMs' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'groups', label: 'Groups' },
  { id: 'communities', label: 'Communities' },
];

const DOCK_OPTIONS: { id: DockTab; label: string; icon: typeof MessageCircle }[] = [
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'call', label: 'Call', icon: Phone },
  { id: 'updates', label: 'Updates', icon: Sparkles },
  { id: 'profile', label: 'Profile', icon: User },
];

const LIVE_NOTE_STORAGE_KEY = 'meridian_live_note_v1';

interface LiveCircleNote {
  emoji: string;
  label: string;
  text: string;
  updatedAt: string;
  glow: string;
}

const LIVE_NOTE_VIBES: { id: string; emoji: string; label: string; glow: string }[] = [
  { id: 'vibing', emoji: '✨', label: 'Vibing', glow: 'from-violet-500/35 to-cyan-400/20' },
  { id: 'watching', emoji: '🍿', label: 'Watching', glow: 'from-rose-500/35 to-amber-400/20' },
  { id: 'gaming', emoji: '🎮', label: 'Gaming', glow: 'from-emerald-500/35 to-teal-400/20' },
  { id: 'music', emoji: '🎧', label: 'Music', glow: 'from-[#1DB954]/35 to-emerald-400/20' },
  { id: 'coffee', emoji: '☕', label: 'Coffee', glow: 'from-amber-500/35 to-orange-400/20' },
  { id: 'latenight', emoji: '🌙', label: 'Late night', glow: 'from-indigo-500/35 to-purple-500/20' },
];

function readStoredLiveNote(): LiveCircleNote | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LIVE_NOTE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveCircleNote>;
    if (typeof parsed.text !== 'string' || !parsed.text.trim()) return null;
    return {
      emoji: typeof parsed.emoji === 'string' ? parsed.emoji : '✨',
      label: typeof parsed.label === 'string' ? parsed.label : 'Vibing',
      text: parsed.text.trim().slice(0, 60),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : nowISO(),
      glow:
        typeof parsed.glow === 'string' ? parsed.glow : 'from-violet-500/35 to-cyan-400/20',
    };
  } catch {
    return null;
  }
}

/** Highlights `@mentions` using the user's selected accent color inside message prose. */
function renderMessageWithMentions(
  text: string,
  mentionClass = 'text-[#541a2e] dark:text-[#B6B0A4]'
) {
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) =>
    part.startsWith('@') ? (
      <span key={i} className={`font-semibold ${mentionClass}`}>
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export function MeridianAppShell({
  currentUserId,
  themePreference = 'light',
  onChangeTheme,
  onboardingProfile,
  initialWatchOpen = false,
  onOpenOnboarding,
  onSignOut,
  onSendMessage,
  onCreateConversation,
  onUpdateProfile,
  onAddQueueItem,
  onReorderQueue,
  onRemoveQueueItem,
  onToggleReaction,
  onSendMedia,
  onSendVoiceNote,
  onStartCall,
  onRequestCallToken,
  onAskMeridian,
  spotifyConnection: controlledSpotifyConnection,
  spotifyStatus,
  onConnectSpotify,
  onDisconnectSpotify,
  onToggleSpotifyShare,
  onEditMessage,
  onDeleteMessage,
}: MeridianAppShellProps) {
  // Navigation & 3-screen state
  const [dockTab, setDockTab] = useState<DockTab>('chats');
  const [activeFilter, setActiveFilter] = useState<ChatFilter>('all');
  const [mobileScreen, setMobileScreen] = useState<MobileScreen>('list');
  const [mobileSlideDir, setMobileSlideDir] = useState<'forward' | 'back' | null>(null);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(true);
  const [profileSubject, setProfileSubject] = useState<'me' | 'room'>('me');
  const [rightPanelTab, setRightPanelTab] = useState<'profile' | 'activity'>('profile');

  const [isDark, setIsDark] = useState<boolean>(() => resolveEffectiveTheme(themePreference) === 'dark');

  useEffect(() => {
    const sync = () => {
      setIsDark(resolveEffectiveTheme(themePreference) === 'dark');
    };
    sync();
    if (themePreference !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [themePreference]);

  const navigateMobileScreen = useCallback((next: MobileScreen) => {
    const order: Record<MobileScreen, number> = { list: 0, chat: 1, profile: 2 };
    setMobileScreen((prev) => {
      if (prev !== next) {
        setMobileSlideDir(order[next] >= order[prev] ? 'forward' : 'back');
      }
      return next;
    });
  }, []);

  // User profile & settings
  const [profile, setProfile] = useState(() => {
    const storedProfile = onboardingProfile ?? readStoredMeridianProfile();
    const displayName = storedProfile?.userName.trim() ?? '';
    return {
      ...CURRENT_USER_PROFILE,
      id: currentUserId,
      name: displayName,
      displayName,
      initials: displayName ? getMonogramInitials(displayName) : '',
      handle: storedProfile?.handle.trim().replace(/^@+/, '') ?? '',
      bio: storedProfile?.status ?? '',
      pronouns: '',
      location: '',
      link: '',
      bannerPreset: 'slate',
      accentColor: '#B6B0A4',
      hobbies: [] as string[],
      customNote: '',
    };
  });

  useEffect(() => {
    if (!currentUserId) return;
    let active = true;
    void loadUserProfile(currentUserId)
      .then((doc) => {
        if (!active || !doc) return;
        setProfile((prev) => ({
          ...prev,
          displayName: doc.displayName || prev.displayName,
          name: doc.displayName || prev.name,
          handle: doc.handle || prev.handle,
          bio: doc.status ?? prev.bio,
          pronouns: doc.pronouns ?? prev.pronouns,
          location: doc.location ?? prev.location,
          link: doc.link ?? prev.link,
          bannerPreset: doc.bannerPreset ?? prev.bannerPreset,
          accentColor: doc.accentColor ?? prev.accentColor,
          tone: (doc.avatarTone as MonogramTone) || prev.tone,
          hobbies: Array.isArray(doc.hobbies) ? doc.hobbies : prev.hobbies,
          customNote: doc.customNote ?? prev.customNote,
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUserId]);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(() => readProfileAvatar());
  const [lockedChatIds, setLockedChatIds] = useState<string[]>(() => readLockedChatIds());
  const [unlockedChatIds, setUnlockedChatIds] = useState<Record<string, boolean>>({});
  const [passcodeModalState, setPasscodeModalState] = useState<{
    open: boolean;
    mode: PasscodeModalMode;
    targetConvId?: string;
  }>({ open: false, mode: 'setup' });
  const [soundsEnabled, setSoundsEnabled] = useState<boolean>(() => readSoundsEnabled());
  const [inviteCopied, setInviteCopied] = useState(false);
  const [presenceStatus, setPresenceStatus] =
    useState<Exclude<PresenceStatus, 'offline'>>('invisible');
  const [personalization, setPersonalization] = useState<PersonalizationPrefs>(() =>
    readPersonalization()
  );
  const {
    data: liveSpotify,
    loading: liveSpotifyLoading,
    error: liveSpotifyError,
    connect: connectLiveSpotify,
    disconnect: disconnectLiveSpotify,
  } = spotifyStatus;
  const [spotifyAlbumArtFailed, setSpotifyAlbumArtFailed] = useState(false);

  useEffect(() => {
    setSpotifyAlbumArtFailed(false);
  }, [liveSpotify.track?.albumArt]);

  const [internalSpotifyConnection, setInternalSpotifyConnection] =
    useState<SpotifyConnectionState>(() => readStoredSpotifyState());
  const baseSpotifyConnection =
    controlledSpotifyConnection !== undefined
      ? (controlledSpotifyConnection ?? DISCONNECTED_SPOTIFY_STATE)
      : internalSpotifyConnection;

  const spotifyConnection: SpotifyConnectionState = useMemo(() => {
    if (liveSpotify.connected) {
      return {
        isConnected: true,
        displayName:
          liveSpotify.displayName || baseSpotifyConnection.displayName || 'Spotify',
        shareListeningStatus: baseSpotifyConnection.shareListeningStatus,
        currentTrack: liveSpotify.track
          ? {
              title: liveSpotify.track.title,
              artist: liveSpotify.track.artist,
              albumArt: liveSpotify.track.albumArt ?? null,
              isPlaying: liveSpotify.isPlaying,
              trackUrl: liveSpotify.track.trackUrl,
            }
          : null,
      };
    }
    return baseSpotifyConnection;
  }, [liveSpotify, baseSpotifyConnection]);

  const handleDisconnectSpotify = useCallback(() => {
    if (onDisconnectSpotify) {
      void onDisconnectSpotify();
      return;
    }
    void disconnectLiveSpotify();
    setInternalSpotifyConnection(DISCONNECTED_SPOTIFY_STATE);
    persistSpotifyState(DISCONNECTED_SPOTIFY_STATE);
  }, [disconnectLiveSpotify, onDisconnectSpotify]);

  const handleToggleSpotifyShare = useCallback(
    (share: boolean) => {
      if (onToggleSpotifyShare) {
        onToggleSpotifyShare(share);
        return;
      }
      setInternalSpotifyConnection((prev) => {
        const next = { ...prev, shareListeningStatus: share };
        persistSpotifyState(next);
        return next;
      });
    },
    [onToggleSpotifyShare]
  );

  const handleUpdatePersonalization = useCallback((patch: Partial<PersonalizationPrefs>) => {
    setPersonalization((prev) => {
      const next = { ...prev, ...patch };
      persistPersonalization(next);
      return next;
    });
  }, []);

  const accentMeta = getAccentMeta(personalization.accent);
  const wallpaperStyle = getWallpaperStyle(personalization.wallpaper, isDark);
  const bubblePadClass =
    personalization.density === 'compact' ? 'px-3 py-1.5' : 'px-4 py-2.5';
  const msgGapClass = personalization.density === 'compact' ? 'gap-1.5' : 'gap-2.5';
  const msgTextClass =
    personalization.fontSize === 'small'
      ? 'text-[12.5px] leading-snug'
      : personalization.fontSize === 'large'
        ? 'text-[15.5px] leading-relaxed'
        : 'text-[14px] leading-snug';
  const presenceMeta = getPresenceMeta(presenceStatus);

  // Conversations & real-time state
  const [stories, setStories] = useState<StoryUser[]>(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return INITIAL_STORIES;
      const raw = window.localStorage.getItem('meridian_active_stories_v1');
      if (!raw) return INITIAL_STORIES;
      const parsed = JSON.parse(raw) as StoryUser[];
      if (!Array.isArray(parsed)) return INITIAL_STORIES;
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      return parsed
        .map((s) => ({
          ...s,
          slides: Array.isArray(s.slides)
            ? s.slides.filter((sl) => {
                const ts = Date.parse(sl.timestamp);
                return Number.isNaN(ts) || ts >= cutoff;
              })
            : [],
        }))
        .filter((s) => s.slides.length > 0);
    } catch {
      return INITIAL_STORIES;
    }
  });
  const [storyJustPublished, setStoryJustPublished] = useState(false);

  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem('meridian_active_stories_v1', JSON.stringify(stories));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [stories]);
  const [conversations, setConversations] = useState<ConversationItem[]>(INITIAL_CONVERSATIONS);
  const [activeConvId, setActiveConvId] = useState('');
  const [messagesByConv, setMessagesByConv] = useState<Record<string, DirectMessage[]>>({});
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>(INITIAL_CALL_HISTORY);
  const [discoverRooms, setDiscoverRooms] = useState<DiscoverRoomItem[]>(INITIAL_DISCOVER_ROOMS);

  // Search and menus
  const [leftSearchOpen, setLeftSearchOpen] = useState(false);
  const [leftSearchQuery, setLeftSearchQuery] = useState('');
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [leftMenuOpen, setLeftMenuOpen] = useState(false);
  const [rightMenuOpen, setRightMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [composerPlusOpen, setComposerPlusOpen] = useState(false);
  const [activityPopoverOpen, setActivityPopoverOpen] = useState(false);
  const [statusPickerOpen, setStatusPickerOpen] = useState(false);
  const [customStatusDraft, setCustomStatusDraft] = useState('');

  // Composer & overlays
  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<{
    messageId: string;
    senderName: string;
    text: string;
  } | null>(null);
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);
  const [openMsgMenuId, setOpenMsgMenuId] = useState<string | null>(null);
  const [avatarMenuMsgId, setAvatarMenuMsgId] = useState<string | null>(null);
  const [inspectedUser, setInspectedUser] = useState<{
    name: string;
    initials: string;
    tone: MonogramTone;
    isOnline: boolean;
    subtitle?: string;
  } | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [cameraTarget, setCameraTarget] = useState<CameraLaunchTarget | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [createModalState, setCreateModalState] = useState<{
    open: boolean;
    defaultMode: 'dm' | 'room' | 'group';
  }>({ open: false, defaultMode: 'room' });
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [watchOpen, setWatchOpen] = useState<boolean>(initialWatchOpen);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [gamesInitialTab, setGamesInitialTab] = useState<'ttt' | 'rps' | 'chess'>('ttt');
  const [spaceTab, setSpaceTab] = useState<RoomSpaceTab>('queue');
  const [watchQueues, setWatchQueues] = useState<Record<string, WatchQueueItem[]>>({});
  const [checklists, setChecklists] = useState<Record<string, ChecklistItem[]>>(
    INITIAL_CHECKLIST_BY_ROOM
  );
  const [scoreboards, setScoreboards] = useState<Record<string, ScoreboardEntry[]>>(
    INITIAL_SCOREBOARD_BY_ROOM
  );
  const [lightboxState, setLightboxState] = useState<{
    items: MediaStackItem[];
    index: number;
  } | null>(null);
  const [activeCall, setActiveCall] = useState<{
    conversationId: string;
    name: string;
    initials: string;
    tone: MonogramTone;
    kind: CallKind;
    isGroup: boolean;
    isMinimized: boolean;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<{
    label: string;
    onClick: () => void;
  } | null>(null);
  const [pinnedMsgByConv, setPinnedMsgByConv] = useState<
    Record<string, { id: string; senderName: string; text: string } | null>
  >({});
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecSeconds, setVoiceRecSeconds] = useState(0);
  const [playingVoiceMsgId, setPlayingVoiceMsgId] = useState<string | null>(null);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const [heartBurstMsgId, setHeartBurstMsgId] = useState<string | null>(null);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
  const lastMsgTapRef = useRef<{ id: string; at: number }>({ id: '', at: 0 });
  const [liveNote, setLiveNote] = useState<LiveCircleNote | null>(() => readStoredLiveNote());
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteVibeId, setNoteVibeId] = useState('vibing');
  const [findFriendsOpen, setFindFriendsOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['Yes, let us do it', 'Maybe later']);
  const [pollVotes, setPollVotes] = useState<Record<string, number>>({});
  const [specialModalKind, setSpecialModalKind] = useState<SpecialFeatureKind | null>(null);
  const [loungeOpen, setLoungeOpen] = useState(false);
  const [studioFriend, setStudioFriend] = useState<UserProfileDocument | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [livePopup, setLivePopup] = useState<LivePopupPayload | null>(null);
  const [followRequests, setFollowRequests] = useState<FollowRequestItem[]>([]);

  useEffect(() => {
    if (!currentUserId) return;
    let active = true;
    void loadOrSeedFollowRequests(currentUserId).then((list) => {
      if (active) setFollowRequests(list);
    });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const pendingFollowCount = followRequests.filter((r) => r.status === 'pending').length;

  const triggerDemoOrLivePopup = useCallback(
    (kind: 'message' | 'voice' | 'video') => {
      const sampleConv = conversations[0];
      const sender = sampleConv?.name || 'YASH1';
      if (kind === 'message') {
        setLivePopup({
          id: `pop-${Date.now()}`,
          kind: 'message',
          senderName: sender,
          text: 'Hey! Free for a quick chat or game?',
          conversationId: sampleConv?.id,
        });
      } else if (kind === 'voice') {
        setLivePopup({
          id: `pop-${Date.now()}`,
          kind: 'voice',
          senderName: sender,
          text: 'Incoming voice call · Encrypted',
          conversationId: sampleConv?.id,
        });
      } else {
        setLivePopup({
          id: `pop-${Date.now()}`,
          kind: 'video',
          senderName: sender,
          text: 'Incoming video call · HD preview',
          conversationId: sampleConv?.id,
        });
      }
    },
    [conversations]
  );
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [discordActivity, setDiscordActivity] = useState<DiscordActivityState | null>(() =>
    readStoredDiscordActivity()
  );
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [voiceSpeed, setVoiceSpeed] = useState<1 | 1.5 | 2>(1);
  const [scheduledMsgs, setScheduledMsgs] = useState<
    { id: string; convId: string; text: string; sendAtMs: number }[]
  >([]);
  const [scheduleTickMs, setScheduleTickMs] = useState(() => Date.now());
  const [miniPlayer, setMiniPlayer] = useState<{
    kind: 'music' | 'watch';
    title: string;
    subtitle: string;
    muted: boolean;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const lastScrolledConvIdRef = useRef<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const voiceTimerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const filterBarRef = useRef<HTMLDivElement | null>(null);
  const filterBtnRefs = useRef<Partial<Record<ChatFilter, HTMLButtonElement | null>>>({});
  const [filterIndicator, setFilterIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    const bar = filterBarRef.current;
    const activeBtn = filterBtnRefs.current[activeFilter];
    if (!bar || !activeBtn) return;

    const measure = () => {
      const btn = filterBtnRefs.current[activeFilter];
      if (!btn) return;
      setFilterIndicator({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    ro.observe(activeBtn);
    return () => ro.disconnect();
  }, [activeFilter, dockTab]);

  const showToast = useCallback(
    (text: string, action?: { label: string; onClick: () => void }) => {
      setToast(text);
      setToastAction(action ?? null);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        setToastAction(null);
      }, action ? 4200 : 2400);
    },
    []
  );

  const handleConnectSpotify = useCallback(async () => {
    try {
      if (onConnectSpotify) {
        await onConnectSpotify();
      } else {
        await connectLiveSpotify();
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error));
    }
  }, [connectLiveSpotify, onConnectSpotify, showToast]);

  useEffect(() => {
    if (!currentUserId) {
      setConversations([]);
      setMessagesByConv({});
      setWatchQueues({});
      setActiveConvId('');
      return;
    }

    return subscribeToConversations(
      currentUserId,
      (nextConversations) => {
        setConversations(nextConversations);
        setActiveConvId((current) =>
          current && nextConversations.some((conversation) => conversation.id === current)
            ? current
            : ''
        );
      },
      (error) => showToast(`Could not load conversations: ${error.message}`)
    );
  }, [currentUserId, showToast]);

  useEffect(() => {
    if (!currentUserId || !activeConvId) {
      return;
    }

    return subscribeToMessages(
      activeConvId,
      currentUserId,
      (serverMessages) =>
        setMessagesByConv((current) => {
          const existing = current[activeConvId] ?? [];
          const serverIds = new Set(serverMessages.map((m) => m.id));
          // Keep optimistic/failed messages or local media/voice previews until confirmed by server
          const remainingOptimistic = existing.filter((localMsg) => {
            if (serverIds.has(localMsg.id)) return false;
            const isLocalPending =
              localMsg.id.startsWith('tmp-') &&
              (localMsg.deliveryState === 'sending' || localMsg.deliveryState === 'failed');
            const isLocalMedia =
              localMsg.id.startsWith('tmp-') &&
              Boolean(localMsg.media || localMsg.voiceDuration);
            if (!isLocalPending && !isLocalMedia) return false;
            // Reconcile against matching confirmed server message to prevent duplicates
            if (localMsg.text && !localMsg.media && !localMsg.voiceDuration) {
              const localTs = Date.parse(localMsg.timestamp) || 0;
              const matchedOnServer = serverMessages.some((sm) => {
                if (sm.isOutgoing !== localMsg.isOutgoing) return false;
                if (sm.text !== localMsg.text) return false;
                const serverTs = Date.parse(sm.timestamp) || localTs;
                return Math.abs(serverTs - localTs) < 60_000;
              });
              if (matchedOnServer) return false;
            }
            return true;
          });
          return {
            ...current,
            [activeConvId]:
              remainingOptimistic.length > 0
                ? [...serverMessages, ...remainingOptimistic]
                : serverMessages,
          };
        }),
      (error) => showToast(`Could not load messages: ${error.message}`)
    );
  }, [activeConvId, currentUserId, showToast]);

  useEffect(() => {
    if (!currentUserId || !activeConvId) return;
    return subscribeToQueue(
      activeConvId,
      (queue) =>
        setWatchQueues((current) => ({
          ...current,
          [activeConvId]: queue,
        })),
      (error) => showToast(`Could not load the watch queue: ${error.message}`)
    );
  }, [activeConvId, currentUserId, showToast]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (voiceTimerRef.current !== null) window.clearInterval(voiceTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    const closeMenus = () => {
      setLeftMenuOpen(false);
      setRightMenuOpen(false);
      setProfileMenuOpen(false);
      setComposerPlusOpen(false);
      setActivityPopoverOpen(false);
      setStatusPickerOpen(false);
      setReactionPickerMsgId(null);
      setOpenMsgMenuId(null);
      setAvatarMenuMsgId(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenus();
    };
    window.addEventListener('click', closeMenus);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('click', closeMenus);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Handle Android hardware back button / gesture cleanly without trapping the user
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    let handle: { remove: () => Promise<void> } | undefined;

    void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (cameraTarget) {
        setCameraTarget(null);
        return;
      }
      if (lightboxState) {
        setLightboxState(null);
        return;
      }
      if (activeStoryId) {
        setActiveStoryId(null);
        return;
      }
      if (passcodeModalState.open) {
        setPasscodeModalState((prev) => ({ ...prev, open: false }));
        return;
      }
      if (editProfileOpen) {
        setEditProfileOpen(false);
        return;
      }
      if (noteModalOpen) {
        setNoteModalOpen(false);
        return;
      }
      if (notificationsOpen) {
        setNotificationsOpen(false);
        return;
      }
      if (findFriendsOpen) {
        setFindFriendsOpen(false);
        return;
      }
      if (pollModalOpen) {
        setPollModalOpen(false);
        return;
      }
      if (specialModalKind) {
        setSpecialModalKind(null);
        return;
      }
      if (loungeOpen) {
        setLoungeOpen(false);
        return;
      }
      if (scheduleOpen) {
        setScheduleOpen(false);
        return;
      }
      if (activityModalOpen) {
        setActivityModalOpen(false);
        return;
      }
      if (createModalState.open) {
        setCreateModalState((prev) => ({ ...prev, open: false }));
        return;
      }
      if (watchOpen) {
        setWatchOpen(false);
        return;
      }
      if (gamesOpen) {
        setGamesOpen(false);
        return;
      }
      if (activeCall && !activeCall.isMinimized) {
        setActiveCall((prev) => (prev ? { ...prev, isMinimized: true } : null));
        return;
      }
      if (
        composerPlusOpen ||
        leftMenuOpen ||
        rightMenuOpen ||
        profileMenuOpen ||
        activityPopoverOpen ||
        statusPickerOpen ||
        reactionPickerMsgId ||
        openMsgMenuId ||
        avatarMenuMsgId
      ) {
        setComposerPlusOpen(false);
        setLeftMenuOpen(false);
        setRightMenuOpen(false);
        setProfileMenuOpen(false);
        setActivityPopoverOpen(false);
        setStatusPickerOpen(false);
        setReactionPickerMsgId(null);
        setOpenMsgMenuId(null);
        setAvatarMenuMsgId(null);
        return;
      }
      if (chatSearchOpen) {
        setChatSearchOpen(false);
        setChatSearchQuery('');
        return;
      }
      if (mobileScreen === 'profile') {
        setProfileDrawerOpen(false);
        navigateMobileScreen('chat');
        return;
      }
      if (mobileScreen === 'chat') {
        navigateMobileScreen('list');
        return;
      }
      if (canGoBack) {
        window.history.back();
      } else {
        void CapacitorApp.minimizeApp();
      }
    }).then((listener) => {
      if (active) handle = listener;
      else void listener.remove();
    }).catch(() => {
      // Ignore listener errors in restricted environments
    });

    return () => {
      active = false;
      void handle?.remove();
    };
  }, [
    activeCall,
    activeStoryId,
    activityModalOpen,
    activityPopoverOpen,
    avatarMenuMsgId,
    cameraTarget,
    chatSearchOpen,
    composerPlusOpen,
    createModalState.open,
    editProfileOpen,
    notificationsOpen,
    findFriendsOpen,
    gamesOpen,
    leftMenuOpen,
    lightboxState,
    loungeOpen,
    mobileScreen,
    navigateMobileScreen,
    noteModalOpen,
    openMsgMenuId,
    passcodeModalState.open,
    pollModalOpen,
    profileMenuOpen,
    reactionPickerMsgId,
    rightMenuOpen,
    scheduleOpen,
    specialModalKind,
    statusPickerOpen,
    watchOpen,
  ]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? EMPTY_CONVERSATION,
    [conversations, activeConvId]
  );
  const hasActiveConversation = Boolean(activeConversation.id);

  const isActiveChatLocked = lockedChatIds.includes(activeConversation.id);
  const showActiveChatLockOverlay = isActiveChatLocked && !unlockedChatIds[activeConversation.id];

  const activeMessages = useMemo(() => {
    const list = messagesByConv[activeConversation.id] ?? [];
    const q = chatSearchQuery.trim().toLowerCase();
    if (!chatSearchOpen || !q) return list;
    return list.filter(
      (m) =>
        (m.text ?? '').toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        (m.media?.caption ?? '').toLowerCase().includes(q)
    );
  }, [messagesByConv, activeConversation.id, chatSearchOpen, chatSearchQuery]);

  useEffect(() => {
    const convId = activeConversation.id;
    if (!convId) {
      lastScrolledConvIdRef.current = '';
      return;
    }
    const isConvSwitch = lastScrolledConvIdRef.current !== convId;
    const lastMsg = activeMessages[activeMessages.length - 1];
    const shouldScroll = isConvSwitch || isNearBottomRef.current || Boolean(lastMsg?.isOutgoing);
    if (!shouldScroll) return;

    const behavior: ScrollBehavior = isConvSwitch ? 'auto' : 'smooth';
    lastScrolledConvIdRef.current = convId;
    const rafId = window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeConversation.id, activeMessages.length]);

  // Keep latest message visible when Android soft keyboard opens
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const onResize = () => {
      if (isNearBottomRef.current && activeConversation.id) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
      }
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, [activeConversation.id]);

  const totalUnreadCount = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations]
  );

  const unreadDmCount = useMemo(
    () =>
      conversations.reduce(
        (sum, c) => (!c.isRoom && !c.isGroup ? sum + c.unreadCount : sum),
        0
      ),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const q = leftSearchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'favorites'
          ? conv.isFavorite
          : activeFilter === 'dms'
            ? !conv.isRoom && !conv.isGroup
            : activeFilter === 'rooms'
              ? conv.isRoom
              : activeFilter === 'groups'
                ? conv.isGroup && !conv.isRoom
                : Boolean(conv.isCommunity));
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        conv.name.toLowerCase().includes(q) ||
        conv.lastMessage.toLowerCase().includes(q) ||
        (conv.lastMessageSender ?? '').toLowerCase().includes(q)
      );
    });
  }, [conversations, activeFilter, leftSearchQuery]);

  const dmConversations = useMemo(
    () => filteredConversations.filter((c) => !c.isRoom && !c.isGroup),
    [filteredConversations]
  );

  const roomAndGroupConversations = useMemo(
    () => filteredConversations.filter((c) => c.isRoom || c.isGroup),
    [filteredConversations]
  );

  const activeStory = useMemo(
    () => (activeStoryId ? stories.find((s) => s.id === activeStoryId) ?? null : null),
    [stories, activeStoryId]
  );

  // Handlers
  const handleSelectConversation = (convId: string) => {
    if (!conversations.some((conversation) => conversation.id === convId)) return;
    setActiveConvId(convId);
    setUnlockedChatIds({});
    navigateMobileScreen('chat');
    setChatSearchOpen(false);
    setChatSearchQuery('');
    setActivityPopoverOpen(false);
    setAvatarMenuMsgId(null);
    setInspectedUser(null);
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
    );
  };

  const handleOpenProfile = (subject: 'me' | 'room') => {
    setInspectedUser(null);
    setProfileSubject(subject);
    setProfileDrawerOpen(true);
    setRightPanelTab('profile');
    navigateMobileScreen('profile');
  };

  const handleOpenUserProfile = (person: {
    name: string;
    initials?: string;
    tone?: MonogramTone;
    isOnline?: boolean;
    subtitle?: string;
  }) => {
    const existingDm = conversations.find(
      (c) => !c.isRoom && !c.isGroup && c.name.toLowerCase() === person.name.toLowerCase()
    );
    setInspectedUser({
      name: person.name,
      initials: person.initials ?? getMonogramInitials(person.name),
      tone: person.tone ?? existingDm?.tone ?? 'slate',
      isOnline: person.isOnline ?? existingDm?.isOnline ?? false,
      subtitle:
        person.subtitle ??
        existingDm?.memberListSubtitle ??
        `@${person.name.toLowerCase().replace(/[^a-z0-9_]/g, '')}`,
    });
    setAvatarMenuMsgId(null);
    setProfileSubject('room');
    setProfileDrawerOpen(true);
    setRightPanelTab('profile');
    navigateMobileScreen('profile');
  };

  const handleOpenDirectMessage = (person: {
    name: string;
    initials?: string;
    tone?: MonogramTone;
    isOnline?: boolean;
  }) => {
    const cleanName = person.name.trim();
    if (!cleanName) return;
    const existing = conversations.find(
      (c) => !c.isRoom && !c.isGroup && c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) {
      setDockTab('chats');
      handleSelectConversation(existing.id);
      return;
    }
    setDockTab('chats');
    setAvatarMenuMsgId(null);
    setInspectedUser(null);
    void handleCreateChat({
      name: cleanName,
      isRoom: false,
      isGroup: false,
      category: 'dms',
    });
  };

  const handleMarkAllRead = () => {
    setConversations((prev) => prev.map((c) => ({ ...c, unreadCount: 0, lastMessageRead: true })));
    showToast('All chats marked as read');
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(MERIDIAN_INVITE_CODE);
    } catch {
      // Clipboard may be restricted in sandboxed iframes
    }
    setInviteCopied(true);
    showToast(`Copied ${MERIDIAN_INVITE_CODE}`);
    window.setTimeout(() => setInviteCopied(false), 1800);
  };

  const handleToggleSounds = () => {
    setSoundsEnabled((prev) => {
      const next = !prev;
      persistSoundsEnabled(next);
      if (next) {
        playNotificationSound(true);
      }
      showToast(`App sounds ${next ? 'On' : 'Off'}`);
      return next;
    });
  };

  const handleToggleLockChat = () => {
    const convId = activeConversation.id;
    if (!isActiveChatLocked) {
      if (hasStoredPasscode()) {
        setLockedChatIds((prev) => {
          const next = prev.includes(convId) ? prev : [...prev, convId];
          persistLockedChatIds(next);
          return next;
        });
        setUnlockedChatIds((prev) => {
          const copy = { ...prev };
          delete copy[convId];
          return copy;
        });
        showToast('Chat locked');
      } else {
        setPasscodeModalState({ open: true, mode: 'setup', targetConvId: convId });
      }
      return;
    }
    setPasscodeModalState({ open: true, mode: 'verify-disable', targetConvId: convId });
  };

  const handleOpenChangePasscode = () => {
    setPasscodeModalState({ open: true, mode: 'change' });
  };

  const appendOutgoingMessage = useCallback(
    (
      convId: string,
      partial: Partial<Pick<
        DirectMessage,
        'text' | 'media' | 'voiceDuration' | 'replyTo' | 'senderName' | 'isAiCoHost' | 'aiPrompt'
      >>,
      previewText: string
    ) => {
      if (!convId) return;
      const time = nowISO();
      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const shouldSyncToServer = Boolean(
        onSendMessage && partial.text?.trim() && !partial.media && !partial.voiceDuration
      );
      const isOutgoing = !partial.isAiCoHost;
      const newMsg: DirectMessage = {
        id: tempId,
        clientTempId: tempId,
        conversationId: convId,
        senderId: currentUserId || profile.id,
        timestamp: time,
        read: false,
        deliveryState: isOutgoing ? (shouldSyncToServer ? 'sending' : 'sent') : undefined,
        ...partial,
        senderName: (partial.senderName ?? profile.displayName) || 'You',
        isOutgoing,
      };
      setMessagesByConv((prev) => ({
        ...prev,
        [convId]: [...(prev[convId] ?? []), newMsg],
      }));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                lastMessageSender: currentUserId || profile.id,
                lastMessage: previewText,
                lastMessageOutgoing: isOutgoing,
                lastMessageRead: false,
                timeLabel: time,
                unreadCount: 0,
              }
            : c
        )
      );
      if (shouldSyncToServer && onSendMessage && partial.text) {
        void Promise.resolve(
          onSendMessage({
            conversationId: convId,
            text: partial.text,
            senderName: newMsg.senderName,
            replyTo: partial.replyTo,
            isAiCoHost: partial.isAiCoHost,
            aiPrompt: partial.aiPrompt,
          })
        )
          .then((serverId) => {
            setMessagesByConv((prev) => {
              const list = prev[convId];
              if (!list) return prev;
              const nextServerId = typeof serverId === 'string' && serverId ? serverId : null;
              // If snapshot already delivered the server doc, drop the temp duplicate
              if (nextServerId && list.some((m) => m.id === nextServerId)) {
                return { ...prev, [convId]: list.filter((m) => m.id !== tempId) };
              }
              return {
                ...prev,
                [convId]: list.map((m) =>
                  m.id === tempId
                    ? {
                        ...m,
                        id: nextServerId ?? m.id,
                        deliveryState: isOutgoing ? 'sent' : m.deliveryState,
                      }
                    : m
                ),
              };
            });
          })
          .catch((error: unknown) => {
            setMessagesByConv((prev) => {
              const list = prev[convId];
              if (!list) return prev;
              return {
                ...prev,
                [convId]: list.map((m) =>
                  m.id === tempId ? { ...m, deliveryState: 'failed' } : m
                ),
              };
            });
            showToast(
              `Message not sent: ${error instanceof Error ? error.message : 'Tap Retry to send again.'}`
            );
          });
      }
    },
    [currentUserId, onSendMessage, profile.displayName, profile.id, showToast]
  );

  // Auto-send scheduled messages the second their countdown hits zero (#6)
  useEffect(() => {
    if (scheduledMsgs.length === 0) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setScheduleTickMs(now);
      const due = scheduledMsgs.filter((item) => now >= item.sendAtMs);
      if (due.length > 0) {
        setScheduledMsgs((prev) => prev.filter((item) => now < item.sendAtMs));
        for (const item of due) {
          appendOutgoingMessage(item.convId, { text: item.text }, item.text);
        }
        showToast(due.length === 1 ? 'Scheduled message sent!' : `${due.length} scheduled messages sent!`);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [appendOutgoingMessage, scheduledMsgs, showToast]);

  const handleRetryMessage = useCallback(
    (msg: DirectMessage) => {
      if (!onSendMessage || !msg.text?.trim()) return;
      const convId = msg.conversationId || activeConversation.id;
      if (!convId) return;
      triggerHaptic(8);
      setMessagesByConv((prev) => ({
        ...prev,
        [convId]: (prev[convId] ?? []).map((m) =>
          m.id === msg.id ? { ...m, deliveryState: 'sending' } : m
        ),
      }));
      void Promise.resolve(
        onSendMessage({
          conversationId: convId,
          text: msg.text,
          senderName: msg.senderName,
          replyTo: msg.replyTo,
          isAiCoHost: msg.isAiCoHost,
          aiPrompt: msg.aiPrompt,
        })
      )
        .then((serverId) => {
          setMessagesByConv((prev) => {
            const list = prev[convId] ?? [];
            const nextServerId = typeof serverId === 'string' && serverId ? serverId : null;
            if (nextServerId && list.some((m) => m.id === nextServerId)) {
              return { ...prev, [convId]: list.filter((m) => m.id !== msg.id) };
            }
            return {
              ...prev,
              [convId]: list.map((m) =>
                m.id === msg.id
                  ? { ...m, id: nextServerId ?? m.id, deliveryState: 'sent' }
                  : m
              ),
            };
          });
        })
        .catch((error: unknown) => {
          setMessagesByConv((prev) => ({
            ...prev,
            [convId]: (prev[convId] ?? []).map((m) =>
              m.id === msg.id ? { ...m, deliveryState: 'failed' } : m
            ),
          }));
          showToast(
            `Retry failed: ${error instanceof Error ? error.message : 'Check connection and try again.'}`
          );
        });
    },
    [activeConversation.id, onSendMessage, showToast]
  );

  const handleSendText = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !hasActiveConversation) return;
    const convId = activeConversation.id;
    const convName = activeConversation.name;
    const recentSnapshot = messagesByConv[convId] ?? [];
    triggerHaptic(10);
    appendOutgoingMessage(
      convId,
      {
        text: trimmed,
        replyTo: replyingTo
          ? { senderName: replyingTo.senderName, text: replyingTo.text }
          : undefined,
      },
      trimmed
    );
    setDraft('');
    setReplyingTo(null);

    if (/@meridian\b/i.test(trimmed)) {
      const promptText = trimmed.replace(/@meridian\b/i, '').trim() || 'summarize missed messages';
      void Promise.resolve(
        onAskMeridian
          ? onAskMeridian(promptText, {
              conversationId: convId,
              roomName: convName,
              recentMessages: recentSnapshot,
            })
          : buildMeridianCoHostReply(promptText, convName, recentSnapshot)
      ).then((replyText) => {
        appendOutgoingMessage(
          convId,
          {
            text: replyText,
            senderName: 'Meridian Co-Host',
            isAiCoHost: true,
            aiPrompt: promptText,
          },
          replyText
        );
        playNotificationSound();
      });
      return;
    }

  };

  const handleAcceptGameInvite = (msgId: string, gameId: 'ttt' | 'rps') => {
    triggerHaptic(10);
    setMessagesByConv((prev) => {
      const list = prev[activeConversation.id] ?? [];
      return {
        ...prev,
        [activeConversation.id]: list.map((m) =>
          m.id === msgId && m.gameInvite
            ? { ...m, gameInvite: { ...m.gameInvite, accepted: true } }
            : m
        ),
      };
    });
    setGamesInitialTab(gameId);
    setGamesOpen(true);
  };

  const handleRecordGameResult = (outcome: 'win' | 'lose' | 'draw') => {
    if (outcome === 'win') triggerHaptic(10);
    if (outcome === 'draw') return;
    const convId = activeConversation.id;
    setScoreboards((prev) => {
      const base =
        prev[convId] ?? [
          { id: 'sb-you', name: 'You', initials: profile.initials, wins: 0, losses: 0 },
          { id: 'sb-room', name: activeConversation.name, initials: activeConversation.initials, wins: 0, losses: 0 },
        ];
      return {
        ...prev,
        [convId]: base.map((entry) => {
          if (entry.id === 'sb-you') {
            return outcome === 'win'
              ? { ...entry, wins: entry.wins + 1 }
              : { ...entry, losses: entry.losses + 1 };
          }
          if (entry === base.find((e) => e.id !== 'sb-you')) {
            return outcome === 'lose'
              ? { ...entry, wins: entry.wins + 1 }
              : { ...entry, losses: entry.losses + 1 };
          }
          return entry;
        }),
      };
    });
  };

  const handleOpenRoomSpace = (tab: RoomSpaceTab) => {
    setSpaceTab(tab);
    handleOpenProfile('room');
  };

  const handleAddQueueItem = async (title: string, url: string) => {
    const convId = activeConversation.id;
    if (!convId) return;
    const item = {
      title,
      url,
      addedBy: profile.displayName || 'You',
    };
    try {
      if (onAddQueueItem) {
        await onAddQueueItem(convId, item);
      } else {
        setWatchQueues((prev) => ({
          ...prev,
          [convId]: [
            ...(prev[convId] ?? []),
            { id: `wq-${Date.now()}`, ...item, timestamp: nowISO() },
          ],
        }));
      }
      showToast(`Added "${title}" to queue`);
      playNotificationSound();
    } catch (error) {
      showToast(
        `Could not add queue item: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
    }
  };

  const handleMoveQueueItem = async (id: string, dir: -1 | 1) => {
    const convId = activeConversation.id;
    const list = [...(watchQueues[convId] ?? [])];
    const idx = list.findIndex((item) => item.id === id);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
    [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
    try {
      if (onReorderQueue) {
        await onReorderQueue(convId, list.map((item) => item.id));
      } else {
        setWatchQueues((prev) => ({ ...prev, [convId]: list }));
      }
    } catch (error) {
      showToast(
        `Could not reorder queue: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
    }
  };

  const handleRemoveQueueItem = async (id: string) => {
    const convId = activeConversation.id;
    try {
      if (onRemoveQueueItem) {
        await onRemoveQueueItem(convId, id);
      } else {
        setWatchQueues((prev) => ({
          ...prev,
          [convId]: (prev[convId] ?? []).filter((item) => item.id !== id),
        }));
      }
    } catch (error) {
      showToast(
        `Could not remove queue item: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
    }
  };

  const handleAddChecklistItem = (text: string) => {
    const convId = activeConversation.id;
    if (!convId) return;
    setChecklists((prev) => ({
      ...prev,
      [convId]: [
        ...(prev[convId] ?? []),
        { id: `ck-${Date.now()}`, text, done: false, addedBy: profile.displayName },
      ],
    }));
  };

  const handleToggleChecklistItem = (id: string) => {
    const convId = activeConversation.id;
    triggerHaptic(8);
    setChecklists((prev) => ({
      ...prev,
      [convId]: (prev[convId] ?? []).map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    }));
  };

  const handleRemoveChecklistItem = (id: string) => {
    const convId = activeConversation.id;
    setChecklists((prev) => ({
      ...prev,
      [convId]: (prev[convId] ?? []).filter((i) => i.id !== id),
    }));
  };

  const handleToggleMuteActive = () => {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversation.id ? { ...c, isMuted: !c.isMuted } : c))
    );
    showToast(
      !activeConversation.isMuted
        ? `Muted ${activeConversation.name}`
        : `Unmuted ${activeConversation.name}`
    );
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    showToast('Message copied');
  };

  const handleTogglePinMessage = (msg: DirectMessage) => {
    const convId = activeConversation.id;
    const current = pinnedMsgByConv[convId];
    if (current?.id === msg.id) {
      setPinnedMsgByConv((prev) => ({ ...prev, [convId]: null }));
      showToast('Message unpinned');
      return;
    }
    const text = msg.text ?? msg.media?.caption ?? (msg.voiceDuration ? `Voice note (${msg.voiceDuration})` : 'Pinned item');
    setPinnedMsgByConv((prev) => ({
      ...prev,
      [convId]: { id: msg.id, senderName: msg.isOutgoing ? 'You' : msg.senderName, text },
    }));
    triggerHaptic(8);
    showToast('Message pinned to room');
  };

  const getMessagePreviewSummary = (msg?: DirectMessage | null): string => {
    if (!msg) return 'No messages yet';
    if (msg.text?.trim()) return msg.text.trim();
    if (msg.media?.caption?.trim()) return msg.media.caption.trim();
    if (msg.media) return msg.media.mediaType === 'video' ? 'Video' : 'Photo';
    if (msg.voiceDuration) return `Voice note (${msg.voiceDuration})`;
    if (msg.gameInvite) return `${msg.gameInvite.gameName} invite`;
    if (msg.richCards && msg.richCards.length > 0) return msg.richCards[0].title;
    return 'Message';
  };

  const handleStartEditMessage = (msg: DirectMessage) => {
    setOpenMsgMenuId(null);
    setReactionPickerMsgId(null);
    setEditingMessageId(msg.id);
    setEditingDraft(msg.text ?? msg.media?.caption ?? '');
  };

  const handleCancelEditMessage = () => {
    setEditingMessageId(null);
    setEditingDraft('');
  };

  const handleSaveEditMessage = (msg: DirectMessage) => {
    const nextText = editingDraft.trim();
    if (!nextText) return;
    const convId = msg.conversationId || activeConversation.id;
    const existingList = messagesByConv[convId] ?? [];
    const isLastMessage =
      existingList.length > 0 && existingList[existingList.length - 1]?.id === msg.id;

    setMessagesByConv((prev) => ({
      ...prev,
      [convId]: (prev[convId] ?? []).map((item) =>
        item.id === msg.id
          ? {
              ...item,
              text: nextText,
              edited: true,
              media: item.media ? { ...item.media, caption: nextText } : item.media,
            }
          : item
      ),
    }));

    if (isLastMessage) {
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, lastMessage: nextText } : c))
      );
    }

    setPinnedMsgByConv((prev) => {
      const pinned = prev[convId];
      if (pinned?.id !== msg.id) return prev;
      return { ...prev, [convId]: { ...pinned, text: nextText } };
    });

    onEditMessage?.({ conversationId: convId, messageId: msg.id, text: nextText });
    setEditingMessageId(null);
    setEditingDraft('');
    showToast('Message updated');
  };

  const handleDeleteMessage = (msg: DirectMessage) => {
    const convId = msg.conversationId || activeConversation.id;
    const currentList = messagesByConv[convId] ?? [];
    const msgIndex = currentList.findIndex((item) => item.id === msg.id);
    if (msgIndex < 0) return;

    setOpenMsgMenuId(null);
    setReactionPickerMsgId(null);
    if (editingMessageId === msg.id) {
      setEditingMessageId(null);
      setEditingDraft('');
    }

    const remaining = currentList.filter((item) => item.id !== msg.id);
    const nextLastMsg = remaining[remaining.length - 1];
    const previousPinned = pinnedMsgByConv[convId] ?? null;

    setMessagesByConv((prev) => ({
      ...prev,
      [convId]: remaining,
    }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              lastMessage: getMessagePreviewSummary(nextLastMsg),
              lastMessageSender:
                nextLastMsg && !nextLastMsg.isOutgoing ? nextLastMsg.senderName : undefined,
              lastMessageOutgoing: nextLastMsg ? nextLastMsg.isOutgoing : c.lastMessageOutgoing,
            }
          : c
      )
    );

    if (previousPinned?.id === msg.id) {
      setPinnedMsgByConv((prev) => ({ ...prev, [convId]: null }));
    }

    onDeleteMessage?.({ conversationId: convId, messageId: msg.id });

    showToast('Message deleted', {
      label: 'Undo',
      onClick: () => {
        setMessagesByConv((prev) => {
          const list = prev[convId] ?? [];
          if (list.some((item) => item.id === msg.id)) return prev;
          const restored = [...list];
          restored.splice(Math.min(msgIndex, restored.length), 0, msg);
          const latest = restored[restored.length - 1];
          setConversations((convs) =>
            convs.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    lastMessage: getMessagePreviewSummary(latest),
                    lastMessageSender:
                      latest && !latest.isOutgoing ? latest.senderName : undefined,
                    lastMessageOutgoing: latest ? latest.isOutgoing : c.lastMessageOutgoing,
                  }
                : c
            )
          );
          return { ...prev, [convId]: restored };
        });
        if (previousPinned?.id === msg.id) {
          setPinnedMsgByConv((prev) => ({ ...prev, [convId]: previousPinned }));
        }
        setToast(null);
        setToastAction(null);
      },
    });
  };

  const formatSeconds = (total: number) => {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleStartVoiceRecord = async () => {
    setVoiceRecSeconds(0);
    setIsRecordingVoice(true);
    voiceChunksRef.current = [];
    if (voiceTimerRef.current !== null) window.clearInterval(voiceTimerRef.current);
    voiceTimerRef.current = window.setInterval(() => {
      setVoiceRecSeconds((s) => s + 1);
    }, 1000);
    triggerHaptic(10);

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (typeof MediaRecorder !== 'undefined') {
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
          };
          recorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
          };
          recorder.start();
        } else {
          stream.getTracks().forEach((t) => t.stop());
        }
      }
    } catch {
      // Fallback cleanly to timer-based voice note preview when mic is denied/unavailable
    }
  };

  const handleCancelVoiceRecord = () => {
    if (voiceTimerRef.current !== null) {
      window.clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    voiceChunksRef.current = [];
    setIsRecordingVoice(false);
    setVoiceRecSeconds(0);
  };

  const handleSendVoiceRecord = () => {
    const durationLabel = formatSeconds(Math.max(1, voiceRecSeconds));
    const convId = activeConversation.id;
    const recorder = mediaRecorderRef.current;
    const collectedChunks = [...voiceChunksRef.current];
    if (voiceTimerRef.current !== null) {
      window.clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    mediaRecorderRef.current = null;
    voiceChunksRef.current = [];
    setIsRecordingVoice(false);
    setVoiceRecSeconds(0);

    triggerHaptic(10);
    appendOutgoingMessage(
      convId,
      { voiceDuration: durationLabel },
      `Voice note (${durationLabel})`
    );
    showToast('Voice note sent');

    if (recorder && recorder.state !== 'inactive') {
      const mimeType = recorder.mimeType || 'audio/webm';
      const existingOnData = recorder.ondataavailable;
      recorder.ondataavailable = (ev) => {
        existingOnData?.call(recorder, ev);
        if (ev.data && ev.data.size > 0) collectedChunks.push(ev.data);
      };
      recorder.onstop = () => {
        const finalBlob =
          collectedChunks.length > 0 ? new Blob(collectedChunks, { type: mimeType }) : null;
        void Promise.resolve(
          onSendVoiceNote?.({ conversationId: convId, blob: finalBlob, durationLabel })
        ).catch((err: unknown) => {
          showToast(
            `Voice note upload failed: ${err instanceof Error ? err.message : 'Please retry.'}`
          );
        });
      };
      recorder.stop();
      return;
    }

    const blob =
      collectedChunks.length > 0 ? new Blob(collectedChunks, { type: 'audio/webm' }) : null;
    void Promise.resolve(
      onSendVoiceNote?.({ conversationId: convId, blob, durationLabel })
    ).catch((err: unknown) => {
      showToast(
        `Voice note upload failed: ${err instanceof Error ? err.message : 'Please retry.'}`
      );
    });
  };

  const handleSaveLiveNote = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = noteDraft.trim().slice(0, 60);
    if (!trimmed) return;
    const vibe = LIVE_NOTE_VIBES.find((v) => v.id === noteVibeId) ?? LIVE_NOTE_VIBES[0];
    const next: LiveCircleNote = {
      emoji: vibe.emoji,
      label: vibe.label,
      text: trimmed,
      updatedAt: nowISO(),
      glow: vibe.glow,
    };
    setLiveNote(next);
    try {
      window.localStorage.setItem(LIVE_NOTE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage restrictions
    }
    setNoteModalOpen(false);
    triggerHaptic(10);
    showToast('Live note posted for 24h');
  };

  const handleClearLiveNote = () => {
    setLiveNote(null);
    setNoteDraft('');
    try {
      window.localStorage.removeItem(LIVE_NOTE_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    setNoteModalOpen(false);
    showToast('Live note cleared');
  };

  const handleMessageDoubleTap = (msgId: string) => {
    const now = Date.now();
    if (lastMsgTapRef.current.id === msgId && now - lastMsgTapRef.current.at < 290) {
      lastMsgTapRef.current = { id: '', at: 0 };
      setHeartBurstMsgId(msgId);
      setHeartBurstKey((k) => k + 1);
      handleToggleReaction(msgId, '❤️');
      window.setTimeout(() => {
        setHeartBurstMsgId((cur) => (cur === msgId ? null : cur));
      }, 780);
    } else {
      lastMsgTapRef.current = { id: msgId, at: now };
    }
  };

  const handleToggleReaction = (msgId: string, emoji: string) => {
    triggerHaptic(10);
    setMessagesByConv((prev) => {
      const convMsgs = prev[activeConversation.id] ?? [];
      return {
        ...prev,
        [activeConversation.id]: convMsgs.map((msg) => {
          if (msg.id !== msgId) return msg;
          const existing = msg.reactions ?? [];
          const found = existing.find((r) => r.emoji === emoji);
          if (!found) {
            return {
              ...msg,
              reactions: [...existing, { emoji, count: 1, reacted: true }],
            };
          }
          const nextReacted = !found.reacted;
          const nextCount = nextReacted ? found.count + 1 : Math.max(0, found.count - 1);
          return {
            ...msg,
            reactions:
              nextCount === 0
                ? existing.filter((r) => r.emoji !== emoji)
                : existing.map((r) =>
                    r.emoji === emoji ? { ...r, reacted: nextReacted, count: nextCount } : r
                  ),
          };
        }),
      };
    });
    if (onToggleReaction) {
      void Promise.resolve(onToggleReaction(activeConversation.id, msgId, emoji)).catch(
        (error: unknown) =>
          showToast(
            `Could not save reaction: ${error instanceof Error ? error.message : 'Please try again.'}`
          )
      );
    }
    setReactionPickerMsgId(null);
  };

  const handleCameraConfirm = (result: LiveCameraResult) => {
    // Web Crypto-ready E2EE envelope attached alongside optimistic media preview
    const target = cameraTarget ?? 'chat';
    const encrypted = createEncryptedEnvelope(
      `${result.mediaType}:${result.caption ?? ''}:${result.file?.size ?? 0}`,
      activeConversation.id
    );
    void Promise.resolve(
      onSendMedia?.({
        conversationId: activeConversation.id,
        file: result.file,
        dataUrl: result.dataUrl,
        mediaType: result.mediaType,
        caption: result.caption,
        target,
        saveToHighlights: result.saveToHighlights,
        encrypted,
      })
    ).catch((error: unknown) => {
      showToast(
        `Upload failed: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
    });
    triggerHaptic(10);

    if (target === 'story') {
      const newSlide = {
        id: `me-slide-${Date.now()}`,
        mediaType: result.mediaType,
        mediaUrl: result.dataUrl,
        gradient: 'linear-gradient(145deg, #2B343B 0%, #1B1E23 58%, #525E66 145%)',
        initials: profile.initials,
        caption: result.caption,
        filter: result.filter,
        timestamp: nowISO(),
      };
      setStories((prev) => {
        const hasMe = prev.some((s) => s.isMe);
        if (hasMe) {
          return prev.map((s) =>
            s.isMe
              ? {
                  ...s,
                  viewed: false,
                  slides: [...s.slides, newSlide],
                }
              : s
          );
        }
        return [
          {
            id: 'me-story',
            name: profile.displayName || profile.name || 'You',
            initials: profile.initials || 'YO',
            tone: profile.tone,
            cardGradient: 'linear-gradient(145deg, #2B343B 0%, #1B1E23 58%, #525E66 145%)',
            isMe: true,
            viewed: false,
            slides: [newSlide],
          },
          ...prev,
        ];
      });
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const rawArchive = window.localStorage.getItem('meridian_story_archive_v1');
          const archive = rawArchive ? (JSON.parse(rawArchive) as unknown[]) : [];
          const nextArchive = [newSlide, ...(Array.isArray(archive) ? archive : [])].slice(0, 20);
          window.localStorage.setItem('meridian_story_archive_v1', JSON.stringify(nextArchive));
        }
      } catch {
        // Ignore storage limits
      }
      setStoryJustPublished(true);
      window.setTimeout(() => setStoryJustPublished(false), 2200);
      showToast('Story published · Saved to archive');
    } else {
      appendOutgoingMessage(
        activeConversation.id,
        {
          text: result.caption || undefined,
          media: {
            url: result.dataUrl,
            mediaType: result.mediaType,
            filter: result.filter,
            caption: result.caption,
            saveToHighlights: result.saveToHighlights,
          },
        },
        result.caption ||
          (result.saveToHighlights ? 'Saved highlight' : result.mediaType === 'video' ? 'Sent a video' : 'Sent a merisnap')
      );
      showToast(
        result.saveToHighlights
          ? 'Saved to Room Highlights'
          : result.mediaType === 'video'
            ? 'Video sent'
            : '24h merisnap sent'
      );
    }
    setCameraTarget(null);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const maxBytes = isVideo ? 100 * 1024 * 1024 : 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      showToast(isVideo ? 'Video must be under 100 MB' : 'Photo must be under 25 MB');
      return;
    }
    const encrypted = createEncryptedEnvelope(`${file.name}:${file.size}`, activeConversation.id);
    void Promise.resolve(
      onSendMedia?.({
        conversationId: activeConversation.id,
        file,
        mediaType: isVideo ? 'video' : 'image',
        target: 'chat',
        encrypted,
      })
    ).catch((error: unknown) => {
      showToast(
        `Upload failed: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
    });
    const url = URL.createObjectURL(file);
    appendOutgoingMessage(
      activeConversation.id,
      { media: { url, mediaType: isVideo ? 'video' : 'image' } },
      isVideo ? 'Sent a video' : 'Sent a photo'
    );
  };

  const handleAvatarSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!rawUrl) return;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        const finalUrl = ctx
          ? (ctx.drawImage(img, 0, 0, targetW, targetH), canvas.toDataURL('image/jpeg', 0.86))
          : rawUrl;
        setUserAvatarUrl(finalUrl);
        persistProfileAvatar(finalUrl);
        showToast('Profile picture updated');
      };
      img.onerror = () => {
        setUserAvatarUrl(rawUrl);
        persistProfileAvatar(rawUrl);
        showToast('Profile picture updated');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleStoryClick = (story: StoryUser) => {
    if (story.isMe && story.slides.length === 0) {
      setCameraTarget('story');
      return;
    }
    setActiveStoryId(story.id);
    setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, viewed: true } : s)));
  };

  const handleStoryReply = (story: StoryUser, text: string) => {
    const matchingConv = conversations.find((c) =>
      c.name.toLowerCase().includes(story.name.toLowerCase())
    );
    const targetId = matchingConv?.id ?? activeConversation.id;
    appendOutgoingMessage(targetId, { text: `Replied to merisnap: ${text}` }, text);
    showToast(`Replied to ${story.name}`);
  };

  const handleStartCall = (conv: ConversationItem, kind: CallKind) => {
    if (!conv.id) return;
    onStartCall?.({ conversationId: conv.id, kind });
    setActiveCall({
      conversationId: conv.id,
      name: conv.name,
      initials: conv.initials,
      tone: conv.tone,
      kind,
      isGroup: conv.isGroup,
      isMinimized: false,
    });
    setCallHistory((prev) => [
      {
        id: `call-${Date.now()}`,
        conversationId: conv.id,
        name: conv.name,
        initials: conv.initials,
        tone: conv.tone,
        kind,
        direction: 'outgoing',
        timeLabel: nowISO(),
        duration: 'In call',
      },
      ...prev,
    ]);
  };

  const handleCreateChat = async (payload: {
    name: string;
    isRoom: boolean;
    isGroup: boolean;
    category: Exclude<ChatFilter, 'all'>;
    memberHandles?: string[];
  }) => {
    try {
      if (!onCreateConversation) throw new Error('Conversation storage is unavailable.');
      const conversation = await onCreateConversation(payload);
      setConversations((prev) => [
        conversation,
        ...prev.filter((item) => item.id !== conversation.id),
      ]);
      setMessagesByConv((prev) => ({
        ...prev,
        [conversation.id]: prev[conversation.id] ?? [],
      }));
      setActiveConvId(conversation.id);
      setDockTab('chats');
      navigateMobileScreen('chat');
      showToast(
        payload.isRoom || payload.isGroup
          ? `Created ${conversation.name}`
          : `Opened DM with ${conversation.name}`
      );
    } catch (error) {
      showToast(
        `Could not create conversation: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
    }
  };

  const handleCycleNotification = () => {
    const order: NotificationPref[] = ['all', 'mentions', 'muted'];
    const next = order[(order.indexOf(profile.notificationPref) + 1) % order.length];
    setProfile((prev) => ({ ...prev, notificationPref: next }));
    showToast(`Notifications: ${next}`);
  };

  const handleJoinDiscoverRoom = (room: DiscoverRoomItem) => {
    setDiscoverRooms((prev) =>
      prev.map((r) => (r.id === room.id ? { ...r, joined: true } : r))
    );
    const existing = conversations.find((c) => c.name === room.name);
    if (existing) {
      handleSelectConversation(existing.id);
      setDockTab('chats');
    } else {
      handleCreateChat({ name: room.name, isRoom: true, isGroup: true, category: 'rooms' });
    }
  };

  const handleJoinActivity = (activity: PresenceActivity, sourceConv: ConversationItem) => {
    setActivityPopoverOpen(false);
    if (activity.type === 'watching') {
      setMiniPlayer({
        kind: 'watch',
        title: activity.label,
        subtitle: activity.detail ?? `Watching with ${sourceConv.name}`,
        muted: false,
      });
      setWatchOpen(true);
      return;
    }
    if (activity.type === 'playing') {
      setGamesOpen(true);
      return;
    }
    if (activity.type === 'voice') {
      const targetConv =
        conversations.find((c) => c.id === activity.roomId) ?? sourceConv;
      handleStartCall(targetConv, 'voice');
      return;
    }
    if (activity.type === 'listening') {
      setProfile((prev) => ({
        ...prev,
        activity: {
          ...activity,
          detail: activity.detail ?? `Synced with ${sourceConv.name}`,
          elapsed: activity.elapsed ?? '00:01',
        },
      }));
      setMiniPlayer({
        kind: 'music',
        title: activity.label,
        subtitle: activity.detail ?? `Synced with ${sourceConv.name}`,
        muted: false,
      });
      showToast(`Listening along . ${activity.label}`);
      return;
    }
    showToast(activity.label);
  };

  const handleSetSelfActivity = (nextActivity?: PresenceActivity) => {
    setProfile((prev) => ({ ...prev, activity: nextActivity }));
    setStatusPickerOpen(false);
    setCustomStatusDraft('');
    showToast(nextActivity ? `Status: ${nextActivity.label}` : 'Status cleared');
  };

  const handleSubmitCustomStatus = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customStatusDraft.trim();
    if (!cleaned) return;
    handleSetSelfActivity({
      type: 'custom',
      label: cleaned,
    });
  };

  const isViewingUserProfile = profileSubject === 'room' && inspectedUser !== null;
  const isDmActive = !activeConversation.isRoom && !activeConversation.isGroup;
  const drawerInitials = isViewingUserProfile
    ? inspectedUser.initials
    : profileSubject === 'room'
      ? activeConversation.initials
      : profile.initials;
  const drawerTone = isViewingUserProfile
    ? inspectedUser.tone
    : profileSubject === 'room'
      ? activeConversation.tone
      : profile.tone;
  const drawerTitle = isViewingUserProfile
    ? inspectedUser.name
    : profileSubject === 'room'
      ? activeConversation.name
      : profile.displayName;
  const selfHandleSlug = (() => {
    return profile.handle.trim().replace(/^@+/, '');
  })();
  const drawerSubtitle = isViewingUserProfile
    ? inspectedUser.subtitle
    : profileSubject === 'room'
      ? activeConversation.memberListSubtitle ?? `${activeConversation.memberCount ?? 2} members`
      : selfHandleSlug
        ? `@${selfHandleSlug}`
        : '';
  const drawerActivity = isViewingUserProfile
    ? undefined
    : profileSubject === 'room'
      ? activeConversation.activity
      : profile.activity;

  const activeDockTabId: DockTab =
    mobileScreen === 'profile' || dockTab === 'profile' ? 'profile' : dockTab;
  const activeDockIndex = Math.max(
    0,
    DOCK_OPTIONS.findIndex((opt) => opt.id === activeDockTabId)
  );
  const mobileSlideClass =
    mobileSlideDir === 'forward'
      ? 'mrdn-mobile-slide-right'
      : mobileSlideDir === 'back'
        ? 'mrdn-mobile-slide-left'
        : '';

  return (
    <div
      className={`relative z-0 h-[100dvh] w-full overflow-hidden overscroll-none antialiased ${
        isDark
          ? 'bg-[#1B1E23] text-[#F2F0EC]'
          : 'bg-gradient-to-br from-[#FFA586]/45 via-[#F3E7E2] to-[#E8D7CE] text-[#161E2F]'
      }`}
    >
      {/* Strictly gated ambient radial orbs - zero sunset red/peach in Dark Mode */}
      {isDark ? (
        <>
          <div
            aria-hidden="true"
            className="mrdn-orb-a pointer-events-none fixed -left-[12%] -top-[18%] z-0 hidden h-[560px] w-[560px] rounded-full bg-[#525E66]/20 blur-[120px] lg:block"
          />
          <div
            aria-hidden="true"
            className="mrdn-orb-b pointer-events-none fixed -bottom-[18%] -right-[10%] z-0 hidden h-[540px] w-[540px] rounded-full bg-[#B6B0A4]/10 blur-[120px] lg:block"
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="mrdn-orb-a pointer-events-none fixed -left-[10%] -top-[16%] z-0 hidden h-[520px] w-[520px] rounded-full bg-[#FFA586]/35 blur-[110px] lg:block"
          />
          <div
            aria-hidden="true"
            className="mrdn-orb-c pointer-events-none fixed left-[22%] top-[28%] z-0 hidden h-[440px] w-[560px] rounded-full bg-white/60 blur-[110px] lg:block"
          />
        </>
      )}

      {/* Hidden photo/video picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileSelected}
        className="hidden"
        aria-label="Attach photo or video"
      />

      {/* Hidden profile picture picker */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarSelected}
        className="hidden"
        aria-label="Change profile picture"
      />

      {/* Floating 3-Panel Responsive Shell */}
      <div className="relative z-10 flex h-full w-full gap-0 p-0 lg:mx-auto lg:max-w-[1440px] lg:gap-4 lg:p-4">
        {/* ================================================================= */}
        {/* SCREEN 1 - CHATS & STORIES (LEFT PANEL)                           */}
        {/* ================================================================= */}
        <aside
          className={`mrdn-pane-left relative h-full min-h-0 w-full flex-col overflow-hidden rounded-none border-0 shadow-none backdrop-blur-none lg:w-[356px] lg:shrink-0 lg:rounded-[32px] lg:border lg:backdrop-blur-2xl xl:w-[372px] ${
            isDark
              ? 'border-white/[0.10] bg-[#2B343B] text-[#F2F0EC] lg:bg-[#2B343B]/90 lg:shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(182,176,164,0.12)]'
              : 'border-white/70 bg-white text-[#161E2F] lg:bg-white/85 lg:shadow-[0_18px_50px_rgba(22,30,47,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]'
          } ${
            mobileScreen === 'list' ? `flex ${mobileSlideClass}` : 'hidden lg:flex'
          }`}
        >
          {/* Sticky Top Bar: Brand Mark + Bold Title + Circular Glass Icon Buttons */}
          <div className="relative z-20 flex shrink-0 items-center justify-between px-5 pb-3 pt-[calc(env(safe-area-inset-top,24px)+12px)] lg:pt-5">
            {dockTab === 'chats' ? (
              <h1
                style={{ fontFamily: 'var(--font-display)' }}
                className="flex items-center gap-2.5 whitespace-nowrap text-[22px] font-bold leading-none tracking-[-0.03em] text-[#161e2f] dark:text-[#F2F0EC]"
              >
                <MeridianLogo sizeClassName="w-7 h-7" />
                <span>Meridian</span>
              </h1>
            ) : (
              <h1
                style={{ fontFamily: 'var(--font-display)' }}
                className="whitespace-nowrap text-[24px] font-bold leading-none tracking-[-0.03em] text-[#161e2f] dark:text-[#F2F0EC]"
              >
                {dockTab === 'call' ? 'Call' : 'Updates'}
              </h1>
            )}

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setFindFriendsOpen(true);
                }}
                aria-label="Add or invite friends"
                title="Add / Invite Friends"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
              >
                <UserPlus className="h-[16px] w-[16px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setNotificationsOpen(true);
                }}
                aria-label="Open notifications"
                title="Notifications & Follow Requests"
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
              >
                <Bell className="h-[16px] w-[16px]" />
                {pendingFollowCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#10B981] px-1 font-mono text-[9px] font-bold leading-none text-[#1B1E23]">
                    {pendingFollowCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setLeftSearchOpen((prev) => !prev);
                  if (leftSearchOpen) setLeftSearchQuery('');
                }}
                aria-label="Search chats"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.95] ${
                  leftSearchOpen
                    ? 'border-[#541a2e]/40 bg-[#ffa586]/25 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] dark:border-[#B6B0A4]/45 dark:bg-[#525E66]/55 dark:text-[#F2F0EC] dark:shadow-2xl'
                    : 'border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] hover:bg-white/95 dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55'
                }`}
              >
                <Search className="h-[16px] w-[16px]" />
              </button>

              <div className="relative flex h-[50px] shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setLeftMenuOpen((prev) => !prev)}
                  aria-label="More options"
                  aria-expanded={leftMenuOpen}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
                >
                  <MoreVertical className="h-[16px] w-[16px]" />
                </button>

                {leftMenuOpen && (
                  <div
                    role="menu"
                    className="mrdn-preview-in absolute right-0 top-full z-40 mt-2 w-52 rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-1.5 shadow-[0_20px_52px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_20px_52px_rgba(0,0,0,0.75)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLeftMenuOpen(false);
                        setCreateModalState({ open: true, defaultMode: 'group' });
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Users className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                      <span>New Group</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLeftMenuOpen(false);
                        handleMarkAllRead();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <CheckCheck className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                      <span>Mark All Read</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLeftMenuOpen(false);
                        void handleCopyInvite();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Copy className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Copy Invite Code</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLeftMenuOpen(false);
                        setEditProfileOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Sparkles className="h-4 w-4 text-[#B6B0A4]" />
                      <span>Personalize Profile</span>
                    </button>
                    <div className="my-1 h-px bg-[#161e2f]/[0.08] dark:bg-white/[0.10]" />
                    <div className="px-2 py-1.5">
                      <p className="mb-1.5 px-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                        Appearance
                      </p>
                      <div className="grid grid-cols-3 gap-1 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                        {(
                          [
                            { id: 'dark' as const, label: 'Dark', icon: Moon },
                            { id: 'light' as const, label: 'Light', icon: Sun },
                            { id: 'system' as const, label: 'Auto', icon: Monitor },
                          ] as const
                        ).map((opt) => {
                          const OptIcon = opt.icon;
                          const selected = themePreference === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-label={`${opt.label} theme`}
                              aria-pressed={selected}
                              onClick={() => {
                                onChangeTheme?.(opt.id);
                                showToast(`Theme: ${opt.label}`);
                              }}
                              className={`flex h-7 items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#161e2f] text-white shadow-sm dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                                  : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                              }`}
                            >
                              <OptIcon className="h-3 w-3" />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="my-1 h-px bg-[#161e2f]/[0.08] dark:bg-white/[0.10]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleToggleSounds()}
                      className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <span className="flex items-center gap-2.5">
                        {soundsEnabled ? (
                          <Volume2 className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                        )}
                        <span>App Sounds</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          soundsEnabled
                            ? 'bg-[#059669]/15 text-[#059669] dark:bg-[#10B981]/20 dark:text-[#10B981]'
                            : 'bg-black/[0.06] text-[#384358] dark:bg-white/[0.08] dark:text-[#B6B0A4]'
                        }`}
                      >
                        {soundsEnabled ? 'On' : 'Off'}
                      </span>
                    </button>
                    <div className="my-1 h-px bg-[#161e2f]/[0.08] dark:bg-white/[0.10]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLeftMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#b51a2b] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F43F5E] dark:hover:bg-[#525E66]/35"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Inline Live Search */}
          {leftSearchOpen && dockTab === 'chats' && (
            <div className="mrdn-preview-in px-5 pb-3">
              <div className="flex h-10 items-center gap-2 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] px-3.5 dark:border-white/[0.09] dark:bg-[#1B1E23]/80">
                <Search className="h-4 w-4 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
                <input
                  type="text"
                  autoFocus
                  value={leftSearchQuery}
                  onChange={(e) => setLeftSearchQuery(e.target.value)}
                  placeholder="Search rooms or friends..."
                  className="flex-1 bg-transparent text-[13.5px] text-[#161e2f] outline-none placeholder:text-[#384358] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60"
                />
                {leftSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setLeftSearchQuery('')}
                    aria-label="Clear search"
                    className="text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CHATS & STORIES TAB */}
          {dockTab === 'chats' && (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Rounded Square Liquid Glass Story Cards (Offset Unread Badges with top/right clearance) */}
              <div className="no-scrollbar flex shrink-0 items-start gap-3 overflow-x-auto pb-3 pl-5 pr-5 pt-2.5">
                {stories.map((story, idx) => {
                  const hasSlides = story.slides.length > 0;
                  const latestSlide = hasSlides ? story.slides[story.slides.length - 1] : null;
                  return (
                    <div
                      key={story.id}
                      style={{ animationDelay: `${idx * 35}ms` }}
                      className="mrdn-row-in flex shrink-0 flex-col items-center gap-1.5 whitespace-nowrap"
                    >
                      {story.isMe ? (
                        <button
                          type="button"
                          onClick={() => handleStoryClick(story)}
                          aria-label={hasSlides ? 'View your merisnap' : 'Create new merisnap'}
                          className="mrdn-light-sweep relative flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#161e2f]/[0.10] bg-[#161e2f]/[0.07] text-[#161e2f] shadow-sm backdrop-blur-xl transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#161e2f]/[0.11] active:scale-[0.95] dark:border-white/[0.08] dark:bg-[#2B343B]/80 dark:text-[#F2F0EC] dark:shadow-[inset_0_1px_0_rgba(182,176,164,0.10)] dark:hover:bg-[#525E66]/55"
                        >
                          {latestSlide ? (
                            <GlassMediaTile
                              title="Your merisnap"
                              gradient={latestSlide.gradient}
                              accentGlow={latestSlide.accentGlow}
                              mediaUrl={latestSlide.mediaUrl}
                              mediaType={latestSlide.mediaType === 'video' ? 'video' : 'image'}
                              surfaceMode="media"
                              filterCss={
                                latestSlide.filter
                                  ? getCameraFilterCss(latestSlide.filter)
                                  : undefined
                              }
                            >
                              <span className="absolute inset-0 bg-black/25" />
                              <Plus className="mrdn-keep-white relative z-10 h-5 w-5 text-white drop-shadow" />
                            </GlassMediaTile>
                          ) : (
                            <Plus className="h-5 w-5 text-[#18181b] dark:text-[#F2F0EC]" />
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStoryClick(story)}
                          aria-label={`View ${story.name} story`}
                          className={`group relative h-16 w-14 shrink-0 rounded-2xl border transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.95] ${
                            story.isLive
                              ? 'border-[#b51a2b]/80 ring-1 ring-[#b51a2b]/40 dark:border-[#f43f5e]/80 dark:ring-[#f43f5e]/40'
                              : !story.viewed
                                ? 'border-black/[0.14] dark:border-white/35'
                                : 'border-[#161e2f]/[0.08] opacity-85 dark:border-white/[0.09]'
                          }`}
                        >
                          <div className="relative h-full w-full overflow-hidden rounded-[15px]">
                            <GlassMediaTile
                              title={story.name}
                              initials={story.initials}
                              gradient={story.cardGradient}
                              className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                            />
                            {/* Punchy Rose LIVE indicator */}
                            {story.isLive && (
                              <span className="mrdn-keep-white absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#b51a2b] px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wider text-white shadow-sm dark:bg-[#f43f5e]">
                                LIVE
                              </span>
                            )}
                          </div>

                          {/* Offset top-right slide count badge so it never crowds initials */}
                          <span className="absolute -right-1 -top-1 z-10 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white bg-[#161e2f] px-1 font-mono text-[9.5px] font-bold tabular-nums text-white shadow-sm dark:border-[#2B343B] dark:bg-[#B6B0A4] dark:text-[#1B1E23]">
                            {story.slides.length}
                          </span>
                        </button>
                      )}

                      <span className="max-w-[56px] truncate whitespace-nowrap text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                        {story.name}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Filter Pills: Horizontal Scroll Container with Subtle Right-Edge Fade Mask */}
              <div className="relative mt-2 shrink-0">
                <div
                  ref={filterBarRef}
                  role="tablist"
                  aria-label="Filter conversations"
                  className="no-scrollbar relative isolate flex items-center gap-2 overflow-x-auto pb-3 pl-4 pr-8 pt-2"
                >
                  {filterIndicator.ready && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: `${filterIndicator.width}px`,
                        transform: `translate3d(${filterIndicator.left}px, 0, 0)`,
                      }}
                      className={`mrdn-slide-pill pointer-events-none absolute bottom-1.5 left-0 top-1.5 z-0 rounded-full shadow-sm ${
                        activeFilter === 'dms'
                          ? 'bg-[#5865F2] shadow-[0_6px_18px_-4px_rgba(88,101,242,0.65)]'
                          : 'bg-[#161e2f] dark:bg-[#B6B0A4] dark:shadow-md'
                      }`}
                    />
                  )}
                  {FILTER_OPTIONS.map(({ id, label }) => {
                    const active = activeFilter === id;
                    const isDmPill = id === 'dms';
                    return (
                      <button
                        key={id}
                        ref={(el) => {
                          filterBtnRefs.current[id] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={(e) => {
                          setActiveFilter(id);
                          e.currentTarget.scrollIntoView({
                            behavior: 'smooth',
                            inline: 'nearest',
                            block: 'nearest',
                          });
                        }}
                        className={`relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-[13px] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] ${
                          isDmPill
                            ? active
                              ? filterIndicator.ready
                                ? 'border-transparent bg-transparent font-bold tracking-tight text-white'
                                : 'border-[#5865F2] bg-[#5865F2] font-bold tracking-tight text-white shadow-[0_6px_18px_-4px_rgba(88,101,242,0.6)]'
                              : 'border-[#5865F2]/35 bg-[#5865F2]/12 font-bold tracking-tight text-[#4752C4] backdrop-blur-xl hover:border-[#5865F2]/55 hover:bg-[#5865F2]/20 dark:border-[#5865F2]/45 dark:bg-[#5865F2]/20 dark:text-[#C9CDFB] dark:hover:bg-[#5865F2]/30 dark:hover:text-white'
                            : active
                              ? filterIndicator.ready
                                ? 'border-transparent bg-transparent font-semibold text-white dark:text-[#1B1E23]'
                                : 'border-[#161e2f] bg-[#161e2f] font-semibold text-white shadow-sm dark:border-[#B6B0A4] dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                              : 'border-[#161e2f]/[0.08] bg-white/65 font-medium text-[#384358] backdrop-blur-xl hover:bg-white/75 hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B]/80 dark:text-[#B6B0A4] dark:hover:bg-[#525E66]/45 dark:hover:text-[#F2F0EC]'
                        }`}
                      >
                        <span className="relative z-10">{label}</span>
                        {isDmPill && unreadDmCount > 0 && (
                          <span
                            className={`relative z-10 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums ${
                              active
                                ? 'bg-white text-[#4752C4]'
                                : 'bg-[#F23F43] text-white shadow-sm'
                            }`}
                          >
                            {unreadDmCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l from-white/95 to-transparent dark:from-[#2B343B]/95"
                />
              </div>

              {/* #3 Active Now Strip + Story Camera & Publish Ring */}
              <ActiveNowStrip
                conversations={conversations}
                myDisplayName={profile.displayName || profile.name}
                myInitials={profile.initials}
                myStatus={presenceStatus}
                hasActiveStory={stories.some((s) => s.isMe && s.slides.length > 0)}
                storyJustPublished={storyJustPublished}
                onSelectConversation={(id) => handleSelectConversation(id)}
                onJoinLounge={() => {
                  setCameraTarget('story');
                }}
                onTapMyBubble={() => {
                  const myStory = stories.find((s) => s.isMe && s.slides.length > 0);
                  if (myStory) {
                    setActiveStoryId(myStory.id);
                  } else {
                    setCameraTarget('story');
                  }
                }}
              />

              {/* Chat List Rows (pb-24 keeps bottom items clear of floating bottom dock) */}
              <div className="meridian-scroll-subtle min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-1.5">
                {filteredConversations.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-12 text-center">
                    <p className="text-[13.5px] text-[#384358] dark:text-[#B6B0A4]">
                      {conversations.length === 0
                        ? 'No conversations yet - click + to start a chat'
                        : 'No chats match this filter.'}
                    </p>
                    {conversations.length === 0 || activeFilter === 'dms' ? (
                      <button
                        type="button"
                        onClick={() => setCreateModalState({ open: true, defaultMode: 'dm' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#5865F2] px-4 py-1.5 text-[12.5px] font-bold text-white shadow-sm transition-transform hover:bg-[#4752C4] active:scale-[0.97]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{conversations.length === 0 ? 'Start a chat' : 'New Direct Message'}</span>
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Dedicated Discord-style DIRECT MESSAGES section */}
                    {(activeFilter === 'all' ||
                      activeFilter === 'dms' ||
                      activeFilter === 'favorites') && (
                      <section aria-label="Direct Messages" className="space-y-1">
                        <div className="flex items-center justify-between mt-3 mb-2 px-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#4752C4] dark:text-[#C9CDFB]">
                              DIRECT MESSAGES
                            </span>
                            {unreadDmCount > 0 && (
                              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F23F43] px-1 text-[9.5px] font-extrabold tabular-nums text-white">
                                {unreadDmCount}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setCreateModalState({ open: true, defaultMode: 'dm' })}
                            aria-label="Start a new Direct Message"
                            title="New Direct Message"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#5865F2]/30 bg-[#5865F2]/12 text-[#4752C4] transition-colors hover:bg-[#5865F2] hover:text-white active:scale-[0.94] dark:border-[#5865F2]/40 dark:bg-[#5865F2]/20 dark:text-[#C9CDFB] dark:hover:bg-[#5865F2] dark:hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {dmConversations.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => setCreateModalState({ open: true, defaultMode: 'dm' })}
                            className="flex w-full items-center justify-between rounded-2xl border border-dashed border-[#5865F2]/35 bg-[#5865F2]/[0.06] px-3 py-2.5 text-left text-[12.5px] font-semibold text-[#4752C4] transition-colors hover:bg-[#5865F2]/12 dark:border-[#5865F2]/40 dark:bg-[#5865F2]/10 dark:text-[#C9CDFB]"
                          >
                            <span>Start a direct message</span>
                            <Plus className="h-4 w-4" />
                          </button>
                        ) : (
                          <div className="space-y-1">
                            {dmConversations.map((conv, idx) => {
                              const isActive = conv.id === activeConvId;
                              return (
                                <button
                                  key={conv.id}
                                  type="button"
                                  style={{ animationDelay: `${Math.min(idx * 30, 200)}ms` }}
                                  onClick={() => handleSelectConversation(conv.id)}
                                  className={`mrdn-row-in flex w-full items-center gap-3 rounded-2xl border px-2.5 py-2.5 text-left transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                                    isActive
                                      ? 'border-[#5865F2]/45 bg-[#5865F2]/14 shadow-[0_8px_22px_-10px_rgba(88,101,242,0.45)] backdrop-blur-xl dark:border-[#5865F2]/50 dark:bg-[#5865F2]/24 dark:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.5)]'
                                      : 'border-transparent bg-white/35 hover:border-[#5865F2]/25 hover:bg-white/65 dark:bg-[#1B1E23]/35 dark:hover:border-[#5865F2]/35 dark:hover:bg-[#3A434B]/70'
                                  }`}
                                >
                                  <div className="relative shrink-0">
                                    <MonogramBadge
                                      name={conv.name}
                                      initials={conv.initials}
                                      tone={conv.tone}
                                      sizeClassName="h-12 w-12"
                                      textClassName="text-[13.5px]"
                                      status={
                                        !conv.isGroup &&
                                        !conv.isRoom &&
                                        conv.name.trim().toLowerCase() ===
                                          (profile.displayName || profile.name).trim().toLowerCase()
                                          ? presenceStatus
                                          : conv.isOnline
                                            ? 'online'
                                            : 'offline'
                                      }
                                      onlineRingClassName={
                                        isActive
                                          ? 'ring-2 ring-white dark:ring-[#323A63]'
                                          : 'ring-2 ring-white dark:ring-[#2B343B]'
                                      }
                                      className={
                                        conv.isOnline
                                          ? 'ring-2 ring-[#23A55A]/45 dark:ring-[#23A55A]/50'
                                          : 'ring-1 ring-[#161e2f]/10 dark:ring-white/10'
                                      }
                                    />
                                    <SpotifyStatusBadge
                                      variant="avatar"
                                      isAuthenticated={Boolean(conv.spotifyAuthenticated)}
                                      track={conv.spotifyTrack}
                                      ringClassName={
                                        isActive
                                          ? 'ring-2 ring-white dark:ring-[#323A63]'
                                          : 'ring-2 ring-white dark:ring-[#2B343B]'
                                      }
                                      className="absolute -bottom-0.5 -left-0.5 z-20"
                                    />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <p className="truncate text-[15px] font-bold tracking-tight text-[#161e2f] dark:text-white">
                                        {conv.name}
                                      </p>
                                      {lockedChatIds.includes(conv.id) && (
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#541a2e]/20 bg-[#541a2e]/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-[#541a2e] dark:border-[#B6B0A4]/25 dark:bg-white/[0.08] dark:text-[#B6B0A4]">
                                          <Lock className="h-2.5 w-2.5" />
                                          Locked
                                        </span>
                                      )}
                                      {conv.activity && !lockedChatIds.includes(conv.id) && (
                                        <span
                                          title={formatActivityLine(conv.activity)}
                                          aria-label={formatActivityLine(conv.activity)}
                                          className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] dark:border-white/[0.1] dark:bg-[#2B343B]"
                                        >
                                          <ActivityIcon type={conv.activity.type} compact />
                                        </span>
                                      )}
                                    </div>
                                    {!lockedChatIds.includes(conv.id) && (
                                      <SpotifyStatusBadge
                                        variant="row"
                                        isAuthenticated={Boolean(conv.spotifyAuthenticated)}
                                        track={conv.spotifyTrack}
                                        className="mt-0.5"
                                      />
                                    )}
                                    <div className="mt-0.5 flex min-w-0 items-center gap-1 text-[12.5px] text-[#384358] dark:text-[#D5D0C5]">
                                      {lockedChatIds.includes(conv.id) ? (
                                        <span className="min-w-0 flex-1 truncate italic text-[#541a2e]/80 dark:text-[#B6B0A4]/80">
                                          Locked chat . Enter passcode to view
                                        </span>
                                      ) : (
                                        <>
                                          {conv.lastMessageOutgoing && (
                                            <CheckCheck
                                              className={`h-3.5 w-3.5 shrink-0 ${
                                                conv.lastMessageRead
                                                  ? 'text-[#059669] dark:text-[#23A55A]'
                                                  : 'text-[#384358] dark:text-[#B6B0A4]/75'
                                              }`}
                                            />
                                          )}
                                          <span className="min-w-0 flex-1 truncate overflow-hidden text-ellipsis whitespace-nowrap">
                                            {conv.lastMessage}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                                    <span
                                      title={formatExactDateTime(conv.timeLabel)}
                                      className={`whitespace-nowrap text-[11px] font-semibold tabular-nums ${accentMeta.timestampClass}`}
                                    >
                                      {formatSmartDate(conv.timeLabel)}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {conv.isPinned && (
                                        <Pin
                                          aria-label="Pinned"
                                          className="h-3 w-3 rotate-45 text-[#384358] dark:text-[#B6B0A4]"
                                        />
                                      )}
                                      {conv.unreadCount > 0 && (
                                        <span
                                          data-unread-badge="true"
                                          aria-label={`${conv.unreadCount} unread messages`}
                                          className="flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#F23F43] px-1.5 text-[11px] font-extrabold tabular-nums text-white shadow-[0_2px_8px_rgba(242,63,67,0.45)]"
                                        >
                                          {conv.unreadCount}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    )}

                    {/* Rooms & Groups Section */}
                    {roomAndGroupConversations.length > 0 && (
                      <section aria-label="Rooms and Groups" className="space-y-1">
                        {dmConversations.length > 0 && (
                          <div className="flex items-center justify-between px-1.5 pb-0.5 pt-1">
                            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#384358] dark:text-[#B6B0A4]/80">
                              ROOMS &amp; GROUPS
                            </span>
                            <button
                              type="button"
                              onClick={() => setCreateModalState({ open: true, defaultMode: 'room' })}
                              aria-label="Create Room or Group"
                              title="New Room or Group"
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#384358] transition-colors hover:bg-[#161e2f]/10 hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        {roomAndGroupConversations.map((conv, idx) => {
                          const isActive = conv.id === activeConvId;
                          return (
                            <button
                              key={conv.id}
                              type="button"
                              style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                              onClick={() => handleSelectConversation(conv.id)}
                              className={`mrdn-row-in flex w-full items-center gap-3 rounded-2xl border px-2.5 py-3 text-left transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                                isActive
                                  ? `border-white/80 bg-white/72 ring-1 ${accentMeta.ringClass} shadow-[0_8px_24px_-10px_rgba(22,30,47,0.14)] backdrop-blur-xl dark:border-[#B6B0A4]/25 dark:bg-[#525E66]/45 dark:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.45)]`
                                  : 'border-transparent border-b-[#161e2f]/[0.06] hover:bg-white/40 dark:border-b-white/[0.06] dark:hover:border-[#B6B0A4]/20 dark:hover:bg-[#525E66]/35'
                              }`}
                            >
                              <div className="relative shrink-0">
                                <MonogramBadge
                                  name={conv.name}
                                  initials={conv.initials}
                                  tone={conv.tone}
                                  sizeClassName="h-11 w-11"
                                  textClassName="text-[12.5px]"
                                  status={
                                    !conv.isGroup &&
                                    !conv.isRoom &&
                                    conv.name.trim().toLowerCase() ===
                                      (profile.displayName || profile.name).trim().toLowerCase()
                                      ? presenceStatus
                                      : conv.isOnline
                                        ? 'online'
                                        : 'offline'
                                  }
                                  onlineRingClassName={
                                    isActive
                                      ? 'ring-2 ring-white dark:ring-[#525E66]'
                                      : 'ring-2 ring-white dark:ring-[#2B343B]'
                                  }
                                />
                                <SpotifyStatusBadge
                                  variant="avatar"
                                  isAuthenticated={Boolean(conv.spotifyAuthenticated)}
                                  track={conv.spotifyTrack}
                                  ringClassName={
                                    isActive
                                      ? 'ring-2 ring-white dark:ring-[#525E66]'
                                      : 'ring-2 ring-white dark:ring-[#2B343B]'
                                  }
                                  className="absolute -bottom-0.5 -left-0.5 z-20"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex min-w-0 items-center gap-1.5">
                                  <p className="truncate text-[14.5px] font-semibold tracking-tight text-[#161e2f] dark:text-[#F2F0EC]">
                                    {conv.name}
                                  </p>
                                  {lockedChatIds.includes(conv.id) && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#541a2e]/20 bg-[#541a2e]/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-[#541a2e] dark:border-[#B6B0A4]/25 dark:bg-white/[0.08] dark:text-[#B6B0A4]">
                                      <Lock className="h-2.5 w-2.5" />
                                      Locked
                                    </span>
                                  )}
                                  {conv.activity && !lockedChatIds.includes(conv.id) && (
                                    <span
                                      title={formatActivityLine(conv.activity)}
                                      aria-label={formatActivityLine(conv.activity)}
                                      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B]"
                                    >
                                      <ActivityIcon type={conv.activity.type} compact />
                                    </span>
                                  )}
                                </div>
                                {!lockedChatIds.includes(conv.id) && (
                                  <SpotifyStatusBadge
                                    variant="row"
                                    isAuthenticated={Boolean(conv.spotifyAuthenticated)}
                                    track={conv.spotifyTrack}
                                    className="mt-0.5"
                                  />
                                )}
                                <div className="mt-0.5 flex min-w-0 items-center gap-1 text-[12.5px] text-[#384358] dark:text-[#B6B0A4]">
                                  {lockedChatIds.includes(conv.id) ? (
                                    <span className="min-w-0 flex-1 truncate italic text-[#541a2e]/80 dark:text-[#B6B0A4]/80">
                                      Locked chat . Enter passcode to view
                                    </span>
                                  ) : (
                                    <>
                                      {conv.lastMessageOutgoing && (
                                        <CheckCheck
                                          className={`h-3.5 w-3.5 shrink-0 ${
                                            conv.lastMessageRead ? 'text-[#059669] dark:text-[#10B981]' : 'text-[#384358] dark:text-[#B6B0A4]/75'
                                          }`}
                                        />
                                      )}
                                      <span className="min-w-0 flex-1 truncate overflow-hidden text-ellipsis whitespace-nowrap">
                                        {conv.lastMessageSender
                                          ? `${conv.lastMessageSender}: ${conv.lastMessage}`
                                          : conv.lastMessage}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <span
                                  title={formatExactDateTime(conv.timeLabel)}
                                  className={`whitespace-nowrap text-[11px] font-medium tabular-nums ${accentMeta.timestampClass}`}
                                >
                                  {formatSmartDate(conv.timeLabel)}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {conv.streakDays ? (
                                    <span
                                      title={`${conv.streakDays}-day hangout streak`}
                                      className="inline-flex shrink-0 items-center rounded-full border border-[#ffa586]/50 bg-[#ffa586]/25 px-1.5 py-[1px] font-mono text-[9.5px] font-semibold tabular-nums text-[#541a2e] dark:border-[#B6B0A4]/35 dark:bg-[#B6B0A4]/15 dark:text-[#B6B0A4]"
                                    >
                                      ðŸ”¥ {conv.streakDays}d
                                    </span>
                                  ) : null}
                                  {conv.isPinned && (
                                    <Pin
                                      aria-label="Pinned"
                                      className="h-3 w-3 rotate-45 text-[#384358] dark:text-[#B6B0A4]"
                                    />
                                  )}
                                  {conv.unreadCount > 0 && (
                                    <span
                                      data-unread-badge="true"
                                      aria-label={`${conv.unreadCount} unread messages`}
                                      className="flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#b51a2b] px-1.5 text-[10.5px] font-bold tabular-nums text-white shadow-sm dark:bg-[#f43f5e]"
                                    >
                                      {conv.unreadCount}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </section>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CALL HISTORY TAB */}
          {dockTab === 'call' && (
            <div className="meridian-scroll-subtle min-h-0 flex-1 overflow-y-auto px-5 pb-24 pt-1">
              {callHistory.length === 0 ? (
                <p className="py-12 text-center text-[13px] text-[#384358] dark:text-[#B6B0A4]">
                  No activity yet
                </p>
              ) : callHistory.map((call, idx) => {
                const conv = conversations.find((c) => c.id === call.conversationId);
                return (
                  <div
                    key={call.id}
                    style={{ animationDelay: `${idx * 35}ms` }}
                    className="mrdn-row-in flex items-center gap-3 border-b border-[#161e2f]/[0.08] py-3.5 dark:border-white/[0.08]"
                  >
                    <MonogramBadge
                      name={call.name}
                      initials={call.initials}
                      tone={call.tone}
                      sizeClassName="h-11 w-11"
                      textClassName="text-[12.5px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[14.5px] font-semibold ${
                          call.direction === 'missed'
                            ? 'text-[#b51a2b] dark:text-[#F43F5E]'
                            : 'text-[#161e2f] dark:text-[#F2F0EC]'
                        }`}
                      >
                        {call.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#384358] dark:text-[#B6B0A4]">
                        {call.direction === 'missed' ? (
                          <PhoneMissed className="h-3.5 w-3.5 shrink-0 text-[#b51a2b] dark:text-[#F43F5E]" />
                        ) : call.direction === 'incoming' ? (
                          <PhoneIncoming className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#10B981]" />
                        ) : (
                          <PhoneOutgoing className="h-3.5 w-3.5 shrink-0 text-[#541a2e] dark:text-[#B6B0A4]" />
                        )}
                        <span className="truncate">
                          {formatSmartDate(call.timeLabel)} . {call.duration}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleStartCall(
                          conv ?? {
                            id: call.conversationId,
                            name: call.name,
                            initials: call.initials,
                            tone: call.tone,
                            isOnline: false,
                            isRoom: false,
                            isGroup: false,
                            category: [],
                            isFavorite: false,
                            isMuted: false,
                            lastMessage: '',
                            lastMessageOutgoing: false,
                            lastMessageRead: true,
                            timeLabel: '',
                            unreadCount: 0,
                          },
                          call.kind
                        )
                      }
                      aria-label={`Call ${call.name} back`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] text-[#161e2f] transition-[transform,background-color] duration-150 hover:bg-[#161e2f]/[0.12] active:scale-[0.95] dark:border-white/[0.10] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
                    >
                      {call.kind === 'video' ? (
                        <Video className="h-4 w-4" />
                      ) : (
                        <Phone className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* UPDATES TAB - Live Social Hub styled in original Meridian palette */}
          {dockTab === 'updates' && (
            <div className="meridian-scroll-subtle min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-28 pt-1">
              {/* Live Circle Notes (24h Vibe Bubbles) */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
                    Live Notes
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669] dark:bg-[#10B981]" />
                    24h
                  </span>
                </div>
                <div className="no-scrollbar flex items-stretch gap-2.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setNoteDraft(liveNote?.text ?? '');
                      if (liveNote) {
                        const match = LIVE_NOTE_VIBES.find((v) => v.label === liveNote.label);
                        setNoteVibeId(match?.id ?? 'vibing');
                      }
                      setNoteModalOpen(true);
                    }}
                    className={`mrdn-row-in group relative flex w-[132px] shrink-0 flex-col justify-between overflow-hidden rounded-[22px] border p-3 text-left transition-[transform,border-color] duration-150 active:scale-[0.97] ${
                      liveNote
                        ? 'border-[#161e2f]/15 bg-white/80 dark:border-[#B6B0A4]/35 dark:bg-[#1B1E23]/90'
                        : 'border-dashed border-[#161e2f]/20 bg-white/60 hover:border-[#161e2f]/35 dark:border-[#B6B0A4]/30 dark:bg-[#1B1E23]/75 dark:hover:border-[#B6B0A4]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161e2f]/[0.06] text-[16px] dark:bg-[#525E66]/45">
                        {liveNote ? liveNote.emoji : '✨'}
                      </span>
                      <span className="rounded-full bg-[#161e2f]/[0.08] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#161e2f] dark:bg-[#525E66]/55 dark:text-[#F2F0EC]">
                        {liveNote ? 'Edit' : 'New'}
                      </span>
                    </div>
                    <div className="mt-2.5">
                      <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-[#161e2f] dark:text-[#F2F0EC]">
                        {liveNote ? liveNote.text : 'Drop a vibe note'}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#384358] dark:text-[#B6B0A4]">
                        {liveNote ? `${liveNote.label} · ${formatExactTime(liveNote.updatedAt)}` : 'Share what you are up to'}
                      </p>
                    </div>
                  </button>

                  {LIVE_NOTE_VIBES.slice(0, 4).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setNoteVibeId(preset.id);
                        setNoteDraft(preset.label === 'Music' ? 'Listening on repeat' : preset.label === 'Watching' ? 'Anyone up for a movie?' : preset.label === 'Gaming' ? 'Squad up for a quick match' : 'Chilling in Meridian');
                        setNoteModalOpen(true);
                      }}
                      className="mrdn-row-in flex w-[96px] shrink-0 flex-col items-start justify-between rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 p-3 text-left transition-transform duration-150 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:hover:bg-[#525E66]/35"
                    >
                      <span className="text-[18px]">{preset.emoji}</span>
                      <span className="text-[11px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Rich Presence Activity Card */}
              <DiscordActivityCard
                activity={discordActivity}
                onEdit={() => setActivityModalOpen(true)}
                onClear={() => {
                  setDiscordActivity(null);
                  persistDiscordActivity(null);
                  void updateUserActivity(currentUserId, null).catch(() => {});
                  showToast('Activity cleared');
                }}
              />

              {/* Instagram-style Daily Posts, Video Clips, Hobbies & Accent Theme Studio */}
              <MeridianMomentsHub
                currentUserId={currentUserId}
                myDisplayName={profile.displayName || profile.name}
                myHandle={profile.handle}
                onNotify={showToast}
              />

              {/* Friend Public Stories & Unique Meridian Profile Studio (replaces Lounge card) */}
              <FriendPublicStoriesAndStudioCard
                currentUserId={currentUserId}
                myDisplayName={profile.displayName || profile.name}
                onSelectFriend={(friend) => setStudioFriend(friend)}
                onOpenEditProfile={() => setEditProfileOpen(true)}
                onNotify={showToast}
              />

              {/* 2x2 Quick-Action Glass Cards */}
              <div className="mrdn-row-in grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setWatchOpen(true);
                  }}
                  className="flex flex-col items-start gap-2 rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 p-3.5 text-left backdrop-blur-xl transition-[transform,background-color] duration-150 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:hover:bg-[#525E66]/35"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#161e2f]/[0.06] text-[#541a2e] dark:bg-[#525E66]/45 dark:text-[#B6B0A4]">
                    <Tv className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">Watch-Together</p>
                    <p className="text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">YouTube &amp; OTT</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setGamesInitialTab('ttt');
                    setGamesOpen(true);
                  }}
                  className="flex flex-col items-start gap-2 rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 p-3.5 text-left backdrop-blur-xl transition-[transform,background-color] duration-150 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:hover:bg-[#525E66]/35"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669]/12 text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                    <Trophy className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">Arcade</p>
                    <p className="text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">Chess, TTT &amp; RPS</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setCameraTarget('story');
                  }}
                  className="flex flex-col items-start gap-2 rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 p-3.5 text-left backdrop-blur-xl transition-[transform,background-color] duration-150 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:hover:bg-[#525E66]/35"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#161e2f]/[0.06] text-[#161e2f] dark:bg-[#525E66]/45 dark:text-[#F2F0EC]">
                    <Camera className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">New Merisnap</p>
                    <p className="text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">24h story camera</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    if (hasActiveConversation) {
                      setDraft('@meridian pick a movie for tonight');
                      setDockTab('chats');
                      navigateMobileScreen('chat');
                    } else if (conversations.length > 0) {
                      handleSelectConversation(conversations[0].id);
                      setDraft('@meridian pick a movie for tonight');
                    } else {
                      setCreateModalState({ open: true, defaultMode: 'room' });
                    }
                  }}
                  className="flex flex-col items-start gap-2 rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 p-3.5 text-left backdrop-blur-xl transition-[transform,background-color] duration-150 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:hover:bg-[#525E66]/35"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#161e2f]/[0.06] text-[#541a2e] dark:bg-[#525E66]/45 dark:text-[#B6B0A4]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">Ask @meridian</p>
                    <p className="text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">AI room co-host</p>
                  </div>
                </button>
              </div>

              {/* Merisnap 24h Stories */}
              <div className="pt-0.5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#384358] dark:text-[#B6B0A4]">
                    Merisnap Stories
                  </p>
                  <button
                    type="button"
                    onClick={() => setCameraTarget('story')}
                    className="text-[11px] font-semibold text-[#541a2e] hover:underline dark:text-[#B6B0A4]"
                  >
                    + Add Story
                  </button>
                </div>
                {stories.filter((s) => !s.isMe).length > 0 ? (
                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                    {stories
                      .filter((s) => !s.isMe)
                      .map((story, idx) => (
                        <button
                          key={story.id}
                          type="button"
                          style={{ animationDelay: `${idx * 40}ms` }}
                          onClick={() => handleStoryClick(story)}
                          className="mrdn-row-in mrdn-light-sweep relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#161e2f]/[0.08] p-[2px] transition-transform duration-150 active:scale-[0.96] dark:border-[#B6B0A4]/35"
                        >
                          <GlassMediaTile
                            title={story.name}
                            initials={story.initials}
                            gradient={story.cardGradient}
                            surfaceMode="media"
                          />
                          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#059669]/90 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-white">
                            Live
                          </span>
                          <span className="mrdn-keep-white absolute bottom-2 left-2 right-2 truncate text-left text-[11px] font-semibold text-white">
                            {story.name}
                          </span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCameraTarget('story')}
                    className="flex w-full items-center gap-3 rounded-[22px] border border-dashed border-[#161e2f]/18 bg-white/55 px-4 py-3.5 text-left transition-colors hover:bg-white/75 dark:border-[#B6B0A4]/28 dark:bg-[#1B1E23]/75 dark:hover:bg-[#525E66]/35"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#161e2f]/[0.06] text-[#161e2f] dark:bg-[#525E66]/45 dark:text-[#F2F0EC]">
                      <Camera className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                        Share your first 24h moment
                      </p>
                      <p className="text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                        Tap to capture a photo or clip with live filters
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {/* Invite Friends Card */}
              <div className="flex items-center justify-between gap-3 rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 px-4 py-3.5 dark:border-white/[0.08] dark:bg-[#1B1E23]/80">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                    Bring your circle in
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                    Code: {MERIDIAN_INVITE_CODE}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setFindFriendsOpen(true);
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[#161e2f] px-3.5 text-[11.5px] font-semibold text-white transition-transform active:scale-[0.95] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add / Invite</span>
                </button>
              </div>

              {discoverRooms.map((room, idx) => (
                <div
                  key={room.id}
                  style={{ animationDelay: `${(idx + 2) * 40}ms` }}
                  className="mrdn-row-in rounded-[22px] border border-[#161e2f]/[0.08] bg-white/65 p-3.5 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]"
                >
                  <div className="flex items-center gap-3">
                    <MonogramBadge
                      name={room.name}
                      initials={room.initials}
                      tone={room.tone}
                      sizeClassName="h-11 w-11"
                      textClassName="text-[12.5px]"
                      isLive={room.isLive}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                        {room.name}
                      </p>
                      <p className="truncate text-[12px] text-[#384358] dark:text-[#B6B0A4]">
                        {room.memberCount} members
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJoinDiscoverRoom(room)}
                      className={`mrdn-light-sweep h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[12px] font-semibold transition-[transform,background-color] duration-150 active:scale-[0.96] ${
                        room.joined
                          ? 'border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#161e2f] hover:bg-[#e5e2d9] dark:border-white/[0.10] dark:bg-white/[0.12] dark:text-[#F2F0EC] dark:hover:bg-white/[0.2]'
                          : 'bg-[#161e2f] text-white hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]'
                      }`}
                    >
                      {room.joined ? 'Open' : 'Join'}
                    </button>
                  </div>
                  <p className="mt-2 text-[12px] leading-snug text-[#384358] dark:text-[#B6B0A4]">
                    {room.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Clean rounded-t-2xl bottom fade strictly under the floating dock */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 rounded-t-2xl bg-gradient-to-t from-white/95 via-white/80 to-transparent backdrop-blur-[2px] dark:from-[#1B1E23] dark:via-[#1B1E23]/80 dark:to-transparent"
          />

          {/* Floating Bottom Liquid Glass Dock (z-20) */}
          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            <nav
              aria-label="Primary navigation"
              className="mrdn-light-sweep relative grid w-full max-w-[288px] grid-cols-4 rounded-full border border-white/90 bg-white/85 p-1.5 shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:shadow-2xl"
            >
              <span
                aria-hidden="true"
                style={{ transform: `translate3d(${activeDockIndex * 100}%, 0, 0)` }}
                className="mrdn-slide-pill pointer-events-none absolute bottom-1.5 left-1.5 top-1.5 z-0 w-[calc((100%-12px)/4)] rounded-full bg-[#161e2f] shadow-sm dark:bg-[#B6B0A4] dark:shadow-md"
              />
              {DOCK_OPTIONS.map(({ id, label, icon: Icon }) => {
                const active = activeDockTabId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === 'profile') {
                        setDockTab('chats');
                        handleOpenProfile('me');
                      } else {
                        setDockTab(id);
                        navigateMobileScreen('list');
                      }
                    }}
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    className={`relative z-10 flex h-12 shrink-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-1 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.94] ${
                      active
                        ? 'text-white font-semibold dark:text-[#1B1E23]'
                        : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4]/70 dark:hover:text-[#F2F0EC]'
                    }`}
                  >
                    <Icon className="relative z-10 h-[16px] w-[16px] shrink-0" />
                    <span className="relative z-10 text-[9.5px] font-semibold leading-none">{label}</span>
                    {id === 'chats' && totalUnreadCount > 0 && (
                      <span
                        aria-hidden="true"
                        className={`absolute right-2.5 top-1.5 z-20 h-2 w-2 rounded-full bg-[#b51a2b] ring-2 dark:bg-[#F43F5E] ${
                          active ? 'ring-[#161e2f] dark:ring-[#B6B0A4]' : 'ring-white/90 dark:ring-[#1B1E23]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setCreateModalState({ open: true, defaultMode: 'room' })}
              aria-label="Create new room, group, or merisnap"
              className="mrdn-light-sweep flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#2B343B]/90"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </aside>

        {/* ================================================================= */}
        {/* SCREEN 2 - ACTIVE CHAT / ROOM (CENTER PANEL)                      */}
        {/* ================================================================= */}
        <main
          className={`mrdn-pane-center relative h-full min-h-0 flex-1 flex-col overflow-hidden rounded-none border-0 shadow-none backdrop-blur-none lg:rounded-[32px] lg:border lg:backdrop-blur-2xl ${
            isDark
              ? 'border-white/[0.10] bg-[#2B343B] text-[#F2F0EC] lg:bg-[#2B343B]/90 lg:shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(182,176,164,0.12)]'
              : 'border-white/70 bg-white text-[#161E2F] lg:bg-white/85 lg:shadow-[0_18px_50px_rgba(22,30,47,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]'
          } ${
            mobileScreen === 'chat' ? `flex ${mobileSlideClass}` : 'hidden lg:flex'
          }`}
        >
          {/* Sticky Active Chat Header (z-20) */}
          <header
            className={`relative z-20 flex shrink-0 items-center justify-between gap-2.5 border-b px-3.5 pb-3.5 pt-[calc(env(safe-area-inset-top,24px)+12px)] backdrop-blur-xl sm:gap-3 sm:px-6 lg:pt-5 ${
              isDark
                ? 'border-white/[0.10] bg-[#2B343B]/90 text-[#F2F0EC]'
                : 'border-white/70 bg-white/85 text-[#161E2F]'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden sm:gap-3">
              <button
                type="button"
                onClick={() => navigateMobileScreen('list')}
                aria-label="Back to chats"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55 lg:hidden"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden sm:gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenProfile('room')}
                  aria-label={`Open ${activeConversation.name} profile`}
                  className="relative shrink-0 rounded-full transition-opacity hover:opacity-90"
                >
                  <MonogramBadge
                    name={activeConversation.name}
                    initials={activeConversation.initials}
                    tone={activeConversation.tone}
                    sizeClassName={isDmActive ? 'h-11 w-11' : 'h-10 w-10'}
                    textClassName={isDmActive ? 'text-[13px]' : 'text-[12px]'}
                    status={
                      isDmActive &&
                      activeConversation.name.trim().toLowerCase() ===
                        (profile.displayName || profile.name).trim().toLowerCase()
                        ? presenceStatus
                        : activeConversation.isOnline
                          ? 'online'
                          : 'offline'
                    }
                    onlineRingClassName="ring-2 ring-white dark:ring-[#2B343B]"
                  />
                  {isDmActive && (
                    <SpotifyStatusBadge
                      variant="avatar"
                      isAuthenticated={Boolean(activeConversation.spotifyAuthenticated)}
                      track={activeConversation.spotifyTrack}
                      ringClassName="ring-2 ring-white dark:ring-[#2B343B]"
                      className="absolute -bottom-0.5 -left-0.5 z-20"
                    />
                  )}
                </button>

                <div className="min-w-0 flex-1 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => handleOpenProfile('room')}
                    className="flex w-full min-w-0 items-center gap-2 text-left transition-opacity hover:opacity-90"
                  >
                    <h2
                      style={{ fontFamily: 'var(--font-display)' }}
                      className={`truncate leading-tight tracking-tight text-[#161e2f] dark:text-[#F2F0EC] ${
                        isDmActive
                          ? 'text-[16px] font-bold sm:text-[16.5px]'
                          : 'text-[15.5px] font-semibold sm:text-[16px]'
                      }`}
                    >
                      {activeConversation.name}
                    </h2>
                    <StatusIndicator
                      status={
                        isDmActive &&
                        activeConversation.name.trim().toLowerCase() ===
                          (profile.displayName || profile.name).trim().toLowerCase()
                          ? presenceStatus
                          : activeConversation.isOnline
                            ? 'online'
                            : 'offline'
                      }
                      size="xs"
                    />
                    {isDmActive && (
                      <span className="shrink-0 rounded-full border border-[#5865F2]/30 bg-[#5865F2]/12 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#4752C4] dark:border-[#5865F2]/40 dark:bg-[#5865F2]/25 dark:text-[#C9CDFB]">
                        DM
                      </span>
                    )}
                  </button>

                  {isDmActive &&
                  activeConversation.spotifyAuthenticated &&
                  activeConversation.spotifyTrack ? (
                    <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11.5px] font-medium text-[#1DB954]">
                      <SpotifyVectorMark className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        Listening to {activeConversation.spotifyTrack.title} .{' '}
                        {activeConversation.spotifyTrack.artist}
                      </span>
                    </div>
                  ) : activeConversation.activity ? (
                    <div className="mt-0.5 min-w-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setActivityPopoverOpen((prev) => !prev)}
                        aria-expanded={activityPopoverOpen}
                        aria-label={`Activity status: ${formatActivityLine(activeConversation.activity)}`}
                        className="-ml-1.5 inline-flex max-w-full min-w-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[11.5px] font-medium text-[#384358] transition-colors hover:bg-black/[0.04] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:bg-white/[0.06] dark:hover:text-[#F2F0EC]"
                      >
                        <span className="shrink-0">
                          <ActivityIcon type={activeConversation.activity.type} compact />
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {formatActivityLine(activeConversation.activity)}
                        </span>
                      </button>
                    </div>
                  ) : !isDmActive && activeConversation.memberListSubtitle ? (
                    <p className="truncate text-[11.5px] text-[#525E66] dark:text-[#B6B0A4]">
                      {activeConversation.memberListSubtitle}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {activeConversation.activity && activityPopoverOpen && (
              <div
                role="dialog"
                aria-label="Live activity details"
                onClick={(e) => e.stopPropagation()}
                className="mrdn-preview-in absolute left-4 top-full z-40 mt-1.5 w-[264px] max-w-[calc(100%-2rem)] rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-3.5 shadow-[0_20px_52px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_20px_52px_rgba(0,0,0,0.78)] sm:left-6"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#161e2f]/[0.08] bg-[#eae8e2] dark:border-white/[0.08] dark:bg-[#525E66]/50">
                      <ActivityIcon type={activeConversation.activity.type} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                        {getActivityMetaLabel(activeConversation.activity.type)}
                      </p>
                      <p className="truncate text-[13.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                        {activeConversation.activity.label}
                      </p>
                    </div>
                  </div>
                  {activeConversation.activity.elapsed && (
                    <span className="shrink-0 rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#384358] dark:border-white/[0.08] dark:bg-[#525E66]/50 dark:text-[#B6B0A4]">
                      {activeConversation.activity.elapsed}
                    </span>
                  )}
                </div>

                {activeConversation.activity.detail && (
                  <p className="mt-2 truncate text-[12px] text-[#384358] dark:text-[#B6B0A4]/75">
                    {activeConversation.activity.detail}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleJoinActivity(activeConversation.activity!, activeConversation)
                  }
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#161e2f] px-3 py-2 text-[12.5px] font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#242f49] active:scale-[0.97] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                >
                  <span>
                    {getActivityActionLabel(activeConversation.activity.type)}
                  </span>
                </button>
              </div>
            )}

            {/* Right Header Controls: Exactly 3 Minimal Crisp Icons */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => handleStartCall(activeConversation, 'video')}
                aria-label="Start video call"
                title="Video Call"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
              >
                <Video className="h-[16px] w-[16px]" />
              </button>

              <button
                type="button"
                onClick={() => handleStartCall(activeConversation, 'voice')}
                aria-label="Start voice call"
                title="Voice Call"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
              >
                <Phone className="h-[16px] w-[16px]" />
              </button>

              <div className="relative flex h-[50px] shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setRightMenuOpen((prev) => !prev)}
                  aria-label="Chat options"
                  aria-expanded={rightMenuOpen}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
                >
                  <MoreVertical className="h-[16px] w-[16px]" />
                </button>

                {rightMenuOpen && (
                  <div
                    role="menu"
                    className="mrdn-preview-in absolute right-0 top-full z-40 mt-2 w-52 rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-1.5 shadow-[0_20px_52px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_20px_52px_rgba(0,0,0,0.75)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        setWatchOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Tv className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Watch-Together</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        setGamesOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Gamepad2 className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                      <span>Inbuilt Games</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        setChatSearchOpen((prev) => !prev);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Search className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                      <span>Search in Chat</span>
                    </button>
                    <div className="my-1 h-px bg-[#161e2f]/[0.08] dark:bg-white/[0.10]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        handleOpenRoomSpace('queue');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Tv className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Watch Queue</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        handleOpenRoomSpace('checklist');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <ListChecks className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                      <span>Shared Checklist</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        handleOpenRoomSpace('scoreboard');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Trophy className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Game Scoreboard</span>
                    </button>
                    <div className="my-1 h-px bg-[#161e2f]/[0.08] dark:bg-white/[0.10]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        handleToggleLockChat();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Lock className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>{isActiveChatLocked ? 'Disable Lock Chat' : 'Lock Chat'}</span>
                    </button>
                    {isActiveChatLocked && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setRightMenuOpen(false);
                          handleOpenChangePasscode();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                      >
                        <KeyRound className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                        <span>Change Passcode</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRightMenuOpen(false);
                        handleOpenProfile('room');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <User className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                      <span>Room Info / Profile</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Inline Search in Chat */}
          {chatSearchOpen && (
            <div className="mrdn-preview-in px-5 pt-3">
              <div className="flex h-10 items-center gap-2 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] px-4 dark:border-white/[0.09] dark:bg-[#1B1E23]/80">
                <Search className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                <input
                  type="text"
                  autoFocus
                  value={chatSearchQuery}
                  onChange={(e) => setChatSearchQuery(e.target.value)}
                  placeholder="Search messages..."
                  className="flex-1 bg-transparent text-[13.5px] text-[#161e2f] outline-none placeholder:text-[#384358] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60"
                />
                <button
                  type="button"
                  onClick={() => {
                    setChatSearchOpen(false);
                    setChatSearchQuery('');
                  }}
                  aria-label="Close chat search"
                  className="text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Subtle Pinned Message Banner */}
          {pinnedMsgByConv[activeConversation.id] && (
            <div className="mrdn-preview-in relative z-10 flex shrink-0 items-center justify-between gap-2 border-b border-[#161e2f]/[0.08] bg-white/70 px-4 py-2 text-[12px] backdrop-blur-md dark:border-white/[0.08] dark:bg-[#2B343B]/75 sm:px-6">
              <div className="flex min-w-0 items-center gap-2">
                <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 text-[#541a2e] dark:text-[#B6B0A4]" />
                <span className="shrink-0 font-semibold text-[#541a2e] dark:text-[#B6B0A4]">
                  {pinnedMsgByConv[activeConversation.id]?.senderName}:
                </span>
                <span className="truncate text-[#161e2f] dark:text-[#F2F0EC]">
                  {pinnedMsgByConv[activeConversation.id]?.text}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPinnedMsgByConv((prev) => ({ ...prev, [activeConversation.id]: null }))
                }
                aria-label="Unpin message"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#161e2f] dark:text-[#B6B0A4]/75 dark:hover:bg-[#525E66]/35 dark:hover:text-[#F2F0EC]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Messages Scroll Area (anchored to bottom so no empty gap appears at top) */}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {personalization.wallpaper === 'twilight' ? (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    backgroundImage: `url('${TWILIGHT_MOON_WALLPAPER_URL}')`,
                    filter: 'none',
                  }}
                  className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 z-0 ${
                    isDark ? 'bg-[#1B1E23]/20' : 'bg-white/10'
                  }`}
                />
              </>
            ) : wallpaperStyle ? (
              <div
                aria-hidden="true"
                style={wallpaperStyle}
                className="pointer-events-none absolute inset-0 z-0"
              />
            ) : null}

            {showActiveChatLockOverlay && (
              <LockedChatOverlay
                chatName={activeConversation.name}
                onUnlock={() => {
                  setUnlockedChatIds((prev) => ({ ...prev, [activeConversation.id]: true }));
                  showToast('Chat unlocked');
                }}
              />
            )}

          <div
            ref={chatScrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
              const nearBottom = distanceFromBottom < 140;
              isNearBottomRef.current = nearBottom;
              setShowJumpToBottom((cur) => (cur === !nearBottom ? cur : !nearBottom));
            }}
            className={`meridian-scroll-subtle relative z-10 flex-1 overflow-y-auto px-4 pb-4 pt-9 transition-opacity duration-200 sm:px-6 ${
              showActiveChatLockOverlay ? 'pointer-events-none select-none opacity-40' : ''
            }`}
          >
            <div className={`mx-auto flex min-h-full max-w-[680px] flex-col justify-end ${msgGapClass}`}>
              {/* Fresh Room Welcome Banner for short / new chats */}
              {hasActiveConversation && activeMessages.length <= 4 && (
                <div className="mrdn-msg-enter mb-3 flex flex-col items-center gap-2.5 rounded-3xl border border-[#161e2f]/[0.08] bg-white/80 px-5 py-5 text-center backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]/80">
                  <MonogramBadge
                    name={activeConversation.name}
                    initials={activeConversation.initials}
                    tone={activeConversation.tone}
                    sizeClassName="h-14 w-14"
                    textClassName="text-[18px]"
                  />
                  <div>
                    <h3
                      style={{ fontFamily: 'var(--font-display)' }}
                      className="text-[16px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]"
                    >
                      {activeConversation.name}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#384358] dark:text-[#B6B0A4]/75">
                      {activeConversation.connectedLabel ?? 'Connected recently'}
                      {' . '}
                      {activeConversation.sharedMediaCount ?? 0} shared items
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setWatchOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-3.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.10] dark:border-white/[0.09] dark:bg-white/[0.08] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/50"
                    >
                      <Tv className="h-3.5 w-3.5 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Start Watch-Together</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGamesInitialTab('ttt');
                        setGamesOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#161e2f] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                    >
                      <Gamepad2 className="h-3.5 w-3.5" />
                      <span>Play Game</span>
                    </button>
                  </div>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#384358] dark:text-[#B6B0A4]/75">
                    <Lock className="h-3 w-3 shrink-0 text-[#059669] dark:text-[#10B981]" />
                    <span>End-to-end encrypted . Only members in this room can read messages.</span>
                  </p>
                </div>
              )}

              {activeMessages.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#384358] dark:text-[#B6B0A4]/75">
                  No messages yet
                </p>
              ) : (
                activeMessages.map((msg, msgIdx) => {
                  const prevMsg = msgIdx > 0 ? activeMessages[msgIdx - 1] : null;
                  const showSenderName =
                    activeConversation.isGroup &&
                    !msg.isOutgoing &&
                    (!prevMsg || prevMsg.isOutgoing || prevMsg.senderId !== msg.senderId);
                  const copyValue = msg.text ?? msg.media?.caption ?? '';
                  const pickerOpen = reactionPickerMsgId === msg.id;
                  const menuOpen = openMsgMenuId === msg.id;
                  const isEditing = editingMessageId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      style={{ animationDelay: `${Math.min(msgIdx * 30, 220)}ms` }}
                      className="mrdn-msg-enter group/msg relative flex flex-col gap-1.5"
                    >
                      {(() => {
                        const showDivider =
                          msgIdx === 0 ||
                          (prevMsg &&
                            new Date(msg.timestamp).toDateString() !==
                              new Date(prevMsg.timestamp).toDateString());
                        if (!showDivider) return null;
                        return (
                          <div className="my-2 flex items-center justify-center">
                            <span className="rounded-full border border-white/10 bg-[#1e2024]/80 px-3.5 py-1 font-mono text-[11px] font-semibold text-zinc-300 shadow-sm backdrop-blur-md">
                              {formatExactDate(msg.timestamp)}
                            </span>
                          </div>
                        );
                      })()}
                      {msgIdx === 0 && !msg.richCards?.length && (
                        <div aria-hidden="true" className="h-10" />
                      )}

                      {/* Straight, Flat-Aligned Rich Interactive Cards (Watch-Together, Audio Room, Game Invite) */}
                      {msg.richCards && msg.richCards.length > 0 ? (
                        <div className="my-1.5 flex items-end gap-2.5">
                          <div className="flex w-8 shrink-0 items-center justify-center">
                            <MonogramBadge
                              name={msg.senderName}
                              initials={msg.senderInitials}
                              tone={msg.senderTone ?? 'slate'}
                              sizeClassName="h-7 w-7"
                              textClassName="text-[9.5px]"
                            />
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col gap-2">
                            {showSenderName && (
                              <p className="pl-0.5 text-[11.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                                {msg.senderName}
                              </p>
                            )}
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              {msg.richCards.map((card) => {
                                if (card.kind === 'watch') {
                                  return (
                                    <button
                                      key={card.id}
                                      type="button"
                                      onClick={() => setWatchOpen(true)}
                                      className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-white/80 p-3 text-left backdrop-blur-xl transition-[transform,background-color,border-color] duration-150 hover:bg-white/90 active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#2B343B]/80 dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/60"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#541a2e] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4]">
                                          <Play className="h-3.5 w-3.5 fill-current" />
                                        </span>
                                        {card.isLive && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-[#b51a2b]/12 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#b51a2b] dark:bg-[#f43f5e]/15 dark:text-[#f43f5e]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#b51a2b] dark:bg-[#f43f5e]" />
                                            Live
                                          </span>
                                        )}
                                      </div>
                                      <div>
                                        <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                                          {card.title}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-[#384358] dark:text-[#B6B0A4]/75">
                                          {card.meta}
                                        </p>
                                      </div>
                                    </button>
                                  );
                                }
                                if (card.kind === 'audio') {
                                  return (
                                    <button
                                      key={card.id}
                                      type="button"
                                      onClick={() => handleStartCall(activeConversation, 'voice')}
                                      className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-white/80 p-3 text-left backdrop-blur-xl transition-[transform,background-color,border-color] duration-150 hover:bg-white/90 active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#2B343B]/80 dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/60"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#059669] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#10B981]">
                                          <Headphones className="h-3.5 w-3.5" />
                                        </span>
                                        <span
                                          aria-hidden="true"
                                          className="flex h-4 items-end gap-[2.5px]"
                                        >
                                          <span className="mrdn-eq-bar h-2.5 w-[2.5px] rounded-full bg-[#059669] dark:bg-[#10B981]" />
                                          <span
                                            style={{ animationDelay: '160ms' }}
                                            className="mrdn-eq-bar h-3.5 w-[2.5px] rounded-full bg-[#059669] dark:bg-[#10B981]"
                                          />
                                          <span
                                            style={{ animationDelay: '320ms' }}
                                            className="mrdn-eq-bar h-2 w-[2.5px] rounded-full bg-[#059669] dark:bg-[#10B981]"
                                          />
                                          <span
                                            style={{ animationDelay: '100ms' }}
                                            className="mrdn-eq-bar h-3 w-[2.5px] rounded-full bg-[#059669] dark:bg-[#10B981]"
                                          />
                                        </span>
                                      </div>
                                      <div>
                                        <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                                          {card.title}
                                        </p>
                                        <p className="mt-0.5 text-[11px] font-medium text-[#059669] dark:text-[#10B981]">
                                          {card.meta}
                                        </p>
                                      </div>
                                    </button>
                                  );
                                }
                                return (
                                  <button
                                    key={card.id}
                                    type="button"
                                    onClick={() => {
                                      setGamesInitialTab(
                                        card.title.toLowerCase().includes('game') ? 'chess' : 'ttt'
                                      );
                                      setGamesOpen(true);
                                    }}
                                    className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-white/80 p-3 text-left backdrop-blur-xl transition-[transform,background-color,border-color] duration-150 hover:bg-white/90 active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#2B343B]/80 dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/60"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC]">
                                        <LayoutGrid className="h-3.5 w-3.5" />
                                      </span>
                                      <span className="rounded-full border border-transparent bg-[#161e2f] px-2.5 py-0.5 text-[10.5px] font-semibold text-white dark:border-white/[0.09] dark:bg-[#B6B0A4] dark:text-[#1B1E23]">
                                        {card.ctaLabel ?? 'Join'}
                                      </span>
                                    </div>
                                    <div>
                                      <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                                        {card.title}
                                      </p>
                                      <p className="mt-0.5 text-[11px] text-[#384358] dark:text-[#B6B0A4]/75">
                                        {card.meta}
                                      </p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {isEditing && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  handleSaveEditMessage(msg);
                                }}
                                className="flex w-full max-w-[360px] flex-col gap-2 rounded-2xl border border-[#161e2f]/[0.10] bg-white/95 p-2.5 text-[#161e2f] shadow-lg backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#1B1E23]/95 dark:text-[#F2F0EC]"
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingDraft}
                                  onChange={(e) => setEditingDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleCancelEditMessage();
                                    }
                                  }}
                                  aria-label="Edit message text"
                                  className="w-full rounded-xl border border-[#161e2f]/[0.10] bg-[#161e2f]/[0.05] px-3 py-1.5 text-[13.5px] text-[#161e2f] outline-none placeholder:text-[#384358]/70 focus:border-[#541a2e]/50 dark:border-white/10 dark:bg-[#2B343B]/90 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
                                />
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={handleCancelEditMessage}
                                    className="rounded-lg border border-[#161e2f]/[0.1] px-2.5 py-1 text-[11.5px] font-medium text-[#384358] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/10 dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F2F0EC]"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={!editingDraft.trim()}
                                    className="rounded-lg bg-[#161e2f] px-2.5 py-1 text-[11.5px] font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white"
                                  >
                                    Save
                                  </button>
                                </div>
                              </form>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                title={formatExactDateTime(msg.timestamp)}
                                className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-zinc-200 backdrop-blur-sm"
                              >
                                <span>{formatExactTime(msg.timestamp)}</span>
                                {msg.edited && <span className="opacity-80">(edited)</span>}
                              </span>

                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`relative flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-[#24262a]/95 p-1 shadow-md transition-opacity duration-150 ${
                                  menuOpen
                                    ? 'opacity-100'
                                    : 'opacity-70 lg:opacity-0 lg:group-hover/msg:opacity-100 focus-within:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleStartEditMessage(msg)}
                                  aria-label="Edit"
                                  title="Edit"
                                  className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg)}
                                  aria-label="Delete"
                                  title="Delete"
                                  className="rounded-full p-1.5 text-rose-400 transition-colors hover:bg-white/10 hover:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {msg.reactions && msg.reactions.length > 0 && (
                              <div className="flex items-center gap-1.5">
                                {msg.reactions.map((pill) => (
                                  <button
                                    key={pill.emoji}
                                    type="button"
                                    onClick={() => handleToggleReaction(msg.id, pill.emoji)}
                                    aria-pressed={pill.reacted}
                                    className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[12px] font-semibold tabular-nums transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.94] ${
                                      pill.reacted
                                        ? 'border-[#ffa586]/50 bg-[#ffa586]/25 text-[#541a2e] dark:border-[#B6B0A4]/40 dark:bg-[#525E66]/45 dark:text-[#F2F0EC]'
                                        : 'border-[#161e2f]/[0.08] bg-white text-[#161e2f] hover:bg-[#161e2f]/[0.06] dark:border-white/[0.08] dark:bg-[#2B343B]/85 dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45'
                                    }`}
                                  >
                                    <span>{pill.emoji}</span>
                                    <span>{formatReactionCount(pill.count)}</span>
                                  </button>
                                ))}
                                {stories.filter((story) => !story.isMe).length === 0 &&
                                  discoverRooms.length === 0 && (
                                    <p className="py-8 text-center text-[13px] text-[#384358] dark:text-[#B6B0A4]">
                                      No activity yet
                                    </p>
                                  )}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : msg.isOutgoing ? (
                        <div className="flex w-full flex-col items-end gap-1">
                          <div className="flex w-full items-end justify-end gap-2.5">
                            {/* Compact inline ... trigger cleanly spaced outside bubble */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`relative mr-1.5 shrink-0 self-center transition-opacity duration-150 ${
                                menuOpen
                                  ? 'opacity-100'
                                  : 'opacity-70 lg:opacity-0 lg:group-hover/msg:opacity-100 focus-within:opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setReactionPickerMsgId(null);
                                  setOpenMsgMenuId(menuOpen ? null : msg.id);
                                }}
                                aria-label="Message actions"
                                aria-expanded={menuOpen}
                                title="Message actions"
                                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-white/95 text-[#384358] shadow-sm transition-colors hover:bg-black/[0.06] hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B]/92 dark:text-[#B6B0A4] dark:hover:bg-[#525E66]/35 dark:hover:text-[#F2F0EC]"
                              >
                                <MoreHorizontal className="h-3.5 w-3.5" />
                              </button>
                              {menuOpen && (
                                <div
                                  role="menu"
                                  className="mrdn-preview-in absolute bottom-full right-0 z-40 mb-1.5 w-36 rounded-xl border border-[#161e2f]/[0.08] bg-white/95 p-1 shadow-xl backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => handleStartEditMessage(msg)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => handleDeleteMessage(msg)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#b51a2b] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F43F5E] dark:hover:bg-[#525E66]/45"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setReplyingTo({
                                        messageId: msg.id,
                                        senderName: 'You',
                                        text: copyValue || 'Media',
                                      });
                                      setOpenMsgMenuId(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                  >
                                    <Reply className="h-3.5 w-3.5" />
                                    <span>Reply</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMsgMenuId(null);
                                      setReactionPickerMsgId(pickerOpen ? null : msg.id);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                  >
                                    <SmilePlus className="h-3.5 w-3.5" />
                                    <span>React</span>
                                  </button>
                                  {copyValue && (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        void handleCopyMessage(copyValue);
                                        setOpenMsgMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                    >
                                      <Copy className="h-3.5 w-3.5" />
                                      <span>Copy</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      handleTogglePinMessage(msg);
                                      setOpenMsgMenuId(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                  >
                                    <Pin className="h-3.5 w-3.5 rotate-45" />
                                    <span>
                                      {pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                        ? 'Unpin'
                                        : 'Pin'}
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="relative flex w-fit max-w-[72%] flex-col items-end gap-1">
                              {/* Floating Hover Action Toolbar (Discord-style compact mini bar) */}
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute bottom-full right-0 z-30 mb-1 hidden items-center gap-0.5 rounded-full border border-white/10 bg-[#24262a]/95 px-1.5 py-1 shadow-md backdrop-blur-xl transition-opacity duration-150 lg:inline-flex ${
                                  pickerOpen
                                    ? 'pointer-events-auto opacity-100'
                                    : 'pointer-events-none opacity-0 lg:group-hover/msg:pointer-events-auto lg:group-hover/msg:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReplyingTo({
                                      messageId: msg.id,
                                      senderName: 'You',
                                      text: copyValue || 'Media',
                                    })
                                  }
                                  aria-label="Reply"
                                  title="Reply"
                                  className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <Reply className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReactionPickerMsgId(pickerOpen ? null : msg.id)
                                  }
                                  aria-label="React"
                                  title="React"
                                  className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <SmilePlus className="h-3.5 w-3.5" />
                                </button>
                                {copyValue && (
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyMessage(copyValue)}
                                    aria-label="Copy"
                                    title="Copy"
                                    className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleTogglePinMessage(msg)}
                                  aria-label={
                                    pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                      ? 'Unpin'
                                      : 'Pin'
                                  }
                                  title={
                                    pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                      ? 'Unpin'
                                      : 'Pin'
                                  }
                                  className={`rounded-full p-1.5 transition-colors hover:bg-white/10 ${
                                    pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                      ? 'text-[#ffa586]'
                                      : 'text-zinc-300 hover:text-white'
                                  }`}
                                >
                                  <Pin className="h-3.5 w-3.5 rotate-45" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStartEditMessage(msg)}
                                  aria-label="Edit"
                                  title="Edit"
                                  className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg)}
                                  aria-label="Delete"
                                  title="Delete"
                                  className="rounded-full p-1.5 text-rose-400 transition-colors hover:bg-white/10 hover:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              {pickerOpen && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute bottom-full right-0 z-40 mb-9 flex items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-white px-2 py-1 shadow-xl dark:border-white/[0.10] dark:bg-[#2B343B]"
                                >
                                  {personalization.quickReactions.map((emoji) => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() => handleToggleReaction(msg.id, emoji)}
                                      className="flex h-6 w-6 items-center justify-center rounded-full text-[13px] transition-transform hover:scale-125"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {msg.media && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (msg.media?.mediaType === 'image') {
                                      setLightboxState({
                                        items: [
                                          {
                                            id: msg.id,
                                            label: msg.media.caption || 'Shared merisnap',
                                            gradient: 'linear-gradient(145deg, #252a36, #161922)',
                                            initials: profile.initials,
                                            url: msg.media.url,
                                            mediaType: 'image',
                                            filter: msg.media.filter,
                                          },
                                        ],
                                        index: 0,
                                      });
                                    }
                                  }}
                                  className="max-w-[260px] overflow-hidden rounded-[22px] border border-amber-400/25 bg-[#161922]"
                                >
                                  {msg.media.mediaType === 'video' ? (
                                    <video
                                      src={msg.media.url}
                                      controls
                                      playsInline
                                      style={{ filter: getCameraFilterCss(msg.media.filter) }}
                                      className="max-h-[280px] w-full object-cover"
                                    />
                                  ) : (
                                    <img
                                      src={msg.media.url}
                                      alt={msg.media.caption || 'Sent merisnap'}
                                      style={{ filter: getCameraFilterCss(msg.media.filter) }}
                                      className="max-h-[280px] w-full object-cover"
                                    />
                                  )}
                                </button>
                              )}
                              {isEditing ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSaveEditMessage(msg);
                                  }}
                                  className="flex min-w-[220px] max-w-full flex-col gap-2 rounded-2xl border border-[#161E2F]/15 bg-white/95 p-2.5 text-[#161E2F] shadow-lg backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#1B1E23]/95 dark:text-[#F2F0EC]"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingDraft}
                                    onChange={(e) => setEditingDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Escape') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleCancelEditMessage();
                                      }
                                    }}
                                    aria-label="Edit message text"
                                    className="w-full rounded-xl border border-[#161e2f]/[0.10] bg-[#161e2f]/[0.05] px-3 py-1.5 text-[13.5px] text-[#161e2f] outline-none placeholder:text-[#384358]/70 focus:border-[#541a2e]/50 dark:border-white/10 dark:bg-[#2B343B]/90 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
                                  />
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={handleCancelEditMessage}
                                      className="rounded-lg border border-[#161e2f]/[0.1] px-2.5 py-1 text-[11.5px] font-medium text-[#384358] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/10 dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F2F0EC]"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="submit"
                                      disabled={!editingDraft.trim()}
                                      className="rounded-lg bg-[#161e2f] px-2.5 py-1 text-[11.5px] font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white"
                                    >
                                      Save
                                    </button>
                                  </div>
                                </form>
                              ) : msg.text ? (
                                (() => {
                                  const isWatchInvite = /^Started a Watch-Together room/i.test(msg.text);
                                  const isGameInvite = /^Invited you to Play Game/i.test(msg.text);
                                  const isPollMsg = /^\[POLL\]\s*/i.test(msg.text);
                                  const specialMsg = parseSpecialMessage(msg.text);
                                  if (specialMsg) {
                                    return (
                                      <SpecialMessageCard
                                        parsed={specialMsg}
                                        messageId={msg.id}
                                        syncedPaidSlots={msg.splitPaid}
                                        syncedRsvp={msg.rsvps ? msg.rsvps.includes(currentUserId) : undefined}
                                        syncedRsvpCount={msg.rsvps?.length}
                                        onTogglePaid={(slot) => {
                                          if (currentUserId && activeConversation.id && !msg.id.startsWith('tmp-')) {
                                            void toggleMessageSplitPaid(activeConversation.id, msg.id, slot).catch(() => {});
                                          }
                                        }}
                                        onToggleRsvp={() => {
                                          if (currentUserId && activeConversation.id && !msg.id.startsWith('tmp-')) {
                                            void toggleMessageRsvp(activeConversation.id, msg.id, currentUserId).catch(() => {});
                                          }
                                        }}
                                        onHugBack={() => handleToggleReaction(msg.id, '❤️')}
                                        footer={
                                          <span className="mt-2 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-70">
                                            <span>{formatExactTime(msg.timestamp)}</span>
                                            {msg.deliveryState === 'sending' ? (
                                              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                                            ) : msg.deliveryState === 'seen' || msg.read ? (
                                              <CheckCheck className="h-3 w-3 text-[#34D399]" />
                                            ) : (
                                              <Check className="h-3 w-3 opacity-85" />
                                            )}
                                          </span>
                                        }
                                      />
                                    );
                                  }
                                  if (isPollMsg) {
                                    const parts = msg.text.replace(/^\[POLL\]\s*/i, '').split('|').map((p) => p.trim()).filter(Boolean);
                                    const q = parts[0] || 'Quick Poll';
                                    const opts = parts.slice(1);
                                    const serverVotes = msg.pollVotes ?? {};
                                    const mergedVotes =
                                      typeof pollVotes[msg.id] === 'number'
                                        ? { ...serverVotes, [currentUserId]: pollVotes[msg.id] }
                                        : serverVotes;
                                    const totalVotes = Object.keys(mergedVotes).length;
                                    const myVoteIdx = mergedVotes[currentUserId];
                                    const hasVoted = typeof myVoteIdx === 'number';
                                    return (
                                      <div className="w-[248px] max-w-full rounded-2xl border border-[#161E2F]/15 bg-white/85 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] backdrop-blur-xl dark:border-[#B6B0A4]/30 dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
                                        <div className="mb-1.5 flex items-center justify-between gap-2">
                                          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
                                            <ListChecks className="h-3.5 w-3.5" />
                                            Quick Poll
                                          </span>
                                          <span className="font-mono text-[10px] text-[#384358] dark:text-[#B6B0A4]">
                                            {totalVotes > 0 ? `${totalVotes} vote${totalVotes === 1 ? '' : 's'}` : 'Tap to vote'}
                                          </span>
                                        </div>
                                        <p className="text-[13px] font-semibold leading-snug text-[#161E2F] dark:text-[#F2F0EC]">
                                          {q}
                                        </p>
                                        <div className="mt-2.5 space-y-1.5">
                                          {opts.map((opt, idx) => {
                                            const picked = myVoteIdx === idx;
                                            const optVotes = Object.values(mergedVotes).filter((v) => v === idx).length;
                                            const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                                            return (
                                              <button
                                                key={`${opt}-${idx}`}
                                                type="button"
                                                onClick={() => {
                                                  triggerHaptic(8);
                                                  setPollVotes((prev) => ({ ...prev, [msg.id]: idx }));
                                                  if (currentUserId && activeConversation.id && !msg.id.startsWith('tmp-')) {
                                                    void toggleMessagePollVote(activeConversation.id, msg.id, currentUserId, idx).catch(() => {});
                                                  }
                                                }}
                                                className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-[12px] font-medium transition-colors ${
                                                  picked
                                                    ? 'border-[#161E2F]/40 bg-[#161E2F]/10 text-[#161E2F] dark:border-[#B6B0A4]/60 dark:bg-[#525E66]/45 dark:text-[#F2F0EC]'
                                                    : 'border-[#161E2F]/10 bg-white/60 text-[#384358] hover:border-[#161E2F]/25 dark:border-white/[0.08] dark:bg-[#2B343B]/70 dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                                                }`}
                                              >
                                                {hasVoted && (
                                                  <span
                                                    aria-hidden="true"
                                                    style={{ width: `${pct}%` }}
                                                    className="pointer-events-none absolute inset-y-0 left-0 bg-[#161E2F]/10 transition-[width] duration-300 dark:bg-[#B6B0A4]/20"
                                                  />
                                                )}
                                                <span className="relative z-10 flex items-center justify-between gap-2">
                                                  <span className="truncate">{opt}</span>
                                                  {hasVoted && (
                                                    <span className="shrink-0 font-mono text-[10.5px] tabular-nums">
                                                      {pct}%
                                                    </span>
                                                  )}
                                                </span>
                                              </button>
                                            );
                                          })}
                                        </div>
                                        <span className="mt-2 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-70">
                                          <span>{formatExactTime(msg.timestamp)}</span>
                                          {msg.deliveryState === 'seen' || msg.read ? (
                                            <CheckCheck className="h-3 w-3 text-[#34D399]" />
                                          ) : (
                                            <Check className="h-3 w-3 opacity-85" />
                                          )}
                                        </span>
                                      </div>
                                    );
                                  }
                                  if (isWatchInvite || isGameInvite) {
                                    return (
                                      <div
                                        onClick={() => handleMessageDoubleTap(msg.id)}
                                        className="relative w-[240px] max-w-full overflow-hidden rounded-2xl border border-[#161E2F]/15 bg-white/85 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.12)] backdrop-blur-xl dark:border-[#B6B0A4]/30 dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:shadow-[0_10px_26px_rgba(0,0,0,0.32)]"
                                      >
                                        {heartBurstMsgId === msg.id && (
                                          <span
                                            key={heartBurstKey}
                                            className="mrdn-burst-pop pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-3xl"
                                          >
                                            ❤️
                                          </span>
                                        )}
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
                                            {isWatchInvite ? (
                                              <Tv className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                                            ) : (
                                              <Gamepad2 className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                                            )}
                                            {isWatchInvite ? 'Watch-Together' : 'Game Arcade'}
                                          </span>
                                          <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669] dark:bg-[#10B981]" />
                                            Live
                                          </span>
                                        </div>
                                        <p className="mt-1.5 text-[11.5px] leading-snug text-[#384358] dark:text-[#B6B0A4]">
                                          {isWatchInvite
                                            ? 'Synced YouTube & OTT theater is open.'
                                            : 'Chess, Tic-Tac-Toe & RPS ready to play.'}
                                        </p>
                                        <button
                                          type="button"
                                          onClick={(ev) => {
                                            ev.stopPropagation();
                                            triggerHaptic(10);
                                            if (isWatchInvite) setWatchOpen(true);
                                            else setGamesOpen(true);
                                          }}
                                          className="mt-2.5 inline-flex h-8 w-full items-center justify-center rounded-xl bg-[#161e2f] text-[12px] font-semibold text-white transition-transform active:scale-[0.96] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                                        >
                                          {isWatchInvite ? 'Join Room' : 'Play Now'}
                                        </button>
                                        <span
                                          title={formatExactDateTime(msg.timestamp)}
                                          className="mt-1.5 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-75"
                                        >
                                          <span>{formatExactTime(msg.timestamp)}</span>
                                          {msg.deliveryState === 'sending' ? (
                                            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                                          ) : msg.deliveryState === 'seen' || msg.read ? (
                                            <CheckCheck className="h-3 w-3 text-[#34D399]" />
                                          ) : (
                                            <Check className="h-3 w-3 opacity-85" />
                                          )}
                                        </span>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div
                                      onClick={() => handleMessageDoubleTap(msg.id)}
                                      className={`relative w-full cursor-pointer break-words [overflow-wrap:anywhere] rounded-2xl border border-[#161E2F]/15 bg-[#161E2F]/85 ${bubblePadClass} ${msgTextClass} text-white shadow-[0_6px_18px_rgba(22,30,47,0.16)] backdrop-blur-xl dark:border-[#B6B0A4]/30 dark:bg-[#525E66]/70 dark:text-[#F2F0EC] dark:shadow-[0_6px_18px_rgba(0,0,0,0.22)]`}
                                    >
                                      {heartBurstMsgId === msg.id && (
                                        <span
                                          key={heartBurstKey}
                                          className="mrdn-burst-pop pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-3xl"
                                        >
                                          ❤️
                                        </span>
                                      )}
                                      {msg.replyTo && (
                                        <div className="mb-1.5 border-l-2 border-[#ffa586]/80 pl-2 text-[11.5px] text-white/80 dark:border-[#B6B0A4]/70 dark:text-[#B6B0A4]">
                                          <span className="font-semibold text-[#ffa586] dark:text-[#F2F0EC]">
                                            {msg.replyTo.senderName}
                                          </span>
                                          <p className="truncate opacity-85">{msg.replyTo.text}</p>
                                        </div>
                                      )}
                                      <p>{renderMessageWithMentions(msg.text, accentMeta.outgoingMentionClass)}</p>
                                      <span
                                        title={formatExactDateTime(msg.timestamp)}
                                        className="mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-75"
                                      >
                                        <span>{formatExactTime(msg.timestamp)}</span>
                                        {msg.edited && <span>(edited)</span>}
                                        {msg.deliveryState === 'sending' ? (
                                          <span
                                            aria-label="Sending"
                                            className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-current opacity-80"
                                          />
                                        ) : msg.deliveryState === 'failed' ? (
                                          <button
                                            type="button"
                                            onClick={(ev) => {
                                              ev.stopPropagation();
                                              handleRetryMessage(msg);
                                            }}
                                            className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[9.5px] font-semibold text-rose-200 hover:bg-rose-500/35"
                                          >
                                            <RotateCcw className="h-2.5 w-2.5" />
                                            Retry
                                          </button>
                                        ) : msg.deliveryState === 'seen' || msg.read ? (
                                          <CheckCheck
                                            aria-label="Seen"
                                            className="h-3 w-3 text-[#34D399]"
                                          />
                                        ) : (
                                          <Check
                                            aria-label="Sent"
                                            className="h-3 w-3 opacity-85"
                                          />
                                        )}
                                      </span>
                                    </div>
                                  );
                                })()
                              ) : null}
                              {msg.voiceDuration && (
                                <div className="flex w-[220px] items-center gap-2.5 rounded-2xl border border-[#161E2F]/15 bg-[#161E2F]/85 px-3 py-2.5 text-white shadow-[0_6px_18px_rgba(22,30,47,0.16)] backdrop-blur-xl dark:border-[#B6B0A4]/30 dark:bg-[#525E66]/70 dark:text-[#F2F0EC] dark:shadow-[0_6px_18px_rgba(0,0,0,0.22)]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPlayingVoiceMsgId((cur) => (cur === msg.id ? null : msg.id))
                                    }
                                    aria-label={
                                      playingVoiceMsgId === msg.id
                                        ? 'Pause voice note'
                                        : 'Play voice note'
                                    }
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#161e2f] transition-transform active:scale-95 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                                  >
                                    {playingVoiceMsgId === msg.id ? (
                                      <Pause className="h-3.5 w-3.5 fill-current" />
                                    ) : (
                                      <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                                    )}
                                  </button>
                                  <div
                                    aria-hidden="true"
                                    className="flex flex-1 items-center gap-[3px]"
                                  >
                                    {[10, 18, 12, 22, 16, 20, 10, 15, 19, 12, 8, 14].map(
                                      (h, i) => (
                                        <span
                                          key={i}
                                          style={{
                                            height: `${h}px`,
                                            animationDelay: `${i * 75}ms`,
                                          }}
                                          className={`w-[3px] flex-1 rounded-full ${
                                            playingVoiceMsgId === msg.id
                                              ? 'mrdn-eq-bar bg-[#34d399] dark:bg-[#10B981]'
                                              : 'bg-white/60 dark:bg-[#B6B0A4]/75'
                                          }`}
                                        />
                                      )
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setVoiceSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
                                    }
                                    aria-label="Toggle voice speed"
                                    className="shrink-0 rounded-full bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white dark:bg-[#1B1E23]/60 dark:text-[#F2F0EC]"
                                  >
                                    {voiceSpeed}x
                                  </button>
                                  <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-white/85 dark:text-[#B6B0A4]">
                                    {msg.voiceDuration}
                                  </span>
                                </div>
                              )}
                              {msg.gameInvite && (
                                <div className="flex w-[240px] flex-col gap-2.5 rounded-2xl border border-[#ffa586]/50 bg-white/80 p-3 text-left backdrop-blur-xl shadow-[0_6px_18px_rgba(22,30,47,0.08)] dark:border-[#B6B0A4]/30 dark:bg-[#525E66]/70 dark:shadow-[0_6px_18px_rgba(0,0,0,0.2)]">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                                      <Gamepad2 className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                                      {msg.gameInvite.gameName}
                                    </span>
                                    <span className="rounded-full bg-[#ffa586]/25 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#541a2e] dark:bg-white/[0.08] dark:text-[#B6B0A4]">
                                      Invite
                                    </span>
                                  </div>
                                  <p className="font-mono text-[11.5px] font-medium tabular-nums text-[#384358] dark:text-[#B6B0A4]">
                                    {msg.gameInvite.scoreLabel}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAcceptGameInvite(msg.id, msg.gameInvite!.gameId)
                                    }
                                    className="w-full rounded-xl bg-[#161e2f] py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                                  >
                                    {msg.gameInvite.accepted ? 'Play Again' : 'Accept / Play'}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {msg.reactions && msg.reactions.length > 0 && (
                            <div className="flex items-center gap-1 pr-0.5">
                              {msg.reactions.map((pill) => (
                                <button
                                  key={pill.emoji}
                                  type="button"
                                  onClick={() => handleToggleReaction(msg.id, pill.emoji)}
                                  className={`inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold tabular-nums ${
                                    pill.reacted
                                      ? 'border-[#ffa586]/50 bg-[#ffa586]/25 text-[#541a2e] dark:border-[#B6B0A4]/40 dark:bg-[#525E66]/45 dark:text-[#F2F0EC]'
                                      : 'border-[#161e2f]/[0.08] bg-white text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B]/85 dark:text-[#F2F0EC]'
                                  }`}
                                >
                                  <span>{pill.emoji}</span>
                                  <span>{formatReactionCount(pill.count)}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex w-full items-end gap-2.5">
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="relative flex w-8 shrink-0 items-center justify-center"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setAvatarMenuMsgId((cur) => (cur === msg.id ? null : msg.id))
                              }
                              aria-label={`${msg.senderName} actions`}
                              title={`Message or view ${msg.senderName}`}
                              className="rounded-full transition-transform hover:scale-105 active:scale-95"
                            >
                              <MonogramBadge
                                name={msg.senderName}
                                initials={msg.senderInitials}
                                tone={msg.senderTone ?? 'slate'}
                                sizeClassName="h-8 w-8"
                                textClassName="text-[10px]"
                              />
                            </button>
                            {avatarMenuMsgId === msg.id && (
                              <div
                                role="menu"
                                className="mrdn-preview-in absolute bottom-full left-0 z-40 mb-1.5 w-44 rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-1.5 shadow-xl backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95"
                              >
                                <p className="truncate px-2.5 py-1 text-[11.5px] font-bold text-[#161e2f] dark:text-[#F2F0EC]">
                                  {msg.senderName}
                                </p>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() =>
                                    handleOpenDirectMessage({
                                      name: msg.senderName,
                                      initials: msg.senderInitials,
                                      tone: msg.senderTone,
                                      isOnline: false,
                                    })
                                  }
                                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-[12px] font-semibold text-[#4752C4] transition-colors hover:bg-[#5865F2]/12 dark:text-[#C9CDFB] dark:hover:bg-[#5865F2]/25"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>Message</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() =>
                                    handleOpenUserProfile({
                                      name: msg.senderName,
                                      initials: msg.senderInitials,
                                      tone: msg.senderTone,
                                      isOnline: false,
                                    })
                                  }
                                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                >
                                  <User className="h-3.5 w-3.5" />
                                  <span>View Profile</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                            {showSenderName && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenUserProfile({
                                    name: msg.senderName,
                                    initials: msg.senderInitials,
                                    tone: msg.senderTone,
                                    isOnline: false,
                                  });
                                }}
                                className="pl-1 text-[11.5px] font-semibold text-[#384358] transition-colors hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-white"
                              >
                                {msg.senderName}
                              </button>
                            )}

                            <div className="flex w-full items-end gap-2">
                              <div className="relative flex w-fit max-w-[72%] flex-col items-start gap-1.5">
                                {/* Floating Hover Action Toolbar (Discord-style compact mini bar) */}
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className={`absolute bottom-full left-0 z-30 mb-1 hidden items-center gap-0.5 rounded-full border border-white/10 bg-[#24262a]/95 px-1.5 py-1 shadow-md backdrop-blur-xl transition-opacity duration-150 lg:inline-flex ${
                                    pickerOpen
                                      ? 'pointer-events-auto opacity-100'
                                      : 'pointer-events-none opacity-0 lg:group-hover/msg:pointer-events-auto lg:group-hover/msg:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReplyingTo({
                                        messageId: msg.id,
                                        senderName: msg.senderName,
                                        text: copyValue,
                                      })
                                    }
                                    aria-label="Reply"
                                    title="Reply"
                                    className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                  >
                                    <Reply className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReactionPickerMsgId(pickerOpen ? null : msg.id)
                                    }
                                    aria-label="React"
                                    title="React"
                                    className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                  >
                                    <SmilePlus className="h-3.5 w-3.5" />
                                  </button>
                                  {copyValue && (
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyMessage(copyValue)}
                                      aria-label="Copy"
                                      title="Copy"
                                      className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                    >
                                      <Copy className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePinMessage(msg)}
                                    aria-label={
                                      pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                        ? 'Unpin'
                                        : 'Pin'
                                    }
                                    title={
                                      pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                        ? 'Unpin'
                                        : 'Pin'
                                    }
                                    className={`rounded-full p-1.5 transition-colors hover:bg-white/10 ${
                                      pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                        ? 'text-[#ffa586]'
                                        : 'text-zinc-300 hover:text-white'
                                    }`}
                                  >
                                    <Pin className="h-3.5 w-3.5 rotate-45" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditMessage(msg)}
                                    aria-label="Edit"
                                    title="Edit"
                                    className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMessage(msg)}
                                    aria-label="Delete"
                                    title="Delete"
                                    className="rounded-full p-1.5 text-rose-400 transition-colors hover:bg-white/10 hover:text-rose-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                {pickerOpen && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="absolute bottom-full left-0 z-40 mb-9 flex items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-white px-2 py-1 shadow-xl dark:border-white/[0.10] dark:bg-[#2B343B]"
                                  >
                                    {personalization.quickReactions.map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => handleToggleReaction(msg.id, emoji)}
                                        className="flex h-6 w-6 items-center justify-center rounded-full text-[13px] transition-transform hover:scale-125"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {isEditing ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      handleSaveEditMessage(msg);
                                    }}
                                    className="flex min-w-[220px] max-w-full flex-col gap-2 rounded-2xl border border-[#161e2f]/[0.10] bg-white/95 p-2.5 text-[#161e2f] shadow-lg backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#1B1E23]/95 dark:text-[#F2F0EC]"
                                  >
                                    <input
                                      type="text"
                                      autoFocus
                                      value={editingDraft}
                                      onChange={(e) => setEditingDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Escape') {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          handleCancelEditMessage();
                                        }
                                      }}
                                      aria-label="Edit message text"
                                      className="w-full rounded-xl border border-[#161e2f]/[0.10] bg-[#161e2f]/[0.05] px-3 py-1.5 text-[13.5px] text-[#161e2f] outline-none placeholder:text-[#384358]/70 focus:border-[#541a2e]/50 dark:border-white/10 dark:bg-[#2B343B]/90 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
                                    />
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={handleCancelEditMessage}
                                        className="rounded-lg border border-[#161e2f]/[0.1] px-2.5 py-1 text-[11.5px] font-medium text-[#384358] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/10 dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F2F0EC]"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="submit"
                                        disabled={!editingDraft.trim()}
                                        className="rounded-lg bg-[#161e2f] px-2.5 py-1 text-[11.5px] font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white"
                                      >
                                        Save
                                      </button>
                                    </div>
                                  </form>
                                ) : msg.isAiCoHost ? (
                                  <div className="w-full break-words [overflow-wrap:anywhere] rounded-2xl border border-[#ffa586]/50 bg-white/80 px-4 py-3 text-[13.5px] leading-snug text-[#161e2f] shadow-[0_6px_18px_rgba(22,30,47,0.08)] backdrop-blur-xl dark:border-[#B6B0A4]/30 dark:bg-[#2B343B]/80 dark:text-[#F2F0EC] dark:shadow-[0_8px_22px_rgba(0,0,0,0.24)]">
                                    <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
                                      <Sparkles className="h-3.5 w-3.5" />
                                      <span>Meridian Co-Host</span>
                                    </div>
                                    <p>{msg.text}</p>
                                    <span
                                      title={formatExactDateTime(msg.timestamp)}
                                      className="mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-65"
                                    >
                                      <span>{formatExactTime(msg.timestamp)}</span>
                                      {msg.edited && <span>(edited)</span>}
                                    </span>
                                  </div>
                                ) : msg.text ? (
                                  (() => {
                                    const isPollMsg = /^\[POLL\]\s*/i.test(msg.text);
                                    const specialMsg = parseSpecialMessage(msg.text);
                                    if (specialMsg) {
                                      return (
                                        <SpecialMessageCard
                                          parsed={specialMsg}
                                          messageId={msg.id}
                                          syncedPaidSlots={msg.splitPaid}
                                          syncedRsvp={msg.rsvps ? msg.rsvps.includes(currentUserId) : undefined}
                                          syncedRsvpCount={msg.rsvps?.length}
                                          onTogglePaid={(slot) => {
                                            if (currentUserId && activeConversation.id && !msg.id.startsWith('tmp-')) {
                                              void toggleMessageSplitPaid(activeConversation.id, msg.id, slot).catch(() => {});
                                            }
                                          }}
                                          onToggleRsvp={() => {
                                            if (currentUserId && activeConversation.id && !msg.id.startsWith('tmp-')) {
                                              void toggleMessageRsvp(activeConversation.id, msg.id, currentUserId).catch(() => {});
                                            }
                                          }}
                                          onHugBack={() => handleToggleReaction(msg.id, '❤️')}
                                          footer={
                                            <span className="mt-2 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-65">
                                              <span>{formatExactTime(msg.timestamp)}</span>
                                            </span>
                                          }
                                        />
                                      );
                                    }
                                    if (isPollMsg) {
                                      const parts = msg.text.replace(/^\[POLL\]\s*/i, '').split('|').map((p) => p.trim()).filter(Boolean);
                                      const q = parts[0] || 'Quick Poll';
                                      const opts = parts.slice(1);
                                      const myVoteIdx = pollVotes[msg.id];
                                      const hasVoted = typeof myVoteIdx === 'number';
                                      return (
                                        <div className="w-[248px] max-w-full rounded-2xl border border-[#161e2f]/[0.08] bg-white/85 p-3.5 text-left text-[#161E2F] shadow-[0_6px_18px_rgba(22,30,47,0.08)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/90 dark:text-[#F2F0EC]">
                                          <div className="mb-1.5 flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#541a2e] dark:text-[#B6B0A4]">
                                              <ListChecks className="h-3.5 w-3.5" />
                                              Quick Poll
                                            </span>
                                            <span className="font-mono text-[10px] text-[#384358] dark:text-[#B6B0A4]">
                                              {hasVoted ? '1 vote' : 'Tap to vote'}
                                            </span>
                                          </div>
                                          <p className="text-[13px] font-semibold leading-snug">{q}</p>
                                          <div className="mt-2.5 space-y-1.5">
                                            {opts.map((opt, idx) => {
                                              const picked = myVoteIdx === idx;
                                              const pct = picked ? 100 : 0;
                                              return (
                                                <button
                                                  key={`${opt}-${idx}`}
                                                  type="button"
                                                  onClick={() => {
                                                    triggerHaptic(8);
                                                    setPollVotes((prev) => ({ ...prev, [msg.id]: idx }));
                                                  }}
                                                  className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-[12px] font-medium transition-colors ${
                                                    picked
                                                      ? 'border-[#161E2F]/40 bg-[#161E2F]/10 text-[#161E2F] dark:border-[#B6B0A4]/60 dark:bg-[#525E66]/45 dark:text-[#F2F0EC]'
                                                      : 'border-[#161E2F]/10 bg-white/60 text-[#384358] dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:text-[#B6B0A4]'
                                                  }`}
                                                >
                                                  {hasVoted && (
                                                    <span
                                                      aria-hidden="true"
                                                      style={{ width: `${pct}%` }}
                                                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#161E2F]/10 transition-[width] duration-300 dark:bg-[#B6B0A4]/20"
                                                    />
                                                  )}
                                                  <span className="relative z-10 flex items-center justify-between gap-2">
                                                    <span className="truncate">{opt}</span>
                                                    {hasVoted && <span className="shrink-0 font-mono text-[10.5px] tabular-nums">{pct}%</span>}
                                                  </span>
                                                </button>
                                              );
                                            })}
                                          </div>
                                          <span className="mt-2 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-65">
                                            <span>{formatExactTime(msg.timestamp)}</span>
                                          </span>
                                        </div>
                                      );
                                    }
                                    return (
                                      <div
                                        onClick={() => handleMessageDoubleTap(msg.id)}
                                        className={`relative w-full cursor-pointer break-words [overflow-wrap:anywhere] rounded-2xl border border-[#161e2f]/[0.08] bg-white/80 ${bubblePadClass} ${msgTextClass} text-[#161e2f] shadow-[0_6px_18px_rgba(22,30,47,0.08)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/80 dark:text-[#F2F0EC] dark:shadow-[0_6px_18px_rgba(0,0,0,0.2)]`}
                                      >
                                        {heartBurstMsgId === msg.id && (
                                          <span
                                            key={heartBurstKey}
                                            className="mrdn-burst-pop pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-3xl"
                                          >
                                            ❤️
                                          </span>
                                        )}
                                        <p>{renderMessageWithMentions(msg.text, accentMeta.mentionClass)}</p>
                                        <span
                                          title={formatExactDateTime(msg.timestamp)}
                                          className="mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums opacity-65"
                                        >
                                          <span>{formatExactTime(msg.timestamp)}</span>
                                          {msg.edited && <span>(edited)</span>}
                                        </span>
                                      </div>
                                    );
                                  })()
                                ) : null}

                                {msg.gameInvite && (
                                  <div className="flex w-[240px] flex-col gap-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-white/80 p-3 text-left shadow-[0_6px_18px_rgba(22,30,47,0.08)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]/80 dark:shadow-[0_6px_18px_rgba(0,0,0,0.2)]">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="flex items-center gap-2 text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                                        <Gamepad2 className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                                        {msg.gameInvite.gameName}
                                      </span>
                                      <span className="rounded-full bg-[#059669]/12 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                                        Live
                                      </span>
                                    </div>
                                    <p className="font-mono text-[11.5px] font-medium tabular-nums text-[#384358] dark:text-[#B6B0A4]">
                                      {msg.gameInvite.scoreLabel}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAcceptGameInvite(msg.id, msg.gameInvite!.gameId)
                                      }
                                      className="w-full rounded-xl bg-[#161e2f] py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                                    >
                                      {msg.gameInvite.accepted ? 'Play Again' : 'Accept / Play'}
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Compact inline ... trigger (never shrinks bubble below max-w-[72%]) */}
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`relative shrink-0 self-center transition-opacity duration-150 ${
                                  menuOpen
                                    ? 'opacity-100'
                                    : 'opacity-70 lg:opacity-0 lg:group-hover/msg:opacity-100 focus-within:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReactionPickerMsgId(null);
                                    setOpenMsgMenuId(menuOpen ? null : msg.id);
                                  }}
                                  aria-label="Message actions"
                                  aria-expanded={menuOpen}
                                  title="Message actions"
                                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-white/95 text-[#384358] shadow-sm transition-colors hover:bg-black/[0.06] hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B]/92 dark:text-[#B6B0A4] dark:hover:bg-[#525E66]/35 dark:hover:text-[#F2F0EC]"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </button>
                                {menuOpen && (
                                  <div
                                    role="menu"
                                    className="mrdn-preview-in absolute bottom-full left-0 z-40 mb-1.5 w-36 rounded-xl border border-[#161e2f]/[0.08] bg-white/95 p-1 shadow-xl backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => handleStartEditMessage(msg)}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => handleDeleteMessage(msg)}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#b51a2b] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F43F5E] dark:hover:bg-[#525E66]/45"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      <span>Delete</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setReplyingTo({
                                          messageId: msg.id,
                                          senderName: msg.senderName,
                                          text: copyValue,
                                        });
                                        setOpenMsgMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                    >
                                      <Reply className="h-3.5 w-3.5" />
                                      <span>Reply</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMsgMenuId(null);
                                        setReactionPickerMsgId(pickerOpen ? null : msg.id);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                    >
                                      <SmilePlus className="h-3.5 w-3.5" />
                                      <span>React</span>
                                    </button>
                                    {copyValue && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          void handleCopyMessage(copyValue);
                                          setOpenMsgMenuId(null);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                      >
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>Copy</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        handleTogglePinMessage(msg);
                                        setOpenMsgMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45"
                                    >
                                      <Pin className="h-3.5 w-3.5 rotate-45" />
                                      <span>
                                        {pinnedMsgByConv[activeConversation.id]?.id === msg.id
                                          ? 'Unpin'
                                          : 'Pin'}
                                      </span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {msg.reactions && msg.reactions.length > 0 && (
                              <div className="flex items-center gap-1 pl-1">
                                {msg.reactions.map((pill) => (
                                  <button
                                    key={pill.emoji}
                                    type="button"
                                    onClick={() => handleToggleReaction(msg.id, pill.emoji)}
                                    className={`inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold tabular-nums ${
                                      pill.reacted
                                        ? 'border-[#ffa586]/50 bg-[#ffa586]/25 text-[#541a2e] dark:border-[#B6B0A4]/40 dark:bg-[#525E66]/45 dark:text-[#F2F0EC]'
                                        : 'border-[#161e2f]/[0.08] bg-white text-[#161e2f] dark:border-white/[0.08] dark:bg-[#2B343B]/85 dark:text-[#F2F0EC]'
                                    }`}
                                  >
                                    <span>{pill.emoji}</span>
                                    <span>{formatReactionCount(pill.count)}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Floating Jump-to-Latest Pill */}
          {showJumpToBottom && hasActiveConversation && (
            <button
              type="button"
              onClick={() => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
                setShowJumpToBottom(false);
              }}
              aria-label="Jump to latest message"
              className="mrdn-preview-in absolute bottom-3 left-1/2 z-30 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/85 bg-white/90 px-3.5 text-[11.5px] font-semibold text-[#161e2f] shadow-lg backdrop-blur-xl transition-transform active:scale-[0.95] dark:border-[#B6B0A4]/25 dark:bg-[#1B1E23]/95 dark:text-[#F2F0EC]"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[#541a2e] dark:text-[#B6B0A4]" />
              <span>Latest</span>
            </button>
          )}
          </div>

          {/* Live Now 40px Mini-Player Bar (Music Listen Along / Watch-Together / Minimized Call) */}
          {(miniPlayer || activeCall?.isMinimized) && (
            <div className="mrdn-preview-in relative z-20 mx-4 mb-1 flex h-10 shrink-0 items-center justify-between gap-2.5 rounded-full border border-white/85 bg-white/70 px-3 shadow-sm backdrop-blur-2xl dark:border-white/[0.10] dark:bg-[#1B1E23]/88 dark:shadow-lg sm:mx-6">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex h-3.5 items-end gap-[2px] shrink-0"
                >
                  <span className="mrdn-eq-bar h-2 w-[2px] rounded-full bg-[#059669] dark:bg-[#10B981]" />
                  <span
                    style={{ animationDelay: '140ms' }}
                    className="mrdn-eq-bar h-3.5 w-[2px] rounded-full bg-[#059669] dark:bg-[#10B981]"
                  />
                  <span
                    style={{ animationDelay: '280ms' }}
                    className="mrdn-eq-bar h-2.5 w-[2px] rounded-full bg-[#059669] dark:bg-[#10B981]"
                  />
                </span>
                <p className="truncate text-[12px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                  {activeCall?.isMinimized
                    ? `In call . ${activeCall.name}`
                    : miniPlayer?.title}
                </p>
                {miniPlayer && !activeCall?.isMinimized && (
                  <span className="hidden truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]/75 sm:inline">
                    {miniPlayer.subtitle}
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {miniPlayer && !activeCall?.isMinimized && (
                  <button
                    type="button"
                    onClick={() =>
                      setMiniPlayer((prev) => (prev ? { ...prev, muted: !prev.muted } : null))
                    }
                    aria-label={miniPlayer.muted ? 'Unmute mini player' : 'Mute mini player'}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.05] text-[#161e2f] hover:bg-black/[0.10] dark:bg-white/[0.08] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/50"
                  >
                    {miniPlayer.muted ? (
                      <VolumeX className="h-3.5 w-3.5 text-[#b51a2b] dark:text-[#F43F5E]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (activeCall?.isMinimized) {
                      setActiveCall((prev) => (prev ? { ...prev, isMinimized: false } : null));
                    } else if (miniPlayer?.kind === 'watch') {
                      setWatchOpen(true);
                    } else {
                      handleOpenProfile('me');
                    }
                  }}
                  className="rounded-full bg-[#161e2f] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                >
                  Return
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeCall?.isMinimized) {
                      setActiveCall(null);
                    } else {
                      setMiniPlayer(null);
                    }
                  }}
                  aria-label="Dismiss mini player"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#161e2f] dark:text-[#B6B0A4]/75 dark:hover:bg-[#525E66]/35 dark:hover:text-[#F2F0EC]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Bottom Composer Pill Bar with Reply Preview, Inline Voice Note Recorder & Smooth Send Swap */}
          <div
            aria-hidden={showActiveChatLockOverlay || undefined}
            className={`relative z-20 shrink-0 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-2 transition-[transform,opacity] duration-200 sm:px-6 sm:pb-[calc(env(safe-area-inset-bottom)+1.25rem)] ${
              showActiveChatLockOverlay ? 'pointer-events-none select-none opacity-45 blur-sm' : ''
            }`}
          >
            {replyingTo && (
              <div className="mrdn-preview-in mb-2 flex items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/65 px-3.5 py-2 text-[12px] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]">
                <div className="min-w-0 flex-1 border-l-2 border-[#541a2e] pl-2.5 dark:border-[#B6B0A4]">
                  <span className="font-semibold text-[#541a2e] dark:text-[#B6B0A4]">
                    Replying to {replyingTo.senderName}
                  </span>
                  <p className="truncate text-[#384358] dark:text-[#B6B0A4]">{replyingTo.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  aria-label="Cancel reply"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#161e2f] dark:text-[#B6B0A4]/75 dark:hover:bg-[#525E66]/35 dark:hover:text-[#F2F0EC]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Opt-in @meridian AI Co-Host quick prompt chips */}
            {hasActiveConversation && /@meridian/i.test(draft) && (
              <div className="mrdn-preview-in mb-2 flex flex-wrap items-center gap-1.5 px-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#541a2e] dark:text-[#B6B0A4]">
                  <Sparkles className="h-3 w-3" />
                  Co-Host:
                </span>
                {MERIDIAN_COHOST_PROMPTS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setDraft(chip.prompt)}
                    className="rounded-full border border-[#ffa586]/50 bg-[#ffa586]/25 px-2.5 py-1 text-[11px] font-medium text-[#541a2e] transition-colors hover:bg-[#ffa586]/35 dark:border-[#B6B0A4]/30 dark:bg-[#B6B0A4]/15 dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/60"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Live Scheduled Messages Queue (#6 Auto-Send Countdown) */}
            {scheduledMsgs.filter((s) => s.convId === activeConversation.id).length > 0 && (
              <div className="mb-2 space-y-1">
                {scheduledMsgs
                  .filter((s) => s.convId === activeConversation.id)
                  .map((item) => {
                    const secLeft = Math.max(0, Math.ceil((item.sendAtMs - scheduleTickMs) / 1000));
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#B6B0A4]/30 bg-[#1B1E23]/92 px-3 py-1.5 text-[11.5px] text-[#F2F0EC]"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#B6B0A4]" />
                          <span className="truncate">&ldquo;{item.text}&rdquo;</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 font-mono text-[10.5px] text-[#10B981]">
                          <span>{secLeft}s</span>
                          <button
                            type="button"
                            onClick={() =>
                              setScheduledMsgs((prev) => prev.filter((x) => x.id !== item.id))
                            }
                            aria-label="Cancel scheduled message"
                            className="text-[#B6B0A4] hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Live Typing Status Indicator (#3) */}
            {hasActiveConversation && draft.trim().length > 0 && (
              <div className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                <span className="flex items-center gap-[3px]">
                  <span className="mrdn-typing-1 h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  <span className="mrdn-typing-2 h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  <span className="mrdn-typing-3 h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                </span>
                <span>Typing to {activeConversation.name}...</span>
              </div>
            )}

            {/* Smart One-Tap Quick-Reply Chips (only when composer is empty and idle) */}
            {hasActiveConversation && !draft.trim() && !isRecordingVoice && !replyingTo && (
              <div className="no-scrollbar mb-2 flex items-center gap-1.5 overflow-x-auto px-0.5">
                {['Sounds good!', 'On my way', 'Watch something?', "Let's play!"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      appendOutgoingMessage(activeConversation.id, { text: chip }, chip);
                    }}
                    className="shrink-0 rounded-full border border-[#161e2f]/[0.08] bg-white/75 px-3 py-1 text-[11.5px] font-medium text-[#161e2f] shadow-sm backdrop-blur-md transition-[transform,background-color] active:scale-[0.95] hover:bg-white dark:border-white/[0.10] dark:bg-[#2B343B]/90 dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/70"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSendText} className="flex items-center gap-2 sm:gap-2.5">
              <div
                className={`flex h-[50px] min-w-0 flex-1 items-center gap-2 self-center rounded-full border pl-3.5 pr-1.5 backdrop-blur-xl transition-[transform,opacity,border-color] duration-200 focus-within:ring-1 sm:gap-2.5 sm:pl-4 sm:pr-2 ${
                  isDark
                    ? 'bg-[#2B343B]/90 text-[#F2F0EC] shadow-2xl'
                    : 'bg-white/85 text-[#161E2F] shadow-[0_10px_30px_rgba(22,30,47,0.10)]'
                } ${
                  /@meridian/i.test(draft)
                    ? `border-[#b51a2b]/50 ${accentMeta.ringClass} shadow-[0_0_20px_-8px_rgba(181,26,43,0.35)] dark:border-[#B6B0A4]/60 dark:shadow-[0_0_20px_-8px_rgba(182,176,164,0.35)]`
                    : `${isDark ? 'border-white/[0.10]' : 'border-white/70'} focus-within:border-transparent ${accentMeta.focusRingClass}`
                }`}
              >
                <span className="flex shrink-0 items-center justify-center">
                  <StatusIndicator status={presenceStatus} size="xs" label={presenceMeta.label} />
                </span>

                {isRecordingVoice ? (
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="flex h-5 shrink-0 items-center gap-[2.5px]">
                      {[8, 15, 11, 18, 12, 16, 9, 14].map((h, i) => (
                        <span
                          key={i}
                          style={{ height: `${h}px`, animationDelay: `${i * 80}ms` }}
                          className="mrdn-eq-bar w-[2.5px] rounded-full bg-[#059669] dark:bg-[#10B981]"
                        />
                      ))}
                    </span>
                    <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-[#059669] dark:text-[#10B981]">
                      {formatSeconds(voiceRecSeconds)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-[#384358] dark:text-[#B9B5AD]">
                      <span className="hidden sm:inline">Recording voice note...</span>
                      <span className="sm:hidden">Rec...</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelVoiceRecord}
                      aria-label="Cancel voice note"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-black/[0.04] text-[#b51a2b] transition-transform active:scale-[0.94] hover:bg-black/[0.08] dark:border-white/[0.10] dark:bg-[#1A1F29] dark:text-[#F43F5E] dark:hover:bg-white/[0.08]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleSendVoiceRecord}
                      aria-label="Send voice note"
                      className="mrdn-light-sweep flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#161e2f] text-white shadow-sm transition-transform hover:bg-[#242f49] active:scale-[0.92] dark:bg-[#C7C1B6] dark:text-[#0F1116] dark:hover:bg-white"
                    >
                      <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={!hasActiveConversation}
                      placeholder={
                        hasActiveConversation
                          ? 'Message or @meridian...'
                          : 'Select a chat to message'
                      }
                      aria-label="Message input"
                      className={`h-full min-w-0 flex-1 bg-transparent text-base leading-none outline-none placeholder:text-[#384358] dark:placeholder:text-[#B9B5AD]/60 ${
                        /@meridian/i.test(draft)
                          ? 'font-medium text-[#541a2e] dark:text-[#C7C1B6]'
                          : 'text-[#161e2f] dark:text-[#F5F3EF]'
                      }`}
                    />

                    {draft.trim().length > 0 ? (
                      <button
                        type="submit"
                        aria-label="Send message"
                        disabled={!hasActiveConversation}
                        className="mrdn-light-sweep flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#161e2f] text-white shadow-sm transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#242f49] active:scale-[0.92] dark:bg-[#C7C1B6] dark:text-[#0F1116] dark:hover:bg-white"
                      >
                        <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                      </button>
                    ) : (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => void handleStartVoiceRecord()}
                          disabled={!hasActiveConversation}
                          aria-label="Record voice note"
                          title="Voice note"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#384358] transition-[transform,color,background-color] duration-150 active:scale-[0.92] hover:bg-[#161e2f]/[0.06] hover:text-[#059669] dark:text-[#B9B5AD] dark:hover:bg-white/[0.08] dark:hover:text-[#10B981]"
                        >
                          <Mic className="h-[18px] w-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraTarget('chat')}
                          disabled={!hasActiveConversation}
                          aria-label="Open camera"
                          title="Capture merisnap"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#384358] transition-[transform,color,background-color] duration-150 active:scale-[0.92] hover:bg-[#161e2f]/[0.06] hover:text-[#161e2f] dark:text-[#B9B5AD] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F3EF]"
                        >
                          <Camera className="h-[19px] w-[19px]" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="relative flex h-[50px] w-[50px] shrink-0 items-center justify-center self-center" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setComposerPlusOpen((prev) => !prev)}
                  disabled={!hasActiveConversation}
                  aria-label="More attachments"
                  aria-expanded={composerPlusOpen}
                  className={`flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/95 active:scale-[0.94] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55 ${
                    composerPlusOpen ? 'rotate-45' : 'rotate-0'
                  }`}
                >
                  <Plus className="h-5 w-5" />
                </button>

                {composerPlusOpen && (
                  <div
                    role="menu"
                    className="mrdn-preview-in meridian-scroll-subtle absolute bottom-full right-0 z-40 mb-3 max-h-[340px] w-56 overflow-y-auto rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-1.5 shadow-[0_20px_52px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_20px_52px_rgba(0,0,0,0.82)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <ImageIcon className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                      <span>Photo / File Upload</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        setCameraTarget('chat');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Camera className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                      <span>Open Camera</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(10);
                        setWatchOpen(true);
                        appendOutgoingMessage(
                          activeConversation.id,
                          {
                            text: 'Started a Watch-Together room - tap Watch-Together to join!',
                          },
                          'Started a Watch-Together room'
                        );
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Tv className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Watch-Together</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(10);
                        setGamesOpen(true);
                        appendOutgoingMessage(
                          activeConversation.id,
                          {
                            text: 'Invited you to Play Game - tap Play Game to join!',
                          },
                          'Invited you to Play Game'
                        );
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Gamepad2 className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                      <span>Play Game</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setPollQuestion('');
                        setPollOptions(['Yes, let us do it', 'Maybe later']);
                        setPollModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <ListChecks className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Quick Poll</span>
                    </button>
                    <div className="my-1 h-px bg-[#161e2f]/[0.08] dark:bg-white/[0.10]" />
                    <p className="px-3 py-1 text-[9.5px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                      Unique Extras
                    </p>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setSpecialModalKind('capsule');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Clock className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Time Capsule</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setSpecialModalKind('mood');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Heart className="h-4 w-4 text-[#b51a2b] dark:text-[#F43F5E]" />
                      <span>Mood Check-In</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setSpecialModalKind('split');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Receipt className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                      <span>Split Bill</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setSpecialModalKind('event');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <CalendarClock className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                      <span>Event Countdown</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setSpecialModalKind('spoiler');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <EyeOff className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                      <span>Spoiler / Secret</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setComposerPlusOpen(false);
                        if (!hasActiveConversation) return;
                        triggerHaptic(8);
                        setScheduleOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                    >
                      <Clock className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                      <span>Schedule Send</span>
                    </button>
                  </div>
                )}
              </div>
            </form>
          </div>
        </main>

        {/* ================================================================= */}
        {/* SCREEN 3 - PROFILE & SETTINGS (COLLAPSIBLE RIGHT DRAWER)          */}
        {/* ================================================================= */}
        <aside
          aria-label="Profile and Settings"
          className={`mrdn-drawer-in relative h-full min-h-0 w-full flex-col overflow-hidden rounded-none border-0 shadow-none backdrop-blur-none lg:w-[322px] lg:shrink-0 lg:rounded-[32px] lg:border lg:backdrop-blur-2xl xl:w-[336px] ${
            isDark
              ? 'border-white/[0.10] bg-[#2B343B] text-[#F2F0EC] lg:bg-[#2B343B]/90 lg:shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(182,176,164,0.12)]'
              : 'border-white/70 bg-white text-[#161E2F] lg:bg-white/85 lg:shadow-[0_18px_50px_rgba(22,30,47,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]'
          } ${
            mobileScreen === 'profile'
              ? `flex ${mobileSlideClass}`
              : profileDrawerOpen
                ? 'hidden lg:flex'
                : 'hidden'
          }`}
        >
          {/* Sticky Header (z-50 so Profile options menu never sits under avatar camera button) */}
          <div className="relative z-50 flex shrink-0 items-center justify-between px-5 pb-2 pt-[calc(env(safe-area-inset-top,24px)+12px)] lg:pt-5">
            <button
              type="button"
              onClick={() => {
                navigateMobileScreen('list');
                setProfileDrawerOpen(false);
              }}
              aria-label="Close profile panel"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color] duration-150 hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Right Panel Dual Tab Toggle: Smooth Sliding Frosted Pill (Profile | Activity) */}
            <div className="relative grid grid-cols-2 rounded-full border border-[#161e2f]/[0.08] bg-white/65 p-0.5 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]">
              <span
                aria-hidden="true"
                style={{
                  transform: `translate3d(${rightPanelTab === 'activity' ? '100%' : '0%'}, 0, 0)`,
                }}
                className="mrdn-slide-pill pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 z-0 w-[calc(50%-2px)] rounded-full bg-[#161e2f] shadow-sm dark:bg-[#B6B0A4] dark:shadow-md"
              />
              {(
                [
                  { id: 'profile' as const, label: 'Profile' },
                  { id: 'activity' as const, label: 'Activity' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRightPanelTab(tab.id)}
                  aria-pressed={rightPanelTab === tab.id}
                  className={`relative z-10 inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-colors duration-200 ${
                    rightPanelTab === tab.id
                      ? 'text-white dark:text-[#1B1E23]'
                      : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                  }`}
                >
                  <span className="relative z-10">{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="relative flex h-[50px] shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-label="Profile options"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-[#161e2f] shadow-[0_10px_30px_rgba(22,30,47,0.14)] backdrop-blur-2xl transition-[transform,background-color] duration-150 hover:bg-white/95 active:scale-[0.95] dark:border-[#B6B0A4]/18 dark:bg-[#1B1E23]/88 dark:text-[#F2F0EC] dark:shadow-2xl dark:hover:bg-[#525E66]/55"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="mrdn-preview-in absolute right-0 top-full z-40 mt-2 w-48 rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-1.5 shadow-[0_20px_52px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_20px_52px_rgba(0,0,0,0.75)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setEditProfileOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                  >
                    <Edit3 className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void handleCopyInvite();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                  >
                    <Copy className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                    <span>Copy Invite</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setEditProfileOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/35"
                  >
                    <Sparkles className="h-4 w-4 text-[#B6B0A4]" />
                    <span>Personalize Profile</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-[#b51a2b] transition-colors hover:bg-[#161e2f]/[0.06] dark:text-[#F43F5E] dark:hover:bg-[#525E66]/35"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {rightPanelTab === 'activity' ? (
            <div className="meridian-scroll-subtle flex-1 space-y-4 overflow-y-auto px-5 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-2">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                  Spotify
                </p>
                {liveSpotifyError && (
                  <p role="alert" className="text-[11.5px] leading-relaxed text-red-600 dark:text-red-300">
                    {liveSpotifyError}
                  </p>
                )}
                {!liveSpotify.connected ? (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#161e2f]/[0.08] bg-white/90 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <SpotifyVectorMark className="h-5 w-5 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                          Spotify
                        </p>
                        <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                          {liveSpotifyLoading
                            ? 'Checking playback...'
                            : 'Share live listening status'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleConnectSpotify()}
                      className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#1DB954] px-3 text-[11.5px] font-semibold text-[#0E1210] transition-opacity hover:opacity-90 active:scale-[0.97]"
                    >
                      Connect Spotify
                    </button>
                  </div>
                ) : liveSpotify.track ? (
                  <div className="rounded-2xl border border-[#161e2f]/[0.08] bg-white/90 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="flex items-center gap-3">
                      {liveSpotify.track.albumArt && !spotifyAlbumArtFailed ? (
                        <img
                          src={liveSpotify.track.albumArt}
                          alt={liveSpotify.track.title}
                          referrerPolicy="no-referrer"
                          onError={() => setSpotifyAlbumArtFailed(true)}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#384358] dark:border-zinc-800 dark:bg-zinc-950 dark:text-[#B6B0A4]">
                          <Music className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {liveSpotify.isPlaying ? (
                            <>
                              <span
                                aria-hidden="true"
                                className="flex h-3 shrink-0 items-end gap-[2px]"
                              >
                                <span className="mrdn-eq-bar h-2 w-[2px] rounded-full bg-emerald-400" />
                                <span
                                  style={{ animationDelay: '150ms' }}
                                  className="mrdn-eq-bar h-3 w-[2px] rounded-full bg-emerald-400"
                                />
                                <span
                                  style={{ animationDelay: '300ms' }}
                                  className="mrdn-eq-bar h-1.5 w-[2px] rounded-full bg-emerald-400"
                                />
                              </span>
                              <span className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                Now Playing
                              </span>
                            </>
                          ) : (
                            <span className="text-[10.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                              Paused on Spotify
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                          {liveSpotify.track.title}
                        </p>
                        <p className="truncate text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                          {liveSpotify.track.artist}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#161e2f]/[0.08] pt-2 dark:border-zinc-800">
                      <span className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                        {liveSpotify.displayName
                          ? `Connected as ${liveSpotify.displayName}`
                          : 'Connected to Spotify'}
                      </span>
                      <button
                        type="button"
                        onClick={handleDisconnectSpotify}
                        className="shrink-0 rounded-full border border-[#161e2f]/[0.1] px-2.5 py-0.5 text-[11px] font-medium text-[#384358] transition-colors hover:text-[#161e2f] dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#161e2f]/[0.08] bg-white/90 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <SpotifyVectorMark className="h-5 w-5 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                          Connected to Spotify
                        </p>
                        <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]">
                          Nothing playing right now
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectSpotify}
                      className="shrink-0 rounded-full border border-[#161e2f]/[0.1] px-2.5 py-1 text-[11px] font-medium text-[#384358] transition-colors hover:text-[#161e2f] dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
                    >
                      Disconnect
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                  Live Presence
                </p>
                {conversations
                  .filter((c) => c.activity)
                  .map((conv) => (
                    <div
                      key={conv.id}
                      className="flex flex-col gap-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 p-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]"
                    >
                      <div className="flex items-center gap-2.5">
                        <MonogramBadge
                          name={conv.name}
                          initials={conv.initials}
                          tone={conv.tone}
                          sizeClassName="h-9 w-9"
                          textClassName="text-[11px]"
                          status={conv.isOnline ? 'online' : 'offline'}
                          onlineRingClassName="ring-2 ring-white dark:ring-[#2B343B]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                            {conv.name}
                          </p>
                          <p className="flex items-center gap-1.5 truncate text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                            <ActivityIcon type={conv.activity!.type} compact />
                            <span className="truncate">{formatActivityLine(conv.activity!)}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleJoinActivity(conv.activity!, conv)}
                          className="flex-1 rounded-xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] py-1.5 text-[11.5px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.10] dark:border-white/[0.08] dark:bg-white/[0.07] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/50"
                        >
                          {getActivityActionLabel(conv.activity!.type)}
                        </button>
                        {!conv.isRoom && !conv.isGroup && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenDirectMessage({
                                name: conv.name,
                                initials: conv.initials,
                                tone: conv.tone,
                                isOnline: conv.isOnline,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-[#5865F2] px-3 py-1.5 text-[11.5px] font-bold text-white transition-colors hover:bg-[#4752C4]"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>Message</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                {!conversations.some((conversation) => conversation.activity) && (
                  <p className="py-3 text-center text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                    No activity yet
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                  Recent merisnap Updates
                </p>
                <div className="space-y-2">
                  {stories
                    .filter((s) => !s.isMe && s.slides.length > 0)
                    .map((story, idx) => (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => handleStoryClick(story)}
                        className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 p-2.5 text-left backdrop-blur-xl transition-colors hover:bg-white/75 dark:border-white/[0.08] dark:bg-[#2B343B] dark:hover:bg-[#525E66]/45"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <MonogramBadge
                            name={story.name}
                            initials={story.initials}
                            tone={story.tone}
                            sizeClassName="h-9 w-9"
                            textClassName="text-[11px]"
                            isLive={story.isLive}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                              {story.name}
                            </p>
                            <p className="truncate text-[11px] text-[#384358] dark:text-[#B6B0A4]/75">
                              {formatSmartDate(story.slides[0]?.timestamp)}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  {stories.filter((story) => !story.isMe && story.slides.length > 0).length === 0 && (
                    <p className="py-3 text-center text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                      No activity yet
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
          <div className="meridian-scroll-subtle flex-1 space-y-4 overflow-y-auto px-5 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-1">
            {/* Hero Profile Avatar Badge */}
            <div className="flex flex-col items-center text-center">
              <div className="relative inline-block w-28 h-28">
                {profileSubject === 'me' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      aria-label="Change profile picture"
                      className="group relative block h-full w-full rounded-full transition-transform active:scale-[0.97]"
                    >
                      <MonogramBadge
                        name={drawerTitle}
                        initials={drawerInitials}
                        avatarUrl={userAvatarUrl ?? undefined}
                        tone={drawerTone}
                        sizeClassName="h-28 w-28"
                        textClassName="text-[32px]"
                        className={`ring-2 ${accentMeta.ringClass} shadow-[0_12px_28px_rgba(20,22,26,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      aria-label="Upload new profile photo"
                      title="Change profile picture"
                      className="absolute bottom-0 right-0 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-[#161E2F]/15 bg-white text-[#161E2F] shadow-md transition-colors hover:bg-[#F2F0EC] active:scale-[0.94] dark:border-[#B6B0A4]/40 dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <MonogramBadge
                      name={drawerTitle}
                      initials={drawerInitials}
                      tone={drawerTone}
                      sizeClassName="h-28 w-28"
                      textClassName="text-[32px]"
                      className={`ring-2 ${accentMeta.ringClass} shadow-[0_12px_28px_rgba(20,22,26,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]`}
                    />
                    <span
                      className={`pointer-events-none absolute bottom-1.5 right-1.5 z-20 h-4 w-4 rounded-full border-[3px] border-[#1c1d20] ${
                        (isViewingUserProfile
                          ? inspectedUser.isOnline
                          : activeConversation.isOnline)
                          ? 'bg-emerald-500'
                          : 'bg-zinc-500'
                      }`}
                    />
                    {!isViewingUserProfile && (
                      <SpotifyStatusBadge
                        variant="avatar"
                        isAuthenticated={Boolean(
                          activeConversation.spotifyAuthenticated
                        )}
                        track={activeConversation.spotifyTrack}
                        ringClassName="ring-[3px] ring-white dark:ring-[#2B343B]"
                        className="pointer-events-none absolute bottom-1.5 left-1.5 z-20"
                      />
                    )}
                  </>
                )}
              </div>
              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="mt-2.5 text-[18px] font-semibold tracking-tight text-[#161e2f] dark:text-[#F2F0EC]"
              >
                {drawerTitle}
              </h2>
              <p className="mt-0.5 flex flex-wrap items-center justify-center gap-1.5 text-[12px] font-medium text-[#384358] dark:text-[#B6B0A4]/75">
                <span>{drawerSubtitle}</span>
                {profileSubject === 'me' && (
                  <StatusIndicator status={presenceStatus} size="xs" />
                )}
              </p>

              {/* Strictly Authenticated Spotify Now-Playing Card Badge (null when disconnected / not playing) */}
              <SpotifyStatusBadge
                variant="card"
                isAuthenticated={
                  isViewingUserProfile
                    ? false
                    : profileSubject === 'me'
                      ? hasActiveSpotifyTrack(spotifyConnection)
                      : Boolean(activeConversation.spotifyAuthenticated)
                }
                track={
                  isViewingUserProfile
                    ? undefined
                    : profileSubject === 'me'
                      ? spotifyConnection.currentTrack
                      : activeConversation.spotifyTrack
                }
                className="mt-2.5 w-full"
              />

              {/* Live Activity Glass Pill (auto-syncs Spotify playback on You when active) */}
              {profileSubject === 'me' ? (
                <div className="relative mt-2.5 flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setStatusPickerOpen((prev) => !prev)}
                    aria-expanded={statusPickerOpen}
                    aria-label="Edit live status"
                    className="inline-flex max-w-[240px] items-center gap-2 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] px-3.5 py-1.5 text-xs font-medium text-[#161e2f] transition-[background-color,border-color] duration-150 hover:border-[#161e2f]/[0.16] hover:bg-[#161e2f]/[0.12] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/45"
                  >
                    {liveSpotify.isPlaying && liveSpotify.track ? (
                      <>
                        <ActivityIcon type="listening" compact />
                        <span className="max-w-[180px] truncate">
                          Listening to {liveSpotify.track.title}
                        </span>
                      </>
                    ) : drawerActivity ? (
                      <>
                        <ActivityIcon type={drawerActivity.type} compact />
                        <span className="max-w-[180px] truncate">
                          {formatActivityPill(drawerActivity)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="h-2 w-2 shrink-0 rounded-full bg-black/25 dark:bg-white/30" />
                        <span className="truncate text-[#384358] dark:text-[#B6B0A4]/75">Set live status</span>
                      </>
                    )}
                  </button>

                  {statusPickerOpen && (
                    <div
                      role="dialog"
                      aria-label="Set live status"
                      className="mrdn-preview-in mt-2 w-[258px] rounded-2xl border border-[#161e2f]/[0.08] bg-white/95 p-3 text-left shadow-[0_20px_52px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_20px_52px_rgba(0,0,0,0.78)]"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                          Live status
                        </span>
                        {profile.activity && (
                          <button
                            type="button"
                            onClick={() => handleSetSelfActivity(undefined)}
                            className="text-[11px] font-medium text-[#b51a2b] hover:underline dark:text-[#F43F5E]"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {ACTIVITY_STATUS_PRESETS.map((preset) => {
                          const isSelected =
                            profile.activity?.type === preset.activity.type &&
                            profile.activity?.label === preset.activity.label;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleSetSelfActivity(preset.activity)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                                isSelected
                                  ? 'border-[#161e2f] bg-[#161e2f] text-white dark:border-[#B6B0A4] dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                                  : 'border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#161e2f] hover:bg-[#161e2f]/[0.10] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/45'
                              }`}
                            >
                              <ActivityIcon type={preset.activity.type} compact />
                              <span>{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <form onSubmit={handleSubmitCustomStatus} className="mt-2.5 flex gap-1.5">
                        <input
                          type="text"
                          value={customStatusDraft}
                          onChange={(e) => setCustomStatusDraft(e.target.value)}
                          placeholder="Custom status..."
                          maxLength={40}
                          className="min-w-0 flex-1 rounded-xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] px-2.5 py-1.5 text-[12px] text-[#161e2f] outline-none placeholder:text-[#384358] focus:border-[#541a2e]/45 dark:border-white/[0.08] dark:bg-[#1B1E23]/80 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/50"
                        />
                        <button
                          type="submit"
                          disabled={!customStatusDraft.trim()}
                          className="shrink-0 rounded-xl bg-[#161e2f] px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
                        >
                          Set
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              ) : drawerActivity ? (
                <button
                  type="button"
                  onClick={() => handleJoinActivity(drawerActivity, activeConversation)}
                  className="mt-2.5 inline-flex max-w-[240px] items-center gap-2 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.07] px-3.5 py-1.5 text-xs font-medium text-[#161e2f] transition-[background-color,border-color] duration-150 hover:border-[#161e2f]/[0.16] hover:bg-[#161e2f]/[0.12] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/45"
                >
                  <ActivityIcon type={drawerActivity.type} compact />
                  <span className="truncate max-w-[180px]">
                    {formatActivityPill(drawerActivity)}
                  </span>
                </button>
              ) : null}

              {/* Quick 1-on-1 Message CTA when inspecting a user or DM */}
              {(isViewingUserProfile || (profileSubject === 'room' && isDmActive)) && (
                <button
                  type="button"
                  onClick={() =>
                    handleOpenDirectMessage({
                      name: drawerTitle,
                      initials: drawerInitials,
                      tone: drawerTone,
                      isOnline: isViewingUserProfile
                        ? inspectedUser.isOnline
                        : activeConversation.isOnline,
                    })
                  }
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5865F2] px-4 py-2.5 text-[13px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(88,101,242,0.55)] transition-[transform,background-color] hover:bg-[#4752C4] active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Message {drawerTitle}</span>
                </button>
              )}

              {/* Quick Member Message Chips when inspecting a Room/Group */}
              {profileSubject === 'room' && !isViewingUserProfile && !isDmActive && (
                <div className="mt-3 w-full space-y-1.5 text-left">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]/75">
                    Quick Message Member
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {conversations
                      .filter((c) => !c.isRoom && !c.isGroup)
                      .map((dmFriend) => (
                        <button
                          key={dmFriend.id}
                          type="button"
                          onClick={() =>
                            handleOpenDirectMessage({
                              name: dmFriend.name,
                              initials: dmFriend.initials,
                              tone: dmFriend.tone,
                              isOnline: dmFriend.isOnline,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#5865F2]/25 bg-[#5865F2]/10 px-2.5 py-1 text-[11px] font-semibold text-[#4752C4] transition-colors hover:bg-[#5865F2] hover:text-white dark:border-[#5865F2]/35 dark:bg-[#5865F2]/15 dark:text-[#C9CDFB] dark:hover:bg-[#5865F2] dark:hover:text-white"
                        >
                          <StatusIndicator
                            status={dmFriend.isOnline ? 'online' : 'offline'}
                            size="xs"
                          />
                          <span>{dmFriend.name}</span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Compact 3-Button Quick Action Row: Mute / Search / Invite */}
              <div className="mt-3.5 grid w-full grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleToggleMuteActive}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 py-2.5 text-[11px] font-medium text-[#161e2f] backdrop-blur-xl transition-[transform,background-color,border-color] hover:bg-white/75 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/45"
                >
                  {activeConversation.isMuted ? (
                    <BellOff className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
                  ) : (
                    <Bell className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                  )}
                  <span>{activeConversation.isMuted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChatSearchOpen(true);
                    navigateMobileScreen('chat');
                  }}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 py-2.5 text-[11px] font-medium text-[#161e2f] backdrop-blur-xl transition-[transform,background-color,border-color] hover:bg-white/75 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/45"
                >
                  <Search className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                  <span>Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 py-2.5 text-[11px] font-medium text-[#161e2f] backdrop-blur-xl transition-[transform,background-color,border-color] hover:bg-white/75 active:scale-[0.96] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:border-[#B6B0A4]/25 dark:hover:bg-[#525E66]/45"
                >
                  {inviteCopied ? (
                    <Check className="h-4 w-4 text-[#059669] dark:text-[#10b981]" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#384358] dark:text-[#B6B0A4]" />
                  )}
                  <span>{inviteCopied ? 'Copied' : 'Invite'}</span>
                </button>
              </div>
            </div>

            {/* Room Spaces: Watch Queue, Shared Checklist, Game Scoreboard */}
            <RoomSpacesPanel
              tab={spaceTab}
              onTabChange={setSpaceTab}
              watchQueue={watchQueues[activeConversation.id] ?? []}
              onAddQueueItem={handleAddQueueItem}
              onMoveQueueItem={handleMoveQueueItem}
              onRemoveQueueItem={handleRemoveQueueItem}
              onOpenWatchTogether={() => setWatchOpen(true)}
              checklist={checklists[activeConversation.id] ?? []}
              onAddChecklistItem={handleAddChecklistItem}
              onToggleChecklistItem={handleToggleChecklistItem}
              onRemoveChecklistItem={handleRemoveChecklistItem}
              scoreboard={
                scoreboards[activeConversation.id] ?? []
              }
              onPlayGame={() => {
                setGamesInitialTab('ttt');
                setGamesOpen(true);
              }}
            />

            {/* Shared media */}
            <div className="rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 p-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]">
              <p className="text-[12.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
                Media and photos
              </p>
              <p className="py-4 text-center text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                No shared media yet
              </p>
            </div>

            {/* Working Personalization, Online Status & Privacy Controls */}
            <PersonalizationSettings
              isDark={isDark}
              themePreference={themePreference}
              onChangeTheme={onChangeTheme}
              prefs={personalization}
              onUpdatePrefs={handleUpdatePersonalization}
              presenceStatus={presenceStatus}
              onChangePresence={(status) => {
                setPresenceStatus(status);
                showToast(`Status: ${getPresenceMeta(status).label}`);
              }}
              notificationPref={profile.notificationPref}
              onChangeNotification={(pref) => {
                setProfile((prev) => ({ ...prev, notificationPref: pref }));
                showToast(`Notifications: ${pref}`);
              }}
              lockChatEnabled={isActiveChatLocked}
              onToggleLockChat={handleToggleLockChat}
              onChangePasscode={handleOpenChangePasscode}
              soundsEnabled={soundsEnabled}
              onToggleSounds={handleToggleSounds}
              onSignOut={onSignOut}
              onNotify={showToast}
              spotifyConnection={spotifyConnection}
              onConnectSpotify={handleConnectSpotify}
              onDisconnectSpotify={handleDisconnectSpotify}
              onToggleSpotifyShare={handleToggleSpotifyShare}
            />
          </div>
          )}
        </aside>
      </div>

      {/* Transient Feedback Toast (z-40) */}
      {toast && (
        <div
          role="status"
          className={`mrdn-toast-in fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full border border-[#161e2f]/[0.08] bg-white/95 px-4 py-2 text-[12.5px] font-semibold text-[#161e2f] shadow-[0_12px_36px_rgba(22,30,47,0.18)] backdrop-blur-xl dark:border-[#B6B0A4]/18 dark:bg-[#2B343B]/95 dark:text-[#F2F0EC] dark:shadow-[0_12px_36px_rgba(0,0,0,0.72)] ${
            toastAction ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span>{toast}</span>
          {toastAction && (
            <button
              type="button"
              onClick={toastAction.onClick}
              className="inline-flex items-center gap-1 rounded-full bg-[#161e2f] px-2.5 py-0.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#F2F0EC] dark:text-[#1B1E23]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{toastAction.label}</span>
            </button>
          )}
        </div>
      )}

      {/* Full-Screen In-App Live Camera (merisnap / meriac) - z-50 */}
      {cameraTarget && (
        <LiveCameraModal
          mode={cameraTarget === 'story' ? 'meriarc' : 'merishot'}
          roomName={cameraTarget === 'chat' ? activeConversation.name : undefined}
          onConfirm={handleCameraConfirm}
          onClose={() => setCameraTarget(null)}
        />
      )}

      {/* Full-Screen Story Viewer - z-50 */}
      {activeStory && (
        <StoryViewerModal
          story={activeStory}
          onReply={handleStoryReply}
          onDeleteSlide={(storyId, slideId) => {
            setStories((prev) =>
              prev.map((s) =>
                s.id === storyId ? { ...s, slides: s.slides.filter((sl) => sl.id !== slideId) } : s
              )
            );
            showToast('Story slide deleted');
          }}
          onClose={() => setActiveStoryId(null)}
        />
      )}

      {/* Friend Profile Drawer opened from Public Stories & Studio card */}
      {studioFriend && (
        <FriendProfileDrawer
          friend={studioFriend}
          currentUserId={currentUserId}
          onMessageFriend={(person) => handleOpenDirectMessage({ name: person.name })}
          onChallengeGame={() => {
            setGamesInitialTab('chess');
            setGamesOpen(true);
          }}
          onInviteWatch={() => setWatchOpen(true)}
          onNotify={showToast}
          onClose={() => setStudioFriend(null)}
        />
      )}

      {/* #4 Drop-In Audio / Hangout Lounge Modal */}
      {loungeOpen && (
        <HangoutLoungeModal
          roomName={
            hasActiveConversation ? activeConversation.name : 'Meridian Lounge'
          }
          myDisplayName={profile.displayName || profile.name}
          myInitials={profile.initials}
          onClose={() => setLoungeOpen(false)}
        />
      )}

      {/* Live Rich Presence Activity Picker Modal */}
      {activityModalOpen && (
        <DiscordActivityModal
          current={discordActivity}
          onSave={(next) => {
            setDiscordActivity(next);
            persistDiscordActivity(next);
            void updateUserActivity(currentUserId, next).catch(() => {});
            triggerHaptic(10);
            showToast(`Activity live: ${next.title}`);
          }}
          onClose={() => setActivityModalOpen(false)}
        />
      )}

      {/* #6 Smart Message Scheduling Modal */}
      {scheduleOpen && hasActiveConversation && (
        <ScheduleMessageModal
          chatName={activeConversation.name}
          onSchedule={(text, sendAtMs, label) => {
            triggerHaptic(10);
            setScheduledMsgs((prev) => [
              ...prev,
              { id: `sched-${Date.now()}`, convId: activeConversation.id, text, sendAtMs },
            ]);
            showToast(`Scheduled for ${label}`);
          }}
          onClose={() => setScheduleOpen(false)}
        />
      )}

      {/* Unique Chat Extras Modal (Time Capsule, Mood Check-In, Split Bill, Event Countdown, Spoiler) */}
      {specialModalKind && hasActiveConversation && (
        <SpecialFeatureModal
          kind={specialModalKind}
          chatName={activeConversation.name}
          onSend={(encodedText, preview) => {
            triggerHaptic(10);
            appendOutgoingMessage(activeConversation.id, { text: encodedText }, preview);
            showToast(preview);
          }}
          onClose={() => setSpecialModalKind(null)}
        />
      )}

      {/* Find & Invite Friends Modal */}
      {findFriendsOpen && (
        <FindFriendsModal
          currentUserId={currentUserId}
          myDisplayName={profile.displayName || profile.name}
          myHandle={profile.handle}
          onStartDm={(person) => handleOpenDirectMessage({ name: person.name })}
          onChallengeGame={() => {
            setGamesInitialTab('chess');
            setGamesOpen(true);
          }}
          onInviteWatch={() => setWatchOpen(true)}
          onNotify={showToast}
          onClose={() => setFindFriendsOpen(false)}
        />
      )}

      {/* Quick Poll Composer Modal */}
      {pollModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create quick poll"
          onClick={() => setPollModalOpen(false)}
          className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#1B1E23]/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = pollQuestion.trim();
              const opts = pollOptions.map((o) => o.trim()).filter(Boolean);
              if (!q || opts.length < 2 || !hasActiveConversation) return;
              const encoded = `[POLL] ${q} | ${opts.join(' | ')}`;
              triggerHaptic(10);
              appendOutgoingMessage(activeConversation.id, { text: encoded }, `Poll: ${q}`);
              setPollModalOpen(false);
              showToast('Poll posted');
            }}
            onClick={(e) => e.stopPropagation()}
            className="mrdn-sheet-up w-full max-w-[390px] rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3
                  style={{ fontFamily: 'var(--font-display)' }}
                  className="text-[16px] font-bold text-[#161E2F] dark:text-[#F2F0EC]"
                >
                  Create Quick Poll
                </h3>
                <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                  Ask a question right inside {activeConversation.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                aria-label="Close poll modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] text-[#384358] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {[
                { q: 'Movie night tonight?', opts: ['Action', 'Sci-Fi', 'Comedy'] },
                { q: 'Quick game?', opts: ['Chess', 'Tic-Tac-Toe', 'RPS'] },
              ].map((preset) => (
                <button
                  key={preset.q}
                  type="button"
                  onClick={() => {
                    setPollQuestion(preset.q);
                    setPollOptions(preset.opts);
                  }}
                  className="rounded-full border border-[#161E2F]/10 bg-[#161E2F]/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#384358] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#B6B0A4]"
                >
                  {preset.q}
                </button>
              ))}
            </div>
            <input
              type="text"
              autoFocus
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Ask a question..."
              className="mb-2.5 h-10 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 text-[13.5px] text-[#161E2F] outline-none placeholder:text-[#384358]/60 dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/55"
            />
            <div className="space-y-2">
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) =>
                      setPollOptions((prev) =>
                        prev.map((val, i) => (i === idx ? e.target.value : val))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                    className="h-9 min-w-0 flex-1 rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3 text-[13px] text-[#161E2F] outline-none placeholder:text-[#384358]/60 dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/55"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove option"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#384358] dark:text-[#B6B0A4]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {pollOptions.length < 4 && (
                <button
                  type="button"
                  onClick={() => setPollOptions((prev) => [...prev, ''])}
                  className="text-[11.5px] font-semibold text-[#541a2e] dark:text-[#B6B0A4]"
                >
                  + Add option
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={!pollQuestion.trim() || pollOptions.filter((o) => o.trim()).length < 2}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              Send Poll
            </button>
          </form>
        </div>
      )}

      {/* Live Circle Note Composer Modal */}
      {noteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Drop a live note"
          onClick={() => setNoteModalOpen(false)}
          className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveLiveNote}
            onClick={(e) => e.stopPropagation()}
            className="mrdn-sheet-up w-full max-w-[390px] rounded-t-[28px] border border-white/70 bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#161E2F] shadow-2xl dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] sm:rounded-[28px] sm:pb-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3
                  style={{ fontFamily: 'var(--font-display)' }}
                  className="text-[16px] font-bold text-[#161E2F] dark:text-[#F2F0EC]"
                >
                  Drop a Live Note
                </h3>
                <p className="text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">Visible for 24h on your Updates hub</p>
              </div>
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                aria-label="Close note composer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161E2F]/[0.07] text-[#384358] hover:bg-[#161E2F]/[0.12] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:bg-[#525E66]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-1.5">
              {LIVE_NOTE_VIBES.map((v) => {
                const selected = noteVibeId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setNoteVibeId(v.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11.5px] font-medium transition-colors ${
                      selected
                        ? 'border-[#161E2F] bg-[#161E2F] text-white dark:border-[#B6B0A4] dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                        : 'border-[#161E2F]/[0.08] bg-[#161E2F]/[0.04] text-[#384358] hover:text-[#161E2F] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                    }`}
                  >
                    <span>{v.emoji}</span>
                    <span>{v.label}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              autoFocus
              maxLength={60}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="What's your vibe right now?"
              className="h-11 w-full rounded-xl border border-[#161E2F]/[0.10] bg-[#161E2F]/[0.04] px-3.5 text-[14px] text-[#161E2F] outline-none placeholder:text-[#384358]/60 focus:border-[#161E2F]/35 dark:border-white/[0.12] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/55 dark:focus:border-[#B6B0A4]/60"
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#384358] dark:text-[#B6B0A4]">
              <span>{noteDraft.length}/60</span>
              {liveNote && (
                <button
                  type="button"
                  onClick={handleClearLiveNote}
                  className="font-semibold text-[#b51a2b] hover:underline dark:text-[#F43F5E]"
                >
                  Clear note
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!noteDraft.trim()}
              className="mt-3.5 flex h-11 w-full items-center justify-center rounded-full bg-[#161E2F] text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              Share Live Note
            </button>
          </form>
        </div>
      )}

      {/* Full-Screen Media Lightbox - z-50 */}
      {lightboxState && (
        <PhotoLightboxModal
          items={lightboxState.items}
          initialIndex={lightboxState.index}
          onClose={() => setLightboxState(null)}
        />
      )}

      {/* Create Modal (Private Room, Group Chat, or New merisnap) - z-50 */}
      {createModalState.open && (
        <CreateChatModal
          defaultMode={createModalState.defaultMode}
          onCreate={handleCreateChat}
          onOpenCamera={() => setCameraTarget('story')}
          onClose={() => setCreateModalState({ open: false, defaultMode: 'room' })}
        />
      )}

      {/* Watch-Together Modal - z-50 */}
      {watchOpen && (
        <WatchTogetherModal
          roomName={onboardingProfile?.roomId || activeConversation.name}
          defaultPlatform={onboardingProfile?.platforms?.[0] ?? 'youtube'}
          watchVibe={onboardingProfile?.watchVibe}
          countdownSounds={onboardingProfile?.countdownSounds}
          hostName={profile.displayName}
          onAddToQueue={handleAddQueueItem}
          onNotify={showToast}
          onClose={() => setWatchOpen(false)}
        />
      )}

      {/* Inbuilt Games Modal - z-50 */}
      {gamesOpen && (
        <GamesModal
          roomName={activeConversation.name}
          initialTab={gamesInitialTab}
          onGameEnd={handleRecordGameResult}
          onShareResult={(res) => {
            appendOutgoingMessage(
              activeConversation.id,
              { text: `Games . ${res.title}: ${res.summary} (${res.metric})` },
              `Shared ${res.title} score`
            );
          }}
          onClose={() => setGamesOpen(false)}
        />
      )}

      {/* Edit Profile Modal - z-50 */}
      {editProfileOpen && (
        <ProfileSettingsModal
          displayName={profile.displayName}
          handle={profile.handle}
          bio={profile.bio}
          pronouns={profile.pronouns}
          location={profile.location}
          link={profile.link}
          bannerPreset={profile.bannerPreset}
          accentColor={profile.accentColor}
          hobbies={profile.hobbies}
          customNote={profile.customNote}
          initials={profile.initials}
          tone={profile.tone}
          notificationPref={profile.notificationPref}
          onSave={async (data) => {
            if (!onUpdateProfile) throw new Error('Profile storage is unavailable.');
            await onUpdateProfile({
              displayName: data.displayName,
              handle: data.handle,
              status: data.bio,
              pronouns: data.pronouns,
              location: data.location,
              link: data.link,
              bannerPreset: data.bannerPreset,
              accentColor: data.accentColor,
              avatarTone: data.tone,
              hobbies: data.hobbies,
              customNote: data.customNote,
            });
            setProfile((prev) => ({
              ...prev,
              ...data,
              name: data.displayName,
            }));
            let localPreferencesSaved = true;
            try {
              if (typeof window !== 'undefined' && window.localStorage) {
                const storedProfile = readStoredMeridianProfile() ?? DEFAULT_MERIDIAN_PROFILE;
                const nextProfile: MeridianProfileState = {
                  ...storedProfile,
                  userName: data.displayName,
                  handle: data.handle,
                  status: data.bio,
                };
                window.localStorage.setItem(
                  MERIDIAN_PROFILE_STORAGE_KEY,
                  JSON.stringify(nextProfile)
                );
              }
            } catch (error) {
              localPreferencesSaved = false;
              showToast(
                `Firebase profile saved; local preferences could not be saved: ${error instanceof Error ? error.message : 'Please try again.'}`
              );
            }
            if (localPreferencesSaved) showToast('Profile saved to Firebase');
          }}
          onSignOut={onSignOut}
          onClose={() => setEditProfileOpen(false)}
        />
      )}

      {/* 4-Digit Passcode Setup / Verify / Change Modal - z-50 */}
      {passcodeModalState.open && (
        <PasscodeModal
          mode={passcodeModalState.mode}
          chatName={
            passcodeModalState.targetConvId
              ? conversations.find((c) => c.id === passcodeModalState.targetConvId)?.name
              : undefined
          }
          onCancel={() => setPasscodeModalState({ open: false, mode: 'setup' })}
          onSuccess={() => {
            const { mode, targetConvId } = passcodeModalState;
            setPasscodeModalState({ open: false, mode: 'setup' });
            if (mode === 'setup' && targetConvId) {
              setLockedChatIds((prev) => {
                const next = prev.includes(targetConvId) ? prev : [...prev, targetConvId];
                persistLockedChatIds(next);
                return next;
              });
              setUnlockedChatIds((prev) => {
                const copy = { ...prev };
                delete copy[targetConvId];
                return copy;
              });
              showToast('Passcode set . Chat locked');
            } else if (mode === 'verify-disable' && targetConvId) {
              setLockedChatIds((prev) => {
                const next = prev.filter((id) => id !== targetConvId);
                persistLockedChatIds(next);
                return next;
              });
              setUnlockedChatIds((prev) => ({ ...prev, [targetConvId]: true }));
              showToast('Chat lock disabled');
            } else if (mode === 'change') {
              showToast('Passcode updated');
            }
          }}
        />
      )}

      {/* Live Incoming Message / Voice Call / Video Call Pop-Up + Ringtone */}
      <LiveIncomingPopup
        popup={livePopup}
        onReplyMessage={(pop) => {
          setLivePopup(null);
          if (pop.conversationId) {
            handleSelectConversation(pop.conversationId);
          } else {
            handleOpenDirectMessage({ name: pop.senderName });
          }
        }}
        onAcceptCall={(kind, callerName) => {
          setLivePopup(null);
          const match = conversations.find((c) => c.name === callerName) ?? conversations[0];
          if (match) {
            handleStartCall(match, kind);
          } else {
            setActiveCall({
              conversationId: 'live-call',
              name: callerName,
              initials: getMonogramInitials(callerName),
              tone: 'emerald',
              kind,
              isGroup: false,
              isMinimized: false,
            });
          }
        }}
        onDismiss={() => setLivePopup(null)}
      />

      {/* Notifications Slide Drawer (Follow Requests Accept/Decline + Alert Tests) */}
      {notificationsOpen && (
        <NotificationsSlideDrawer
          currentUserId={currentUserId}
          requests={followRequests}
          onAcceptRequest={(req) => {
            acceptFollowRequestUid(req.uid);
            const updated: FollowRequestItem[] = followRequests.map((item) =>
              item.id === req.id ? { ...item, status: 'accepted' } : item
            );
            setFollowRequests(updated);
            saveFollowRequests(updated);
            triggerHaptic(12);
            showToast(`Accepted ${req.displayName}'s follow request!`);
            setLivePopup({
              id: `pop-acc-${Date.now()}`,
              kind: 'message',
              senderName: req.displayName,
              text: 'You are now connected — say hi!',
            });
          }}
          onDeclineRequest={(req) => {
            const updated: FollowRequestItem[] = followRequests.map((item) =>
              item.id === req.id ? { ...item, status: 'declined' } : item
            );
            setFollowRequests(updated);
            saveFollowRequests(updated);
            showToast(`Declined ${req.displayName}`);
          }}
          onTriggerPopup={triggerDemoOrLivePopup}
          onClose={() => setNotificationsOpen(false)}
        />
      )}

      {/* Voice / Video Call Overlay (LiveKit-Ready) - z-50 */}
      {activeCall && (
        <MeridianCallOverlay
          conversationId={activeCall.conversationId}
          name={activeCall.name}
          initials={activeCall.initials}
          tone={activeCall.tone}
          kind={activeCall.kind}
          isGroup={activeCall.isGroup}
          isMinimized={activeCall.isMinimized}
          onMinimize={(minimized) =>
            setActiveCall((prev) => (prev ? { ...prev, isMinimized: minimized } : null))
          }
          onEnd={() => setActiveCall(null)}
          onRequestCallToken={onRequestCallToken}
        />
      )}
    </div>
  );
}
