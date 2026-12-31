'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Aperture,
  ArrowUp,
  AtSign,
  BarChart2,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronLeft,
  Copy,
  Download,
  FileText,
  Gamepad2,
  Image as ImageIcon,
  Link2,
  LogOut,
  Maximize2,
  Mic,
  Moon,
  MoreHorizontal,
  Orbit,
  PanelRight,
  Paperclip,
  Pause,
  Pencil,
  Phone,
  Pin,
  Play,
  Plus,
  Reply,
  Search,
  Settings,
  SkipForward,
  Smile,
  SmilePlus,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Tv,
  Video,
  X,
} from 'lucide-react';
import { MeridianLogo } from '@/src/components/MeridianLogo';
import { GamesArcade } from '@/src/components/GamesArcade';
import { RoomDrawer } from '@/src/components/RoomDrawer';
import { ActiveCallMiniBar, LiveCallOverlay } from '@/src/components/LiveCallOverlay';
import {
  ListenProgressBar,
  ListenQueueModal,
  ListeningActivityLine,
  PollCard,
  PollCreatorPopover,
  WatchTogetherOverlay,
} from '@/src/components/MediaFeatures';
import {
  MeriarcRow,
  MeriarcViewerModal,
  MerishotComposerModal,
  MerishotMessagePill,
  MerishotViewerModal,
} from '@/src/components/MeriarcFeatures';
import { LiveCameraModal, type LiveCameraResult } from '@/src/components/LiveCameraModal';
import {
  AutocompletePopover,
  EmojiPickerPopover,
  HighlightedText,
  InRoomSearchBar,
  LinkPreviewCard,
  MultiImageGrid,
  NotificationMenuPopover,
  VoiceNotePlayer,
  extractFirstUrl,
  type AutocompleteOption,
  type SearchFilterChip,
} from '@/src/components/MessageWidgets';
import {
  CreateRoomModal,
  ImageLightbox,
  SettingsModal,
} from '@/src/components/WorkspaceModals';
import { QuickSwitcherModal } from '@/src/components/QuickSwitcherModal';
import { PresenceBadge } from '@/src/components/PresenceBadge';
import { formatExactDate, formatExactTime, nowISO } from '@/src/lib/date';
import { readStoredMeridianProfile } from '@/src/components/WelcomeOnboarding';
import {
  getPresenceMeta,
  SELECTABLE_PRESENCE_STATUSES,
} from '@/src/lib/presence';
import type { QuickJumpItem } from '@/src/lib/quick-jump';
import {
  ACCENT_THEMES,
  AVATAR_RING_PRESETS,
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
  GAME_META,
  INITIAL_DMS,
  INITIAL_MEMBERS,
  INITIAL_MERIARCS,
  INITIAL_MESSAGES,
  INITIAL_QUEUE,
  INITIAL_ROOMS,
  LISTEN_TOGETHER_MEMBER_IDS,
  MERIARC_GRADIENTS,
  QUICK_EMOJIS,
  type AccentTheme,
  type CallMode,
  type ChatMessage,
  type ConversationNotificationSetting,
  type DirectMessageThread,
  type DrawerTab,
  type GameId,
  type GameResultPayload,
  type ListenTrack,
  type MeriarcAudience,
  type MeriarcCaptionStyle,
  type MeriarcEntry,
  type MessageAttachment,
  type MutePreset,
  type NavMode,
  type NotificationLevel,
  type ReplyRef,
  type Room,
  type UserActivity,
  type UserProfileState,
  type WorkspacePreferences,
} from '@/src/lib/meridian-data';
import type { ThemeMode } from '@/src/lib/theme';

interface MeridianWorkspaceProps {
  onSignOut: () => void;
  isEntering?: boolean;
  isExiting?: boolean;
  themeMode?: ThemeMode;
  onToggleTheme?: () => void;
  onChangeTheme?: (mode: ThemeMode) => void;
}

type RightPanelMode = 'none' | 'arcade' | 'drawer';

const SMOKED_PANE_BASE =
  'border border-[var(--border-subtle)] border-t-[var(--border-top-highlight)] shadow-[var(--pane-shadow)]';

const GLASS_BLUR_CLASSES = {
  crisp: 'bg-[var(--bg-pane-crisp)] backdrop-blur-md',
  frosted: 'bg-[var(--bg-pane)] backdrop-blur-xl',
  solid: 'bg-[var(--bg-pane-solid)]',
};

/** Isolated 1Hz leaf component for voice-note recording timer. */
const RecordingDurationClock = React.memo(function RecordingDurationClock({
  startedAtMs,
}: {
  startedAtMs: number;
}) {
  const [sec, setSec] = useState(0);

  useEffect(() => {
    setSec(0);
    const timer = window.setInterval(() => {
      setSec(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startedAtMs]);

  return (
    <span className="font-mono text-xs font-medium tabular-nums text-red-100">
      {formatDuration(sec)}
    </span>
  );
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MeridianWorkspace({
  onSignOut,
  isEntering = false,
  isExiting = false,
  themeMode = 'dark',
  onToggleTheme,
  onChangeTheme,
}: MeridianWorkspaceProps) {
  const [profile, setProfile] = useState<UserProfileState>(() => {
    const storedProfile = readStoredMeridianProfile();
    return {
      ...DEFAULT_PROFILE,
      displayName: storedProfile?.userName ?? '',
      handle: storedProfile?.handle ?? '',
      bio: storedProfile?.status ?? '',
    };
  });
  const [preferences, setPreferences] = useState<WorkspacePreferences>(DEFAULT_PREFERENCES);
  const [liveAccent, setLiveAccent] = useState<AccentTheme>(DEFAULT_PREFERENCES.accentTheme);
  const [blockedMemberIds, setBlockedMemberIds] = useState<Record<string, boolean>>({});
  const theme = ACCENT_THEMES[liveAccent];
  const paneClass = `${SMOKED_PANE_BASE} ${GLASS_BLUR_CLASSES[preferences.glassBlur]}`;
  const activeRing =
    AVATAR_RING_PRESETS.find((r) => r.id === profile.ringId) ?? AVATAR_RING_PRESETS[0];

  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [dms, setDms] = useState<DirectMessageThread[]>(INITIAL_DMS);
  const [activeConversationId, setActiveConversationId] = useState<string>(
    INITIAL_ROOMS[0]?.id ?? INITIAL_DMS[0]?.id ?? ''
  );
  const [navMode, setNavMode] = useState<NavMode>('rooms');

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [dismissedPinnedIds, setDismissedPinnedIds] = useState<Record<string, boolean>>({});

  // Listen Together shared queue state
  const [queue, setQueue] = useState<ListenTrack[]>(INITIAL_QUEUE);
  const [currentTrackId, setCurrentTrackId] = useState<string>(INITIAL_QUEUE[0]?.id ?? '');
  const [listenPlaying, setListenPlaying] = useState(false);
  const [queueModalOpen, setQueueModalOpen] = useState(false);

  // Watch Together theater state
  const [watchOpen, setWatchOpen] = useState(false);
  const [watchUrl, setWatchUrl] = useState('');

  // Meriarc (24h stories) & Merishot (ephemeral snapshots) state
  // TODO: wire Supabase Storage + 24h expiry timestamp
  const [meriarcs, setMeriarcs] = useState<MeriarcEntry[]>(() => {
    try {
      const saved =
        typeof window !== 'undefined' ? window.localStorage.getItem('meridian_meriarcs_v1') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const sanitized = parsed
            .filter(
              (entry): entry is MeriarcEntry =>
                Boolean(entry) &&
                typeof entry.id === 'string' &&
                Array.isArray(entry.slides) &&
                entry.slides.length > 0
            )
            .map((entry) => ({
              ...entry,
              slides: entry.slides.map((s) => ({
                ...s,
                // Strip ephemeral blob: URLs that cannot survive a full page reload
                imageUrl: s.imageUrl?.startsWith('blob:') ? undefined : s.imageUrl,
                videoUrl: s.videoUrl?.startsWith('blob:') ? undefined : s.videoUrl,
                status: s.status ?? 'live',
              })),
            }));
          if (sanitized.length > 0) return sanitized;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_MERIARCS;
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('meridian_meriarcs_v1', JSON.stringify(meriarcs));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [meriarcs]);
  const [activeMeriarcId, setActiveMeriarcId] = useState<string | null>(null);
  const [createMeriarcOpen, setCreateMeriarcOpen] = useState(false);
  const [merishotComposerOpen, setMerishotComposerOpen] = useState(false);
  const [activeMerishotMsgId, setActiveMerishotMsgId] = useState<string | null>(null);
  const userActivity: UserActivity = activeMeriarcId
    ? 'viewing-meriarc'
    : merishotComposerOpen
      ? 'sending-merishot'
      : null;

  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ReplyRef | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<MessageAttachment[]>([]);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  // @Mentions & #Room autocomplete state
  const [autocomplete, setAutocomplete] = useState<{
    trigger: '@' | '#';
    query: string;
    startIndex: number;
    activeIndex: number;
  } | null>(null);

  // In-room search (Ctrl+F) state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState<SearchFilterChip[]>([]);
  const [searchMatchIdx, setSearchMatchIdx] = useState(0);

  // Smart mute & notification levels per conversation
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [mobileCallMenuOpen, setMobileCallMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [notifSettings, setNotifSettings] = useState<
    Record<string, ConversationNotificationSetting>
  >({});

  const [isRecording, setIsRecording] = useState(false);
  const [recordingStartedAt, setRecordingStartedAt] = useState(0);

  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);
  const [isInsertMenuOpen, setIsInsertMenuOpen] = useState(false);
  const [composerEmojiOpen, setComposerEmojiOpen] = useState(false);
  const [gameInviteMenuOpen, setGameInviteMenuOpen] = useState(false);
  const [pollCreatorOpen, setPollCreatorOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  const [rightPanel, setRightPanel] = useState<RightPanelMode>('none');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('media');
  const [activeGame, setActiveGame] = useState<GameId>('tictactoe');

  const [mobileView, setMobileView] = useState<'list' | 'chat'>('chat');
  const [activeTouchMsgId, setActiveTouchMsgId] = useState<string | null>(null);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false);
  // Active call state persists across room switches when minimized (PiP mini-bar)
  const [activeCall, setActiveCall] = useState<{
    roomId: string;
    roomName: string;
    mode: CallMode;
    isMuted: boolean;
    isMinimized: boolean;
    startedAtMs: number;
  } | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    attachment: MessageAttachment;
    gallery?: MessageAttachment[];
    initialIndex?: number;
    authorName: string;
    timestamp: string;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedRoomId, setCopiedRoomId] = useState<string | null>(null);
  const [moreMenuMsgId, setMoreMenuMsgId] = useState<string | null>(null);
  const [poppedKey, setPoppedKey] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const insertMenuRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const feedScrollRef = useRef<HTMLDivElement | null>(null);
  const prevConvRef = useRef<{ id: string; count: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const members = useMemo(
    () =>
      INITIAL_MEMBERS.map((member) =>
        member.isCurrentUser
          ? {
              ...member,
              name: profile.displayName,
              initials: (profile.displayName.trim().slice(0, 1) || 'U').toUpperCase(),
              status: profile.status,
            }
          : member
      ),
    [profile.displayName, profile.status]
  );

  const currentUser = members.find((member) => member.isCurrentUser) ?? {
    id: 'me',
    name: profile.displayName,
    initials: profile.displayName.trim().slice(0, 1).toUpperCase(),
    accentClass: 'from-slate-400/80 to-slate-600/50 text-white',
    status: profile.status,
    isCurrentUser: true,
  };
  const membersById = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members]
  );

  const activeRoom = rooms.find((r) => r.id === activeConversationId);
  const activeDm = dms.find((d) => d.id === activeConversationId);
  const isRoomView = Boolean(activeRoom);
  const activeDmMember = activeDm ? membersById[activeDm.memberId] : null;

  const activeTitle = activeRoom ? activeRoom.name : activeDmMember?.name ?? '';

  const activeMembers = useMemo(() => {
    if (activeRoom) return activeRoom.memberIds.map((id) => membersById[id]).filter(Boolean);
    if (activeDm) return [currentUser, membersById[activeDm.memberId]].filter(Boolean);
    return members;
  }, [activeRoom, activeDm, membersById, currentUser, members]);

  const conversationMessages = useMemo(
    () => messages.filter((m) => m.conversationId === activeConversationId),
    [messages, activeConversationId]
  );

  const activeNotifSetting: ConversationNotificationSetting =
    notifSettings[activeConversationId] ?? { level: 'all' };

  const lastOutgoingMsgId = useMemo(() => {
    for (let i = conversationMessages.length - 1; i >= 0; i -= 1) {
      const m = conversationMessages[i];
      if (m.authorId === currentUser.id && !m.deleted) return m.id;
    }
    return null;
  }, [conversationMessages, currentUser.id]);

  // Search match computation (keyword + quick filter chips)
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && searchFilters.length === 0) return [];
    return conversationMessages
      .filter((m) => {
        if (m.deleted) return false;
        const authorName = membersById[m.authorId]?.name ?? '';
        for (const chip of searchFilters) {
          if (chip === 'has:merishot' && !m.merishot) return false;
          if (chip === 'has:poll' && !m.poll) return false;
          if (
            chip === 'has:file' &&
            !m.attachment &&
            !(m.attachments && m.attachments.length > 0)
          ) {
            return false;
          }
        }
        if (!q) return true;
        const hay = [
          m.content,
          m.poll?.question,
          m.watchInvite?.title,
          m.attachment?.name,
          ...(m.attachments?.map((a) => a.name) ?? []),
          m.voiceNote?.transcript,
          authorName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .map((m) => m.id);
  }, [conversationMessages, searchQuery, searchFilters, membersById]);

  const searchMatchSet = useMemo(() => new Set(searchMatches), [searchMatches]);

  // @Mentions & #Room autocomplete options
  const autocompleteOptions = useMemo<AutocompleteOption[]>(() => {
    if (!autocomplete) return [];
    const q = autocomplete.query.toLowerCase();
    if (autocomplete.trigger === '@') {
      const base: AutocompleteOption[] = [
        ...members
          .filter((m) => !m.isCurrentUser)
          .map((m) => ({
            id: `mention-${m.id}`,
            label: `@${m.name}`,
            insertText: `@${m.name} `,
            subtitle: getPresenceMeta(m.status).label,
            kind: 'mention' as const,
          })),
        {
          id: 'mention-everyone',
          label: '@everyone',
          insertText: '@everyone ',
          subtitle: 'Notify room',
          kind: 'mention',
        },
      ];
      return base.filter((opt) => opt.label.toLowerCase().includes(q));
    }
    return rooms
      .map((room) => ({
        id: `room-${room.id}`,
        label: `#${room.name}`,
        insertText: `#${room.name} `,
        subtitle: `${room.memberIds.length} members`,
        kind: 'room' as const,
      }))
      .filter((opt) => opt.label.toLowerCase().includes(q));
  }, [autocomplete, members, rooms]);

  const pinnedBannerMsg = useMemo(
    () => conversationMessages.find((m) => m.pinned && !dismissedPinnedIds[m.id] && !m.deleted) ?? null,
    [conversationMessages, dismissedPinnedIds]
  );

  const currentTrack = queue.find((t) => t.id === currentTrackId) ?? null;
  const activeListeningTitle = listenPlaying && currentTrack ? currentTrack.title : null;

  const showToast = (text: string) => {
    setToast(text);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2000);
  };

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const prev = prevConvRef.current;
    if (prev !== null) {
      if (prev.id !== activeConversationId) {
        feedScrollRef.current?.scrollTo({ top: 0 });
      } else if (conversationMessages.length > prev.count) {
        feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }
    prevConvRef.current = { id: activeConversationId, count: conversationMessages.length };
  }, [activeConversationId, conversationMessages.length]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 148)}px`;
  }, [draft]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickSwitcherOpen((prev) => !prev);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (event.key === 'Escape') {
        setReactionPickerMsgId(null);
        setMoreMenuMsgId(null);
        setIsInsertMenuOpen(false);
        setComposerEmojiOpen(false);
        setGameInviteMenuOpen(false);
        setPollCreatorOpen(false);
        setStatusMenuOpen(false);
        setNotifMenuOpen(false);
        setMobileCallMenuOpen(false);
        setMobileMoreOpen(false);
        setAutocomplete(null);
        setEditingMsgId(null);
        setActiveTouchMsgId(null);
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        insertMenuRef.current &&
        !insertMenuRef.current.contains(event.target as Node)
      ) {
        setIsInsertMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  // TODO: wire Supabase Realtime / Broadcast / Storage / LiveKit
  // useEffect(() => {
  //   const channel = supabase.channel(`conv:${activeConversationId}`)...
  //   return () => { supabase.removeChannel(channel); };
  // }, [activeConversationId]);

  const closeTransientPopovers = () => {
    setReactionPickerMsgId(null);
    setMoreMenuMsgId(null);
    setIsInsertMenuOpen(false);
    setComposerEmojiOpen(false);
    setGameInviteMenuOpen(false);
    setPollCreatorOpen(false);
    setStatusMenuOpen(false);
    setNotifMenuOpen(false);
    setMobileCallMenuOpen(false);
    setMobileMoreOpen(false);
    setAutocomplete(null);
    setActiveTouchMsgId(null);
  };

  const handleSelectRoom = (roomId: string) => {
    setActiveConversationId(roomId);
    setNavMode('rooms');
    setReplyTo(null);
    setEditingMsgId(null);
    setSearchOpen(false);
    setSearchQuery('');
    setSearchFilters([]);
    closeTransientPopovers();
    setMobileView('chat');
    setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, unread: 0 } : r)));
    // Keep active call running in PiP mini-bar when switching rooms
    setActiveCall((prev) => (prev && !prev.isMinimized ? { ...prev, isMinimized: true } : prev));
  };

  const handleSelectDm = (dmId: string) => {
    setActiveConversationId(dmId);
    setNavMode('dms');
    setReplyTo(null);
    setEditingMsgId(null);
    setSearchOpen(false);
    setSearchQuery('');
    setSearchFilters([]);
    closeTransientPopovers();
    setMobileView('chat');
    setDms((prev) => prev.map((d) => (d.id === dmId ? { ...d, unread: 0 } : d)));
    setActiveCall((prev) => (prev && !prev.isMinimized ? { ...prev, isMinimized: true } : prev));
  };

  const handleCreateRoom = (name: string) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newId = `${slug || 'room'}-${Date.now().toString(36)}`;
    // TODO: wire Supabase insert into `rooms`
    setRooms((prev) => [
      ...prev,
      {
        id: newId,
        name,
        unread: 0,
        muted: false,
        memberIds: ['you', 'user-1'],
        inviteCode: `${(slug || 'rm').slice(0, 4)}-${Math.random().toString(36).slice(2, 6)}`,
      },
    ]);
    setActiveConversationId(newId);
    setNavMode('rooms');
    setMobileView('chat');
    showToast(`Created ${name}`);
  };

  const handleCopyInviteLink = async (room?: Room) => {
    const target = room ?? activeRoom;
    if (!target) return;
    const url = `${window.location.origin}/join/${target.inviteCode}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedRoomId(target.id);
    window.setTimeout(() => setCopiedRoomId((cur) => (cur === target.id ? null : cur)), 1500);
  };

  const handleToggleMuteRoom = (roomId: string) => {
    let nextMuted = false;
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        nextMuted = !r.muted;
        return { ...r, muted: nextMuted };
      })
    );
    showToast(nextMuted ? 'Room muted' : 'Room unmuted');
  };

  const handleToggleMuteActive = () => {
    if (activeRoom) {
      handleToggleMuteRoom(activeRoom.id);
    } else if (activeDm) {
      let nextMuted = false;
      setDms((prev) =>
        prev.map((d) => {
          if (d.id !== activeDm.id) return d;
          nextMuted = !d.muted;
          return { ...d, muted: nextMuted };
        })
      );
      showToast(nextMuted ? 'Chat muted' : 'Chat unmuted');
    }
  };

  const handleLeaveActiveRoom = () => {
    if (!activeRoom) return;
    // TODO: wire Supabase delete membership row
    const leavingName = activeRoom.name;
    const remaining = rooms.filter((r) => r.id !== activeRoom.id);
    setRooms(remaining);
    setRightPanel('none');
    if (remaining.length > 0) {
      setActiveConversationId(remaining[0].id);
      setNavMode('rooms');
    } else if (dms.length > 0) {
      setActiveConversationId(dms[0].id);
      setNavMode('dms');
    }
    showToast(`Left ${leavingName}`);
  };

  const handleClearActiveChat = () => {
    // TODO: wire Supabase delete messages for conversation
    setMessages((prev) => prev.filter((m) => m.conversationId !== activeConversationId));
    showToast('Chat cleared');
  };

  const handleToggleBlockActiveDm = () => {
    if (!activeDmMember) return;
    // TODO: wire Supabase block user action
    setBlockedMemberIds((prev) => {
      const next = !prev[activeDmMember.id];
      showToast(next ? `Blocked ${activeDmMember.name}` : `Unblocked ${activeDmMember.name}`);
      return { ...prev, [activeDmMember.id]: next };
    });
  };

  const handleSkipTrack = useCallback(() => {
    if (queue.length === 0 || !currentTrack) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const next = queue[(idx + 1) % queue.length];
    if (!next) return;
    setCurrentTrackId(next.id);
    setListenPlaying(true);
    // TODO: wire Supabase Broadcast track change event
  }, [queue, currentTrack]);

  const handleOpenQueue = useCallback(() => {
    setQueueModalOpen(true);
  }, []);

  const handleAddTrack = (title: string) => {
    const track: ListenTrack = {
      id: `trk-${Date.now()}`,
      title,
      artist: 'User-added',
      durationSec: 0,
      timestamp: nowISO(),
    };
    if (queue.length === 0) setCurrentTrackId(track.id);
    setQueue((prev) => [...prev, track]);
    showToast(`Queued "${title}"`);
  };

  const handleOpenWatch = (url?: string) => {
    if (url) setWatchUrl(url);
    setWatchOpen(true);
    closeTransientPopovers();
  };

  const handleOpenMeriarc = (entryId: string) => {
    setActiveMeriarcId(entryId);
    setMeriarcs((prev) =>
      prev.map((arc) => (arc.id === entryId ? { ...arc, viewed: true } : arc))
    );
  };

  const handlePublishMeriarc = (slide: {
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: 'image' | 'video';
    filter?: string;
    file?: File | null;
    blob?: Blob | null;
    gradientClass: string;
    caption: string;
    captionStyle: MeriarcCaptionStyle;
    audience: MeriarcAudience;
  }) => {
    // TODO: upload slide.file to Supabase Storage bucket 'meridian-media' + 24h expires_at
    const newSlide = {
      id: `arc-you-${Date.now()}`,
      imageUrl: slide.imageUrl,
      videoUrl: slide.videoUrl,
      mediaType: slide.mediaType,
      filter: slide.filter,
      gradientClass: slide.gradientClass,
      caption: slide.caption,
      captionStyle: slide.captionStyle,
      audience: slide.audience,
      timestamp: nowISO(),
      status: 'live' as const,
      viewerCount: 0,
      reactionCount: 0,
    };
    let targetEntryId = 'arc-you';
    setMeriarcs((prev) => {
      const existing = prev.find((a) => a.memberId === currentUser.id);
      if (existing) {
        targetEntryId = existing.id;
        return prev.map((a) =>
          a.memberId === currentUser.id
            ? { ...a, viewed: false, expiresInLabel: '24h left', slides: [...a.slides, newSlide] }
            : a
        );
      }
      return [
        {
          id: 'arc-you',
          memberId: currentUser.id,
          viewed: false,
          expiresInLabel: '24h left',
          slides: [newSlide],
        },
        ...prev,
      ];
    });
    setActiveMeriarcId(targetEntryId);
    showToast('Meriarc posted');
  };

  const handleReplyToMeriarc = (memberId: string, captionPreview: string, text: string) => {
    const targetDm = dms.find((d) => d.memberId === memberId);
    const targetConvId = targetDm?.id ?? activeConversationId;
    const replyMsg: ChatMessage = {
      id: `arc-reply-${Date.now()}`,
      conversationId: targetConvId,
      authorId: currentUser.id,
      content: text,
      timestamp: nowISO(),
      read: false,
      replyTo: {
        id: `meriarc-${memberId}`,
        authorName: membersById[memberId]?.name ?? 'Meriarc',
        preview: `Meriarc: ${captionPreview}`,
      },
      reactions: [],
      isFresh: true,
    };
    setMessages((prev) => [...prev, replyMsg]);
    showToast(`Replied to ${membersById[memberId]?.name ?? 'User'}'s Meriarc`);
  };

  const handleSendMerishot = (payload: {
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: 'image' | 'video';
    filter?: string;
    file?: File | null;
    blob?: Blob | null;
    gradientClass: string;
    caption: string;
  }) => {
    // TODO: upload payload.file to Supabase Storage bucket 'meridian-media' + 24h expiry timestamp
    const snapMsg: ChatMessage = {
      id: `snap-${Date.now()}`,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content: '',
      timestamp: nowISO(),
      read: false,
      merishot: {
        id: `ms-${Date.now()}`,
        imageUrl: payload.imageUrl,
        videoUrl: payload.videoUrl,
        mediaType: payload.mediaType,
        filter: payload.filter,
        gradientClass: payload.gradientClass,
        caption: payload.caption,
        viewed: false,
      },
      reactions: [],
      isFresh: true,
    };
    setMessages((prev) => [...prev, snapMsg]);
    showToast('Merishot sent');
  };

  const handleOpenMerishot = (msgId: string) => {
    setActiveMerishotMsgId(msgId);
    // Mark viewed immediately so the pill transitions cleanly to muted state
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.merishot
          ? { ...m, merishot: { ...m.merishot, viewed: true } }
          : m
      )
    );
  };

  const handleVotePoll = (messageId: string, optionId: string) => {
    // TODO: wire Supabase Broadcast / Postgres update for poll votes
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.poll) return msg;
        return {
          ...msg,
          poll: {
            ...msg.poll,
            options: msg.poll.options.map((opt) => {
              if (opt.id !== optionId) return opt;
              const nextVoted = !opt.votedByMe;
              return {
                ...opt,
                votedByMe: nextVoted,
                votes: Math.max(0, opt.votes + (nextVoted ? 1 : -1)),
              };
            }),
          },
        };
      })
    );
  };

  const handleCreatePoll = (question: string, options: string[]) => {
    const msgId = `poll-${Date.now()}`;
    const pollMsg: ChatMessage = {
      id: msgId,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content: '',
      timestamp: nowISO(),
      read: true,
      poll: {
        question,
        options: options.map((label, i) => ({
          id: `${msgId}-opt-${i}`,
          label,
          votes: i === 0 ? 1 : 0,
          votedByMe: i === 0,
        })),
      },
      reactions: [],
      isFresh: true,
    };
    // TODO: wire Supabase insert for poll message
    setMessages((prev) => [...prev, pollMsg]);
    showToast('Poll posted');
  };

  const handleOpenGame = (gameId?: GameId) => {
    if (gameId) setActiveGame(gameId);
    setRightPanel('arcade');
    setGameInviteMenuOpen(false);
    setMobileView('chat');
  };

  const handleDropGameInvite = (gameId: GameId) => {
    const meta = GAME_META[gameId];
    const inviteMsg: ChatMessage = {
      id: `invite-${Date.now()}`,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content: '',
      timestamp: nowISO(),
      read: false,
      gameInvite: {
        gameId,
        hostName: currentUser.name,
        label: `${meta.name} rematch - Play Now`,
      },
      reactions: [],
      isFresh: true,
    };
    // TODO: wire Supabase Realtime broadcast for game invite
    setMessages((prev) => [...prev, inviteMsg]);
    setGameInviteMenuOpen(false);
    setActiveGame(gameId);
    setRightPanel('arcade');
  };

  const handleShareGameResult = (result: GameResultPayload) => {
    const resultMsg: ChatMessage = {
      id: `result-${Date.now()}`,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content: '',
      timestamp: nowISO(),
      read: false,
      gameResult: result,
      reactions: [{ emoji: 'ðŸ”¥', count: 1, reactedByMe: true }],
      isFresh: true,
    };
    setMessages((prev) => [...prev, resultMsg]);
    showToast(`Score posted to ${activeTitle}`);
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    const key = `${messageId}-${emoji}`;
    setPoppedKey(key);
    window.setTimeout(() => setPoppedKey((cur) => (cur === key ? null : cur)), 320);

    // TODO: wire Supabase reaction upsert/delete
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        const existing = msg.reactions.find((r) => r.emoji === emoji);
        if (existing) {
          const nextCount = existing.reactedByMe ? existing.count - 1 : existing.count + 1;
          return {
            ...msg,
            reactions:
              nextCount <= 0
                ? msg.reactions.filter((r) => r.emoji !== emoji)
                : msg.reactions.map((r) =>
                    r.emoji === emoji ? { ...r, count: nextCount, reactedByMe: !r.reactedByMe } : r
                  ),
          };
        }
        return { ...msg, reactions: [...msg.reactions, { emoji, count: 1, reactedByMe: true }] };
      })
    );
    setReactionPickerMsgId(null);
  };

  const handleTogglePin = (messageId: string) => {
    let nextPinned = false;
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        nextPinned = !msg.pinned;
        return { ...msg, pinned: nextPinned };
      })
    );
    if (nextPinned) {
      setDismissedPinnedIds((prev) => {
        const next = { ...prev };
        delete next[messageId];
        return next;
      });
    }
    showToast(nextPinned ? 'Message pinned' : 'Message unpinned');
  };

  const handleJumpToMessage = (messageId: string) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMsgId(messageId);
    window.setTimeout(() => setHighlightedMsgId((cur) => (cur === messageId ? null : cur)), 1500);
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingMsgId(msg.id);
    setEditingDraft(msg.content);
    setReactionPickerMsgId(null);
  };

  const handleSaveEdit = (messageId: string) => {
    const trimmed = editingDraft.trim();
    if (!trimmed) return;
    // TODO: wire Supabase update `messages`
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, content: trimmed, edited: true } : m))
    );
    setEditingMsgId(null);
    setEditingDraft('');
  };

  const handleDeleteMessage = (messageId: string) => {
    // Soft delete preserves thread continuity (TODO: wire Supabase soft-delete column)
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              deleted: true,
              content: '',
              reactions: [],
              attachment: undefined,
              attachments: undefined,
              voiceNote: undefined,
              pinned: false,
            }
          : m
      )
    );
    showToast('Message deleted');
  };

  const handleSetNotifLevel = (level: Exclude<NotificationLevel, 'muted'>) => {
    // TODO: wire Supabase notification_settings upsert
    setNotifSettings((prev) => ({
      ...prev,
      [activeConversationId]: { level, mutedUntil: null },
    }));
    setNotifMenuOpen(false);
    showToast(level === 'all' ? 'All messages enabled' : '@Mentions only');
  };

  const handleMutePreset = (preset: MutePreset) => {
    const durationMs =
      preset === '1h' ? 3600_000 : preset === '8h' ? 8 * 3600_000 : null;
    // TODO: wire Supabase mute_until timestamp
    setNotifSettings((prev) => ({
      ...prev,
      [activeConversationId]: {
        level: 'muted',
        mutedUntil: durationMs ? Date.now() + durationMs : null,
        presetLabel: preset === 'always' ? 'Always' : preset,
      },
    }));
    setNotifMenuOpen(false);
    showToast(preset === 'always' ? 'Muted indefinitely' : `Muted for ${preset}`);
  };

  const handleToggleSearchFilter = useCallback((chip: SearchFilterChip) => {
    setSearchFilters((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
    setSearchMatchIdx(0);
  }, []);

  const handleJumpSearchMatch = useCallback(
    (direction: 1 | -1) => {
      if (searchMatches.length === 0) return;
      const nextIdx = (searchMatchIdx + direction + searchMatches.length) % searchMatches.length;
      setSearchMatchIdx(nextIdx);
      const targetId = searchMatches[nextIdx];
      if (targetId) handleJumpToMessage(targetId);
    },
    [searchMatches, searchMatchIdx]
  );

  const handleDraftChange = (value: string, caretPos: number) => {
    setDraft(value);
    const beforeCaret = value.slice(0, caretPos);
    const match = beforeCaret.match(/(?:^|\s)([@#])([A-Za-z0-9 ]{0,20})$/);
    if (match) {
      const trigger = match[1] as '@' | '#';
      const query = match[2];
      const startIndex = caretPos - query.length - 1;
      setAutocomplete({ trigger, query, startIndex, activeIndex: 0 });
    } else {
      setAutocomplete(null);
    }
  };

  const handleSelectAutocomplete = (option: AutocompleteOption) => {
    if (!autocomplete) return;
    const caretPos = textareaRef.current?.selectionStart ?? draft.length;
    const before = draft.slice(0, autocomplete.startIndex);
    const after = draft.slice(caretPos);
    const nextDraft = `${before}${option.insertText}${after}`;
    setDraft(nextDraft);
    setAutocomplete(null);
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      const pos = before.length + option.insertText.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const handlePickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    // TODO: wire Supabase Storage multi-file `attachments` upload
    const added: MessageAttachment[] = files.map((file, idx) => {
      const isImage = file.type.startsWith('image/');
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(previewUrl);
      return {
        id: `att-${Date.now()}-${idx}`,
        kind: isImage ? 'image' : 'file',
        name: file.name,
        size: formatFileSize(file.size),
        url: previewUrl,
        mimeType: file.type,
      };
    });
    setPendingAttachments((prev) => [...prev, ...added].slice(0, 6));
    event.target.value = '';
  };

  const appendTextMessage = (text: string) => {
    const newMsgId = `msg-${Date.now()}`;
    const newMessage: ChatMessage = {
      id: newMsgId,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content: text,
      timestamp: nowISO(),
      dateLabel: formatExactDate(nowISO()),
      read: false,
      readBy: [],
      reactions: [],
      isFresh: true,
    };
    setMessages((prev) => [...prev, newMessage]);
    window.setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === newMsgId ? { ...m, read: true, readBy: ['user-1', 'user-2'] } : m
        )
      );
    }, 1600);
  };

  const handleSendMessage = () => {
    const content = draft.trim();
    if (!content && pendingAttachments.length === 0) return;
    const newMsgId = `msg-${Date.now()}`;
    const single = pendingAttachments.length === 1 ? pendingAttachments[0] : undefined;
    const multi = pendingAttachments.length > 1 ? pendingAttachments : undefined;
    const newMessage: ChatMessage = {
      id: newMsgId,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content,
      timestamp: nowISO(),
      dateLabel: formatExactDate(nowISO()),
      read: false,
      readBy: [],
      replyTo: replyTo ?? undefined,
      attachment: single,
      attachments: multi,
      reactions: [],
      isFresh: true,
    };
    // TODO: wire Supabase insert into `messages`
    setMessages((prev) => [...prev, newMessage]);
    setDraft('');
    setReplyTo(null);
    setPendingAttachments([]);
    setAutocomplete(null);
    setComposerEmojiOpen(false);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    window.setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === newMsgId ? { ...m, read: true, readBy: ['user-1', 'user-2'] } : m
        )
      );
    }, 1600);
  };

  const handleStartRecording = () => {
    setRecordingStartedAt(Date.now());
    setIsRecording(true);
    closeTransientPopovers();
  };

  const handleSendVoiceNote = () => {
    const durationSec = Math.max(
      2,
      Math.round((Date.now() - recordingStartedAt) / 1000)
    );
    const bars = Array.from({ length: 24 }, (_, idx) =>
      Math.round(30 + Math.abs(Math.sin(idx * 0.9 + durationSec)) * 62)
    );
    const newMsgId = `voice-${Date.now()}`;
    const voiceMsg: ChatMessage = {
      id: newMsgId,
      conversationId: activeConversationId,
      authorId: currentUser.id,
      content: '',
      timestamp: nowISO(),
      dateLabel: formatExactDate(nowISO()),
      read: false,
      readBy: [],
      replyTo: replyTo ?? undefined,
      voiceNote: {
        durationSec,
        bars,
        transcript: 'Recorded voice note - automated transcript will sync once uploaded.',
      },
      reactions: [],
      isFresh: true,
    };
    // TODO: wire MediaRecorder upload to Supabase Storage
    setMessages((prev) => [...prev, voiceMsg]);
    setIsRecording(false);
    setReplyTo(null);
    window.setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === newMsgId ? { ...m, read: true, readBy: ['user-1', 'user-2'] } : m
        )
      );
    }, 1600);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    const text =
      msg.content ||
      msg.poll?.question ||
      msg.watchInvite?.title ||
      msg.gameInvite?.label ||
      msg.gameResult?.summary ||
      msg.attachment?.name ||
      '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId((cur) => (cur === msg.id ? null : cur)), 1500);
  };

  const handleStartCall = (mode: CallMode) => {
    // TODO: wire LiveKit token fetch `/api/livekit/token`
    setActiveCall({
      roomId: activeConversationId,
      roomName: activeTitle,
      mode,
      isMuted: false,
      isMinimized: false,
      startedAtMs: Date.now(),
    });
  };

  const canSend = draft.trim().length > 0 || pendingAttachments.length > 0;
  const switcherIndex = navMode === 'rooms' ? 0 : navMode === 'dms' ? 1 : 2;

  const railContent = (
    <div className="flex h-full min-h-0 flex-col antialiased">
      {/* Brand Header */}
      <div className="flex min-h-[58px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] md:h-16 md:py-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <MeridianLogo sizeClassName="h-7 w-7" />
          <span className="truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            Meridian
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={themeMode === 'dark' ? 'Studio Light' : 'Obsidian Dark'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-muted)] transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-95"
            >
              {themeMode === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCreateRoomOpen(true)}
            aria-label="Create Room"
            title="Create Room"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-muted)] transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Switcher Trigger (Ctrl+K) */}
      <div className="shrink-0 px-4 pt-3">
        <button
          type="button"
          onClick={() => setQuickSwitcherOpen(true)}
          className="group flex h-8.5 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-input)] px-3 text-[12px] tracking-tight text-[var(--text-muted)] transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-[0.99]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)]" />
            <span className="truncate">Quick jump</span>
          </span>
          <kbd className="hidden shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-[var(--text-muted)] md:inline-flex">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Meriarc 24h Stories Strip */}
      <MeriarcRow
        currentUser={currentUser}
        currentUserAvatarUrl={profile.avatarUrl}
        ownMeriarc={meriarcs.find((a) => a.memberId === currentUser.id)}
        entries={meriarcs.filter((a) => a.memberId !== currentUser.id)}
        membersById={membersById}
        onOpenMeriarc={handleOpenMeriarc}
        onCreateMeriarc={() => setCreateMeriarcOpen(true)}
      />

      {/* 3-Way Segmented Switcher: Rooms | DMs | Games */}
      <div className="shrink-0 px-4 pt-3">
        <div className="relative grid grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
          <span
            aria-hidden="true"
            className="mrdn-gpu pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-8px)/3)] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-sm backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translate3d(${switcherIndex * 100}%, 0, 0)` }}
          />
          {(['rooms', 'dms', 'games'] as NavMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setNavMode(mode);
                if (mode === 'games') setRightPanel('arcade');
              }}
              className={`relative z-10 h-7 rounded-lg text-[11.5px] font-medium tracking-tight transition-colors duration-200 ${
                navMode === mode
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {mode === 'rooms' ? 'Rooms' : mode === 'dms' ? 'DMs' : 'Games'}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Middle List */}
      <div className="meridian-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
        {navMode === 'rooms' && (
          <nav aria-label="Rooms" className="mrdn-room-enter space-y-1">
            {rooms.map((room) => {
              const isActive = room.id === activeConversationId;
              return (
                <div
                  key={room.id}
                  className={`group relative flex h-10 items-center justify-between gap-1 overflow-hidden rounded-xl pl-3 pr-2 transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? `border ${theme.activePill} shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]`
                      : 'border border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-2 left-0 w-[2px] rounded-full bg-gradient-to-b ${theme.activeRim}`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleSelectRoom(room.id)}
                    className={`flex min-w-0 flex-1 items-center gap-2 text-left text-[13px] tracking-tight transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'font-medium text-white'
                        : 'text-white/60 group-hover:translate-x-0.5 group-hover:text-white/95'
                    }`}
                  >
                    <span className="truncate">{room.name}</span>
                    {room.muted && <BellOff className="h-3 w-3 shrink-0 text-white/35" />}
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyInviteLink(room);
                      }}
                      aria-label={
                        copiedRoomId === room.id
                          ? `Copied invite link for ${room.name}`
                          : `Copy invite link for ${room.name}`
                      }
                      title={copiedRoomId === room.id ? 'Copied' : 'Copy invite link'}
                      className={`h-6 w-6 items-center justify-center rounded-md transition hover:bg-white/[0.08] ${
                        copiedRoomId === room.id
                          ? 'flex text-emerald-400'
                          : 'hidden text-white/40 hover:text-white/95 group-hover:flex'
                      }`}
                    >
                      {copiedRoomId === room.id ? (
                        <Check className="mrdn-presence-pop h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleMuteRoom(room.id);
                      }}
                      aria-label={room.muted ? `Unmute ${room.name}` : `Mute ${room.name}`}
                      title={room.muted ? 'Unmute room' : 'Mute room'}
                      className="hidden h-6 w-6 items-center justify-center rounded-md text-white/45 transition hover:bg-white/[0.1] hover:text-white group-hover:flex"
                    >
                      {room.muted ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                    </button>
                    {room.unread > 0 && (
                      <span
                        data-unread-badge="true"
                        className="mrdn-reaction-pop inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[var(--unread-bg)] px-1.5 font-mono text-[11px] font-semibold leading-none tabular-nums text-[var(--unread-fg)]"
                      >
                        {room.unread}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            {rooms.length === 0 && (
              <p className="py-5 text-center text-[12px] text-white/45">
                No rooms yet - create a room to get started
              </p>
            )}
          </nav>
        )}

        {navMode === 'dms' && (
          <nav aria-label="Direct messages" className="mrdn-room-enter space-y-1">
            {dms.map((dm) => {
              const member = membersById[dm.memberId];
              if (!member) return null;
              const isActive = dm.id === activeConversationId;
              const presence = getPresenceMeta(member.status);
              const isMemberListening = Boolean(
                activeListeningTitle && LISTEN_TOGETHER_MEMBER_IDS.has(member.id)
              );
              return (
                <button
                  key={dm.id}
                  type="button"
                  onClick={() => handleSelectDm(dm.id)}
                  className={`group relative flex min-h-11.5 w-full items-center justify-between gap-2 overflow-hidden rounded-xl px-2.5 py-2 text-left transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                    isActive
                      ? `border ${theme.activePill} shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]`
                      : 'border border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-2 left-0 w-[2px] rounded-full bg-gradient-to-b ${theme.activeRim}`}
                    />
                  )}
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
                    <div className="relative h-7.5 w-7.5 shrink-0">
                      <div
                        className={`flex h-full w-full items-center justify-center rounded-full border bg-gradient-to-br font-mono text-[10px] font-semibold ${member.accentClass}`}
                      >
                        {member.initials}
                      </div>
                      <PresenceBadge
                        status={member.status}
                        size="sm"
                        className="absolute -bottom-0.5 -right-0.5"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-[13px] tracking-tight ${
                          isActive
                            ? 'font-medium text-white'
                            : 'text-white/80 group-hover:text-white'
                        }`}
                      >
                        {member.name}
                      </span>
                      <ListeningActivityLine
                        trackTitle={currentTrack?.title ?? ''}
                        fallbackText={presence.label}
                        isActive={isMemberListening}
                      />
                    </div>
                  </div>
                  {dm.unread > 0 && (
                    <span
                      data-unread-badge="true"
                      className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[var(--unread-bg)] px-1.5 font-mono text-[11px] font-semibold leading-none tabular-nums text-[var(--unread-fg)]"
                    >
                      {dm.unread}
                    </span>
                  )}
                </button>
              );
            })}
            {dms.length === 0 && (
              <p className="py-5 text-center text-[12px] text-white/45">
                No chats yet - click + to start
              </p>
            )}
          </nav>
        )}

        {navMode === 'games' && (
          <div className="mrdn-room-enter space-y-2">
            {(['tictactoe', 'memory'] as GameId[]).map((gameId) => {
              const meta = GAME_META[gameId];
              const isSelected = rightPanel === 'arcade' && activeGame === gameId;
              return (
                <button
                  key={gameId}
                  type="button"
                  onClick={() => handleOpenGame(gameId)}
                  className={`group w-full rounded-xl border p-3 text-left transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                    isSelected
                      ? 'border-white/[0.16] border-t-white/[0.22] bg-white/[0.08]'
                      : 'border-white/[0.07] bg-white/[0.025] hover:border-white/[0.14] hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold tracking-tight text-white/95">
                      {meta.name}
                    </span>
                    <span className="font-mono text-[9.5px] tabular-nums text-white/45">
                      {meta.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-snug text-white/45 transition-colors group-hover:text-white/60">
                    {meta.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Call PiP Mini-Bar (persists across room switches) */}
      {activeCall && activeCall.isMinimized && (
        <ActiveCallMiniBar
          roomName={activeCall.roomName}
          mode={activeCall.mode}
          startedAtMs={activeCall.startedAtMs}
          isMuted={activeCall.isMuted}
          onToggleMute={() =>
            setActiveCall((prev) => (prev ? { ...prev, isMuted: !prev.isMuted } : prev))
          }
          onReturn={() =>
            setActiveCall((prev) => (prev ? { ...prev, isMinimized: false } : prev))
          }
          onLeave={() => setActiveCall(null)}
        />
      )}

      {/* Pinned Bottom Dock: Unified User Profile & Live Listening Activity Card */}
      <div className="mt-auto shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-2.5 md:px-4 md:pb-4 md:pt-3">
        <div className="relative">
          {statusMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mrdn-preview-in mrdn-gpu absolute bottom-full left-0 right-0 z-30 mb-2 rounded-2xl border border-[var(--border-subtle)] border-t-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--pane-shadow)] backdrop-blur-md"
            >
              {/* Popover Profile & Live Activity Header */}
              <div className="mb-1 flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2">
                <button
                  type="button"
                  onClick={() => {
                    setStatusMenuOpen(false);
                    setQueueModalOpen(true);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-[12px] font-medium tracking-tight text-white/95">
                    {currentUser.name}
                  </p>
                  {currentTrack && (
                    <ListeningActivityLine
                      trackTitle={currentTrack.title}
                      fallbackText={profile.customStatus || getPresenceMeta(profile.status).label}
                      isActive={listenPlaying}
                      className="mt-0.5"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setListenPlaying((prev) => !prev)}
                  aria-label={listenPlaying ? 'Pause Listen Together' : 'Play Listen Together'}
                  title={listenPlaying ? 'Pause' : 'Play'}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.05] text-white/80 transition hover:bg-white/[0.12] hover:text-white active:scale-95"
                >
                  {listenPlaying ? (
                    <Pause className="h-2.5 w-2.5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                  )}
                </button>
              </div>

              <p className="px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/40">
                Set status
              </p>
              {SELECTABLE_PRESENCE_STATUSES.map((status) => {
                const meta = getPresenceMeta(status);
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setProfile((prev) => ({ ...prev, status }));
                      setStatusMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium tracking-tight transition ${
                      profile.status === status
                        ? 'bg-white/[0.1] text-white'
                        : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <PresenceBadge status={status} size="sm" />
                      {meta.label}
                    </span>
                    {profile.status === status && <Check className="h-3.5 w-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          )}

          <div
            data-testid="unified-user-card"
            className="group/usercard overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-2.5 pb-1.5 pt-2 transition-colors duration-200 hover:border-[var(--border-strong)] md:pb-2 md:pt-2.5"
          >
            {/* Primary Profile Row */}
            <div className="flex items-start gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStatusMenuOpen((prev) => !prev);
                }}
                aria-label="Change presence status"
                className="relative mt-0.5 h-8 w-8 shrink-0 rounded-full transition-transform duration-150 hover:scale-[1.03] active:scale-95"
              >
                <div className={`h-full w-full rounded-full bg-gradient-to-br p-[1.5px] ${activeRing.ringClass}`}>
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-[#09090e] font-mono text-[10.5px] font-semibold text-white">
                      {currentUser.initials}
                    </div>
                  )}
                </div>
                <PresenceBadge
                  status={profile.status}
                  size="sm"
                  className="absolute -bottom-0.5 -right-0.5"
                />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStatusMenuOpen((prev) => !prev);
                    }}
                    className="flex min-w-0 items-center gap-1.5 rounded-md text-left transition-colors hover:text-white"
                  >
                    <span className="truncate text-[12.5px] font-medium leading-tight tracking-tight text-white/95">
                      {currentUser.name}
                    </span>
                    {userActivity === 'viewing-meriarc' && (
                      <span
                        title="Viewing Meriarc"
                        aria-label="Viewing Meriarc"
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500/35 to-cyan-400/30 text-[#22d3ee]"
                      >
                        <Orbit className="h-2.5 w-2.5" />
                      </span>
                    )}
                    {userActivity === 'sending-merishot' && (
                      <span
                        title="Sending Merishot"
                        aria-label="Sending Merishot"
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-500/25 text-[#22d3ee]"
                      >
                        <Aperture className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      aria-label="Settings"
                      title="Settings"
                      className="group/settings flex h-6 w-6 items-center justify-center rounded-md text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-95"
                    >
                      <Settings className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/settings:rotate-90" />
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      aria-label="Sign out"
                      title="Sign out"
                      className="group/signout flex h-6 w-6 items-center justify-center rounded-md text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-95"
                    >
                      <LogOut className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/signout:translate-x-0.5" />
                    </button>
                  </div>
                </div>

                {/* Live Listening Activity Line (fades smoothly to custom status when paused) */}
                <button
                  type="button"
                  onClick={() => {
                    if (listenPlaying) {
                      setQueueModalOpen(true);
                    } else {
                      setStatusMenuOpen((prev) => !prev);
                    }
                  }}
                  className="mt-0.5 flex w-full min-w-0 items-center rounded-md text-left"
                >
                  {currentTrack ? (
                    <ListeningActivityLine
                      trackTitle={currentTrack.title}
                      fallbackText={profile.customStatus || getPresenceMeta(profile.status).label}
                      isActive={listenPlaying}
                      className="w-full"
                    />
                  ) : (
                    <span className="truncate text-[10px] text-white/40">Queue is empty</span>
                  )}
                </button>
              </div>
            </div>

            {/* Isolated 1Hz Listen Together Micro-Bar (GPU scaleX, zero workspace re-renders) */}
            {currentTrack ? <ListenProgressBar
              trackId={currentTrack.id}
              durationSec={currentTrack.durationSec}
              isPlaying={listenPlaying && currentTrack.durationSec > 0}
              onTrackComplete={handleSkipTrack}
              onOpenQueue={handleOpenQueue}
              controls={
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setListenPlaying((prev) => !prev)}
                    aria-label={listenPlaying ? 'Pause' : 'Play'}
                    title={listenPlaying ? 'Pause' : 'Play'}
                    className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                      listenPlaying
                        ? 'border-white/[0.12] bg-white/[0.08] text-white/95 hover:bg-white hover:text-[#050508]'
                        : 'border-white/[0.07] bg-white/[0.04] text-white/65 hover:bg-white/[0.12] hover:text-white'
                    }`}
                  >
                    {listenPlaying ? (
                      <Pause className="h-2.5 w-2.5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipTrack}
                    aria-label="Skip track"
                    title="Skip track"
                    className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-white/55 transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.1] hover:text-white/95 active:scale-95"
                  >
                    <SkipForward className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenQueue}
                    aria-label="Open shared queue"
                    title="Open Listen Together"
                    className="flex h-6 w-6 items-center justify-center rounded-lg text-white/45 transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.08] hover:text-white/95 active:scale-95"
                  >
                    <Maximize2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              }
            /> : (
              <button
                type="button"
                onClick={handleOpenQueue}
                className="mt-1.5 w-full border-t border-[var(--border-subtle)] pt-2 text-left font-mono text-[9.5px] text-[var(--text-muted)]"
              >
                Queue is empty
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const stageMotionClass = isExiting ? 'mrdn-portal-out' : isEntering ? 'mrdn-portal-in' : '';

  return (
    <div
      data-reduced-motion={preferences.reducedMotion ? 'true' : undefined}
      data-mobile-view={mobileView}
      className={`relative flex h-[100dvh] w-full max-w-[100vw] overflow-x-hidden overflow-y-hidden bg-[var(--bg-base)] p-0 md:gap-3 md:p-3 ${stageMotionClass}`}
      onClick={closeTransientPopovers}
    >
      {/* Two focused ambient orbs for crisp color refraction behind smoked glass */}
      {preferences.showOrbs && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div
            className={`mrdn-orb-a absolute -left-[8%] -top-[18%] h-[580px] w-[580px] rounded-full blur-[135px] transition-colors duration-700 ${theme.orbTop}`}
          />
          <div
            className={`mrdn-orb-b absolute -bottom-[20%] -right-[6%] h-[560px] w-[560px] rounded-full blur-[135px] transition-colors duration-700 ${theme.orbBottom}`}
          />
        </div>
      )}

      {/* Left Sidebar (Full-screen slide pane on mobile < md, docked 272px on desktop) */}
      <aside
        className={`mrdn-pane-left mrdn-gpu fixed inset-0 z-20 flex w-full flex-col overflow-hidden rounded-none border-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:static md:z-10 md:h-full md:w-[272px] md:shrink-0 md:translate-x-0 md:pointer-events-auto md:rounded-[24px] ${
          mobileView === 'list'
            ? 'translate-x-0 pointer-events-auto'
            : '-translate-x-full pointer-events-none'
        } ${paneClass}`}
      >
        {railContent}
      </aside>

      {/* Center Main Chat Stage (Full-screen slide pane on mobile < md, center pane on desktop) */}
      <main
        className={`mrdn-pane-center mrdn-gpu fixed inset-0 z-10 flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:static md:translate-x-0 md:pointer-events-auto md:rounded-[24px] ${
          mobileView === 'chat'
            ? 'translate-x-0 pointer-events-auto'
            : 'translate-x-full pointer-events-none'
        } ${paneClass}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />

        {/* Crisp Zero-Overlap Top Bar */}
        <header className="relative z-20 flex min-h-[60px] shrink-0 items-center justify-between gap-2.5 overflow-visible border-b border-[var(--border-subtle)] px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] antialiased md:h-16 md:px-5 md:py-0">
          {/* Left: Back (mobile) + Avatar/Initial + Stacked Title & Live Status */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              aria-label="Back to rooms"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-primary)] transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] active:scale-95 md:hidden"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setRightPanel((prev) => (prev === 'drawer' ? 'none' : 'drawer'))}
              title="Open chat info & shared vault"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-1 text-left transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--surface-hover)] active:scale-[0.985]"
            >
              {activeDmMember ? (
                <div className="relative h-8 w-8 shrink-0">
                  <div
                    className={`flex h-full w-full items-center justify-center rounded-full border bg-gradient-to-br font-mono text-[10.5px] font-semibold ${activeDmMember.accentClass}`}
                  >
                    {activeDmMember.initials}
                  </div>
                  <PresenceBadge
                    status={activeDmMember.status}
                    size="sm"
                    className="absolute -bottom-0.5 -right-0.5"
                  />
                </div>
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {activeTitle.slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="flex min-w-0 flex-col leading-tight">
                <h1 className="truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                  {activeTitle}
                </h1>
                <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] leading-none tabular-nums text-[var(--text-muted)]">
                  {isRoomView ? (
                    <>
                      <span className="mrdn-live-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[#10b981]" />
                      <span className="truncate">Live</span>
                    </>
                  ) : (
                    <>
                      <PresenceBadge status={activeDmMember?.status ?? 'online'} size="sm" />
                      <span className="truncate">
                        {getPresenceMeta(activeDmMember?.status ?? 'online').label}
                      </span>
                    </>
                  )}
                </span>
              </div>
            </button>
          </div>

          {/* Mobile Right Controls (< 768px): Call, Search, More (...) */}
          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            {/* Call Trigger Popover */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setMobileCallMenuOpen((prev) => !prev);
                }}
                aria-label="Start call"
                aria-expanded={mobileCallMenuOpen}
                title="Voice or Video call"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-primary)] transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] active:scale-95"
              >
                <Video className="h-4 w-4" />
              </button>

              {mobileCallMenuOpen && (
                <div
                  role="menu"
                  aria-label="Call options"
                  className="mrdn-preview-in mrdn-gpu absolute right-0 top-full z-40 mt-2 w-44 rounded-2xl border border-[var(--border-subtle)] border-t-[var(--border-strong)] bg-[var(--bg-surface)]/96 p-1.5 shadow-[var(--pane-shadow)] backdrop-blur-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileCallMenuOpen(false);
                      handleStartCall('voice');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
                  >
                    <Phone className="h-4 w-4 text-[var(--text-muted)]" />
                    <span>Voice Call</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileCallMenuOpen(false);
                      handleStartCall('video');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
                  >
                    <Video className="h-4 w-4 text-[var(--accent-cyan)]" />
                    <span>Video Call</span>
                  </button>
                </div>
              )}
            </div>

            {/* Search */}
            <button
              type="button"
              onClick={() => {
                setMobileCallMenuOpen(false);
                setMobileMoreOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              aria-label="Search in room"
              title="Search in room"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                searchOpen
                  ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>

            {/* More Menu (...) */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setMobileCallMenuOpen(false);
                  setMobileMoreOpen((prev) => !prev);
                }}
                aria-label="More room actions"
                aria-expanded={mobileMoreOpen}
                title="More actions"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                  mobileMoreOpen
                    ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {mobileMoreOpen && (
                <div
                  role="menu"
                  aria-label="Room actions"
                  className="mrdn-preview-in mrdn-gpu absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-[var(--border-subtle)] border-t-[var(--border-strong)] bg-[var(--bg-surface)]/96 p-1.5 shadow-[var(--pane-shadow)] backdrop-blur-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      handleOpenWatch();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
                  >
                    <Tv className="h-4 w-4 text-[var(--text-muted)]" />
                    <span>Watch Together</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setRightPanel((prev) => (prev === 'arcade' ? 'none' : 'arcade'));
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
                  >
                    <Gamepad2 className="h-4 w-4 text-[var(--text-muted)]" />
                    <span>Arcade Games</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      if (activeNotifSetting.level === 'all') {
                        handleSetNotifLevel('mentions');
                      } else if (activeNotifSetting.level === 'mentions') {
                        handleMutePreset('always');
                      } else {
                        handleSetNotifLevel('all');
                      }
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
                  >
                    <span className="flex items-center gap-2.5">
                      {activeNotifSetting.level === 'muted' ? (
                        <BellOff className="h-4 w-4 text-rose-400" />
                      ) : activeNotifSetting.level === 'mentions' ? (
                        <AtSign className="h-4 w-4 text-indigo-400" />
                      ) : (
                        <Bell className="h-4 w-4 text-[var(--text-muted)]" />
                      )}
                      <span>Notifications</span>
                    </span>
                    <span className="font-mono text-[10px] capitalize text-[var(--text-muted)]">
                      {activeNotifSetting.level === 'all'
                        ? 'All'
                        : activeNotifSetting.level === 'mentions'
                          ? '@Only'
                          : 'Muted'}
                    </span>
                  </button>

                  <div aria-hidden="true" className="my-1 h-px bg-[var(--border-subtle)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setRightPanel((prev) => (prev === 'drawer' ? 'none' : 'drawer'));
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
                  >
                    <PanelRight className="h-4 w-4 text-[var(--text-muted)]" />
                    <span>Room Vault &amp; Info</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Desktop Right Controls (md+): Calm, breathable h-9 rounded-xl glassmorphic layout */}
          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            {/* Quiet low-contrast utility icon group */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Search in room"
                title="Search in room (Ctrl+F)"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                  searchOpen
                    ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                    : 'border-transparent bg-transparent text-[var(--text-muted)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                }`}
              >
                <Search className="h-4 w-4" />
              </button>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNotifMenuOpen((prev) => !prev);
                  }}
                  aria-label="Notification settings"
                  title="Notifications & mute"
                  className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                    notifMenuOpen || activeNotifSetting.level !== 'all'
                      ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                      : 'border-transparent bg-transparent text-[var(--text-muted)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                  }`}
                >
                  {activeNotifSetting.level === 'muted' ? (
                    <BellOff className="h-4 w-4 text-rose-400" />
                  ) : activeNotifSetting.level === 'mentions' ? (
                    <AtSign className="h-4 w-4 text-indigo-400" />
                  ) : (
                    <Bell className="h-4 w-4" />
                  )}
                </button>
                {notifMenuOpen && (
                  <NotificationMenuPopover
                    setting={activeNotifSetting}
                    onSetLevel={handleSetNotifLevel}
                    onMutePreset={handleMutePreset}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setRightPanel((prev) => (prev === 'drawer' ? 'none' : 'drawer'))}
                aria-label="Toggle room details"
                title="Members, Pinned & Vault"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                  rightPanel === 'drawer'
                    ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                    : 'border-transparent bg-transparent text-[var(--text-muted)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                }`}
              >
                <PanelRight className="h-4 w-4" />
              </button>
            </div>

            {/* Compact icon-only Activity buttons with tooltips */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleOpenWatch()}
                aria-label="Watch Together"
                title="Watch Together"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 text-[var(--text-secondary)] backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-95"
              >
                <Tv className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setRightPanel((prev) => (prev === 'arcade' ? 'none' : 'arcade'))}
                aria-label="Games Arcade"
                title="Arcade Games"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                  rightPanel === 'arcade'
                    ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
              </button>
            </div>

            <span aria-hidden="true" className="h-5 w-px shrink-0 bg-[var(--border-subtle)]" />

            {/* Primary Call Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStartCall('voice')}
                aria-label="Start voice call"
                title="Voice Call"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 text-[12.5px] font-medium tracking-tight text-[var(--text-primary)] whitespace-nowrap backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Voice</span>
              </button>

              <button
                type="button"
                onClick={() => handleStartCall('video')}
                aria-label="Start video call"
                title="Video Call"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-[12.5px] font-semibold tracking-tight text-[#050508] whitespace-nowrap transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200 active:scale-[0.97]"
              >
                <Video className="h-3.5 w-3.5" />
                <span>Video</span>
              </button>
            </div>
          </div>
        </header>

        {/* In-Room Search Bar (Ctrl+F) */}
        {searchOpen && (
          <InRoomSearchBar
            query={searchQuery}
            activeFilters={searchFilters}
            matchCount={searchMatches.length}
            currentMatchIndex={
              searchMatches.length === 0 ? 0 : Math.min(searchMatchIdx, searchMatches.length - 1)
            }
            onChangeQuery={(value) => {
              setSearchQuery(value);
              setSearchMatchIdx(0);
            }}
            onToggleFilter={handleToggleSearchFilter}
            onPrev={() => handleJumpSearchMatch(-1)}
            onNext={() => handleJumpSearchMatch(1)}
            onClose={() => {
              setSearchOpen(false);
              setSearchQuery('');
              setSearchFilters([]);
            }}
          />
        )}

        {/* Pinned Announcement Banner */}
        {pinnedBannerMsg && (
          <div className="group/pin shrink-0 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2 backdrop-blur-md transition-colors duration-200 hover:bg-white/[0.04] sm:px-6">
            <div className="mx-auto flex max-w-[780px] items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleJumpToMessage(pinnedBannerMsg.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-[12px] tracking-tight transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/pin:translate-x-0.5"
              >
                <Pin className={`h-3.5 w-3.5 shrink-0 ${theme.textAccent}`} />
                <span className="shrink-0 font-semibold text-white/90">Pinned</span>
                <span className="truncate text-white/50 transition-colors group-hover/pin:text-white/80">
                  {pinnedBannerMsg.content || pinnedBannerMsg.attachment?.name || 'Announcement'}
                </span>
                <span className="ml-auto hidden shrink-0 font-mono text-[10px] text-white/35 opacity-0 transition-opacity duration-200 group-hover/pin:opacity-100 sm:inline">
                  Jump
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDismissedPinnedIds((prev) => ({ ...prev, [pinnedBannerMsg.id]: true }))
                }
                aria-label="Dismiss pinned banner"
                title="Dismiss"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white/40 transition hover:bg-white/[0.08] hover:text-white/90"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Message Feed */}
        <div
          ref={feedScrollRef}
          className="meridian-scroll relative min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-6 sm:px-6"
        >
          <div
            key={activeConversationId}
            className={`mrdn-room-enter mx-auto max-w-[780px] ${
              preferences.density === 'compact' ? 'space-y-3' : 'space-y-5'
            }`}
          >
            {conversationMessages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] border-t-white/[0.12] bg-white/[0.03] text-white/60">
                  <Sparkles className="h-4 w-4" />
                </span>
                <p className="text-[14.5px] font-semibold tracking-tight text-white/95">
                  No messages yet
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] text-white/40">
                  Press
                  <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[9.5px]">
                    Enter
                  </kbd>
                  to send
                </p>
              </div>
            ) : (
              conversationMessages.map((msg, msgIndex) => {
                const prevMsg = msgIndex > 0 ? conversationMessages[msgIndex - 1] : null;
                const showDateDivider =
                  Boolean(msg.dateLabel) && msg.dateLabel !== prevMsg?.dateLabel;
                const showUnreadLine = Boolean(msg.unreadStart);
                const author = membersById[msg.authorId] ?? currentUser;
                const isYou = author.id === currentUser.id;
                const isCopied = copiedId === msg.id;
                const isEditing = editingMsgId === msg.id;
                const pickerOpen = reactionPickerMsgId === msg.id;
                const moreOpen = moreMenuMsgId === msg.id;
                const imageFailed = failedImages[msg.id];
                const detectedUrl = !msg.deleted && msg.content ? extractFirstUrl(msg.content) : null;
                const isSearchHit = searchOpen && searchMatchSet.has(msg.id);
                const showReceiptStack =
                  isYou &&
                  preferences.showReadReceipts &&
                  msg.id === lastOutgoingMsgId &&
                  Array.isArray(msg.readBy) &&
                  msg.readBy.length > 0;
                const imageAttachments = msg.attachments?.filter((a) => a.kind === 'image') ?? [];
                const fileAttachments = msg.attachments?.filter((a) => a.kind === 'file') ?? [];

                const floatingToolbar = msg.deleted ? null : (
                  <div
                    role="toolbar"
                    aria-label="Message actions"
                    className={`mrdn-gpu absolute -top-3.5 right-1 z-20 flex items-center gap-0.5 rounded-xl border border-white/[0.09] border-t-white/[0.14] bg-[#0c0c13]/92 p-0.5 shadow-xl backdrop-blur-md transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      pickerOpen || moreOpen || activeTouchMsgId === msg.id
                        ? 'pointer-events-auto translate-y-0 opacity-100'
                        : 'pointer-events-none translate-y-0.5 opacity-0 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReactionPickerMsgId(pickerOpen ? null : msg.id);
                        setMoreMenuMsgId(null);
                      }}
                      aria-label="React"
                      title="React"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/[0.08] hover:text-white"
                    >
                      <SmilePlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setReplyTo({
                          id: msg.id,
                          authorName: author.name,
                          preview:
                            msg.content ||
                            msg.poll?.question ||
                            msg.watchInvite?.title ||
                            (msg.merishot ? 'Merishot' : undefined) ||
                            msg.gameInvite?.label ||
                            (msg.voiceNote ? 'Voice note' : msg.attachment?.name) ||
                            'Message',
                        })
                      }
                      aria-label="Reply"
                      title="Reply"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/[0.08] hover:text-white"
                    >
                      <Reply className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePin(msg.id)}
                      aria-label={msg.pinned ? 'Unpin' : 'Pin'}
                      title={msg.pinned ? 'Unpin' : 'Pin'}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-white/[0.08] ${
                        msg.pinned ? theme.textAccent : 'text-white/55 hover:text-white'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg)}
                      aria-label={isCopied ? 'Copied' : 'Copy'}
                      title={isCopied ? 'Copied' : 'Copy'}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-white/[0.08] ${
                        isCopied ? 'text-emerald-400' : 'text-white/55 hover:text-white'
                      }`}
                    >
                      {isCopied ? (
                        <Check className="mrdn-presence-pop h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMoreMenuMsgId(moreOpen ? null : msg.id);
                        setReactionPickerMsgId(null);
                      }}
                      aria-label="More actions"
                      title="More"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/[0.08] hover:text-white"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>

                    {pickerOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mrdn-preview-in mrdn-gpu absolute bottom-9 right-0 z-30 flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#0e0e16]/96 p-1 shadow-[0_14px_36px_rgba(0,0,0,0.85)] backdrop-blur-md"
                      >
                        {QUICK_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleToggleReaction(msg.id, emoji)}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-sm transition hover:scale-110 hover:bg-white/[0.12]"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}

                    {moreOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mrdn-preview-in mrdn-gpu absolute right-0 top-9 z-30 w-36 rounded-xl border border-white/[0.1] bg-[#0e0e16]/96 p-1 shadow-[0_16px_40px_rgba(0,0,0,0.88)] backdrop-blur-md"
                      >
                        {isYou && msg.content && (
                          <button
                            type="button"
                            onClick={() => {
                              handleStartEdit(msg);
                              setMoreMenuMsgId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-white/80 transition hover:bg-white/[0.08] hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            handleTogglePin(msg.id);
                            setMoreMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-white/80 transition hover:bg-white/[0.08] hover:text-white"
                        >
                          <Pin className="h-3.5 w-3.5" />
                          <span>{msg.pinned ? 'Unpin' : 'Pin message'}</span>
                        </button>
                        {isYou && (
                          <button
                            type="button"
                            onClick={() => {
                              handleDeleteMessage(msg.id);
                              setMoreMenuMsgId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-rose-400 transition hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );

                return (
                  <React.Fragment key={msg.id}>
                    {showDateDivider && (
                      <div
                        role="separator"
                        aria-label={msg.dateLabel}
                        className="flex items-center gap-3 py-1"
                      >
                        <span className="h-px flex-1 bg-white/[0.06]" />
                        <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] tracking-tight text-white/45">
                          {msg.dateLabel}
                        </span>
                        <span className="h-px flex-1 bg-white/[0.06]" />
                      </div>
                    )}

                    {showUnreadLine && (
                      <div
                        role="separator"
                        aria-label="New messages"
                        className="flex items-center gap-2.5 py-1"
                      >
                        <span className="h-px flex-1 bg-[#22d3ee]/45" />
                        <span className="rounded-full border border-cyan-400/35 bg-cyan-500/12 px-2 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-[#22d3ee]">
                          New messages
                        </span>
                        <span className="h-px flex-1 bg-[#22d3ee]/45" />
                      </div>
                    )}

                    <div
                      id={`msg-${msg.id}`}
                      onClick={(e) => {
                        if (msg.deleted) return;
                        if ((e.target as HTMLElement).closest('button, a, input, textarea')) return;
                        e.stopPropagation();
                        setActiveTouchMsgId((prev) => (prev === msg.id ? null : msg.id));
                      }}
                      className={`group relative flex items-start gap-2.5 rounded-2xl px-1.5 py-1 transition-colors hover:bg-white/[0.018] sm:gap-3 sm:px-2 ${
                        isYou ? 'justify-end' : 'justify-start'
                      } ${msg.isFresh ? 'mrdn-msg-enter' : ''} ${
                        highlightedMsgId === msg.id ? 'mrdn-jump-highlight' : ''
                      } ${isSearchHit ? 'ring-1 ring-cyan-400/35 bg-cyan-500/[0.04]' : ''}`}
                    >
                      {floatingToolbar}

                    {!isYou && (
                      <div
                        aria-hidden="true"
                        className={`mt-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br font-mono text-[11px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] ${author.accentClass}`}
                      >
                        {author.initials}
                      </div>
                    )}

                    <div
                      className={`flex min-w-0 max-w-[84%] flex-col sm:max-w-[72%] ${
                        isYou ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center gap-2 px-1">
                        {!isYou && (
                          <span className="text-[12.5px] font-medium text-zinc-200">
                            {author.name}
                          </span>
                        )}
                        <span className="font-mono text-[10.5px] tabular-nums text-zinc-500">
                          {formatExactTime(msg.timestamp)}
                        </span>
                        {msg.edited && (
                          <span className="font-mono text-[10px] text-zinc-500">(edited)</span>
                        )}
                        {isYou && preferences.showReadReceipts && (
                          <CheckCheck
                            aria-label={msg.read ? 'Read' : 'Sent'}
                            className={`h-3.5 w-3.5 ${msg.read ? theme.readCheck : 'text-zinc-500'}`}
                          />
                        )}
                      </div>

                      {/* Soft-deleted placeholder */}
                      {msg.deleted ? (
                        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.018] px-4 py-2 text-[12.5px] italic text-white/38">
                          Message deleted
                        </div>
                      ) : msg.poll ? (
                        <PollCard
                          poll={msg.poll}
                          barGradientClass={theme.pollBar}
                          onVote={(optionId) => handleVotePoll(msg.id, optionId)}
                        />
                      ) : msg.merishot ? (
                        /* Ephemeral Merishot Pill */
                        <MerishotMessagePill
                          merishot={msg.merishot}
                          onOpen={() => handleOpenMerishot(msg.id)}
                        />
                      ) : msg.watchInvite ? (
                        /* Watch Together Invite Card */
                        <div className="w-full min-w-0 max-w-[360px] rounded-2xl border border-white/[0.07] border-t-white/[0.12] bg-[#0b0b10]/90 p-4">
                          <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/80">
                              <Tv className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-[13.5px] font-semibold leading-snug tracking-tight text-white/95">
                                {msg.watchInvite.hostName} started Watch Together
                              </p>
                              <p className="mt-0.5 break-words text-[12px] text-white/60 sm:truncate">
                                {msg.watchInvite.title}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenWatch(msg.watchInvite?.url)}
                            className="mt-3.5 inline-flex h-8 w-full items-center justify-center rounded-lg bg-white text-xs font-semibold text-[#050508] transition hover:bg-zinc-200 active:scale-[0.98]"
                          >
                            Join Watch
                          </button>
                        </div>
                      ) : msg.gameInvite ? (
                        /* Game Invite Card */
                        <div className="w-full min-w-0 max-w-[340px] rounded-2xl border border-white/[0.07] border-t-white/[0.12] bg-[#0b0b10]/90 p-4">
                          <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/80">
                              <Gamepad2 className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-[13.5px] font-semibold leading-snug tracking-tight text-white/95">
                                {msg.gameInvite.label}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-white/40">
                                {GAME_META[msg.gameInvite.gameId].name} . Arcade
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenGame(msg.gameInvite!.gameId)}
                            className="mt-3.5 inline-flex h-8 w-full items-center justify-center rounded-lg bg-white text-xs font-semibold text-[#050508] transition hover:bg-zinc-200 active:scale-[0.98]"
                          >
                            Play Now
                          </button>
                        </div>
                      ) : msg.gameResult ? (
                        /* Game Result Card */
                        <div className="w-full min-w-0 max-w-[340px] rounded-2xl border border-white/[0.07] border-t-white/[0.12] bg-[#0b0b10]/90 p-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-emerald-400">
                              <Trophy className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-[13px] font-semibold tracking-tight text-white/95">
                                {msg.gameResult.title}
                              </p>
                              <p className="mt-0.5 break-words text-[12px] text-white/60">
                                {msg.gameResult.summary}
                              </p>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5">
                            <span className="font-mono text-[11px] font-medium tabular-nums text-white/80">
                              {msg.gameResult.metric}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenGame(msg.gameResult!.gameId)}
                              className="text-[11.5px] font-medium text-white/60 transition hover:text-white/95"
                            >
                              Challenge
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Standard Smoked-Glass Bubble */
                        <div
                          className={`max-w-full min-w-0 rounded-2xl border leading-relaxed antialiased shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${
                            preferences.density === 'compact' ? 'px-3.5 py-2' : 'px-4 py-2.5 sm:px-[18px] sm:py-3'
                          } ${
                            preferences.fontSize === 'small'
                              ? 'text-[13px]'
                              : preferences.fontSize === 'large'
                                ? 'text-[15.5px]'
                                : 'text-[14px]'
                          } ${
                            isYou
                              ? theme.ownBubble
                              : 'border-white/[0.07] border-t-white/[0.10] bg-white/[0.03] text-white/90'
                          }`}
                        >
                          {msg.replyTo && (
                            <button
                              type="button"
                              onClick={() => handleJumpToMessage(msg.replyTo!.id)}
                              className="mb-2 flex w-full items-center gap-2 rounded-r-lg border-l-2 border-white/25 bg-black/22 py-1 pl-2.5 pr-2 text-left transition-colors hover:border-[#22d3ee]/70 hover:bg-black/32"
                            >
                              <span className="truncate text-[11.5px] text-white/55">
                                <span className={`font-medium ${theme.textAccent}`}>
                                  {msg.replyTo.authorName}:
                                </span>{' '}
                                &ldquo;{msg.replyTo.preview}&rdquo;
                              </span>
                            </button>
                          )}

                          {isEditing ? (
                            <div className="w-full min-w-0 space-y-2">
                              <textarea
                                rows={2}
                                autoFocus
                                value={editingDraft}
                                onChange={(e) => setEditingDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSaveEdit(msg.id);
                                  }
                                  if (e.key === 'Escape') setEditingMsgId(null);
                                }}
                                className="w-full resize-none rounded-xl border border-white/[0.22] bg-black/45 px-3 py-2 text-base text-white outline-none md:text-[13.5px]"
                              />
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingMsgId(null)}
                                  className="rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] text-zinc-300"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(msg.id)}
                                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#050508]"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            msg.content && (
                              <p className="whitespace-pre-wrap break-words">
                                <HighlightedText
                                  text={msg.content}
                                  query={searchOpen ? searchQuery : undefined}
                                />
                              </p>
                            )
                          )}

                          {!isEditing && detectedUrl && <LinkPreviewCard url={detectedUrl} />}

                          {msg.voiceNote && (
                            <div className={msg.content ? 'mt-2.5' : ''}>
                              <VoiceNotePlayer voiceNote={msg.voiceNote} isYou={isYou} />
                            </div>
                          )}

                          {msg.attachment?.kind === 'image' && (
                            <button
                              type="button"
                              onClick={() =>
                                msg.attachment &&
                                setLightboxState({
                                  attachment: msg.attachment,
                                  authorName: author.name,
                                  timestamp: msg.timestamp,
                                })
                              }
                              className={`group/img block overflow-hidden rounded-xl border border-white/[0.1] bg-black/30 text-left transition hover:border-white/[0.24] ${
                                msg.content ? 'mt-2.5' : ''
                              }`}
                            >
                              {imageFailed ? (
                                <div className="flex h-40 w-64 flex-col items-center justify-center gap-2 text-zinc-500">
                                  <ImageIcon className="h-5 w-5" />
                                  <span className="max-w-[200px] truncate text-xs">
                                    {msg.attachment.name}
                                  </span>
                                </div>
                              ) : (
                                <img
                                  src={msg.attachment.url}
                                  alt={msg.attachment.name}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedImages((prev) => ({ ...prev, [msg.id]: true }))
                                  }
                                  className="max-h-[300px] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/img:scale-[1.03]"
                                />
                              )}
                            </button>
                          )}

                          {imageAttachments.length > 0 && (
                            <MultiImageGrid
                              images={imageAttachments}
                              failedMap={failedImages}
                              onImageError={(attachmentId) =>
                                setFailedImages((prev) => ({ ...prev, [attachmentId]: true }))
                              }
                              onOpenIndex={(index) =>
                                setLightboxState({
                                  attachment: imageAttachments[index],
                                  gallery: imageAttachments,
                                  initialIndex: index,
                                  authorName: author.name,
                                  timestamp: msg.timestamp,
                                })
                              }
                              hasTextAbove={Boolean(msg.content || msg.voiceNote)}
                            />
                          )}

                          {fileAttachments.map((fileAtt) => (
                            <a
                              key={fileAtt.id}
                              href={fileAtt.url}
                              download={fileAtt.name}
                              onClick={(e) => {
                                if (fileAtt.url === '#') e.preventDefault();
                              }}
                              className="mt-2 flex items-center gap-3 rounded-xl border border-white/[0.09] bg-black/30 px-3 py-2.5 transition-colors hover:border-white/[0.18]"
                            >
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-zinc-200">
                                <FileText className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-medium text-zinc-100">
                                  {fileAtt.name}
                                </span>
                                <span className="block font-mono text-[10.5px] tabular-nums text-zinc-500">
                                  {fileAtt.size}
                                </span>
                              </span>
                              <Download className="h-4 w-4 shrink-0 text-zinc-400" />
                            </a>
                          ))}

                          {msg.attachment?.kind === 'file' && (
                            <a
                              href={msg.attachment.url}
                              download={msg.attachment.name}
                              onClick={(e) => {
                                if (msg.attachment?.url === '#') e.preventDefault();
                              }}
                              className={`flex items-center gap-3 rounded-xl border border-white/[0.09] bg-black/30 px-3 py-2.5 transition-colors hover:border-white/[0.18] ${
                                msg.content ? 'mt-2.5' : ''
                              }`}
                            >
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-zinc-200">
                                <FileText className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-medium text-zinc-100">
                                  {msg.attachment.name}
                                </span>
                                <span className="block font-mono text-[10.5px] tabular-nums text-zinc-500">
                                  {msg.attachment.size}
                                </span>
                              </span>
                              <Download className="h-4 w-4 shrink-0 text-zinc-400" />
                            </a>
                          )}
                        </div>
                      )}

                      {msg.reactions.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1">
                          {msg.reactions.map((reaction) => {
                            const key = `${msg.id}-${reaction.emoji}`;
                            return (
                              <button
                                key={reaction.emoji}
                                type="button"
                                onClick={() => handleToggleReaction(msg.id, reaction.emoji)}
                                className={`inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11.5px] transition active:scale-[0.92] ${
                                  reaction.reactedByMe
                                    ? 'border-white/[0.24] bg-white/[0.12] text-white'
                                    : 'border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]'
                                } ${poppedKey === key ? 'mrdn-reaction-pop' : ''}`}
                              >
                                <span>{reaction.emoji}</span>
                                <span className="font-mono text-[10.5px] tabular-nums">
                                  {reaction.count}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {showReceiptStack && (
                        <div
                          aria-label="Read by"
                          className="mt-1.5 flex items-center gap-1 px-1"
                        >
                          <div className="flex -space-x-1.5">
                            {msg.readBy!.map((readerId) => {
                              const reader = membersById[readerId];
                              if (!reader) return null;
                              return (
                                <span
                                  key={readerId}
                                  title={`Read by ${reader.name}`}
                                  className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#050508] bg-gradient-to-br font-mono text-[8px] font-semibold ring-1 ring-white/[0.1] ${reader.accentClass}`}
                                >
                                  {reader.initials}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  </React.Fragment>
                );
              })
            )}
            <div ref={feedEndRef} />
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="relative z-10 mx-auto w-full max-w-[780px] shrink-0 px-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 sm:px-6 md:pb-5">
          {replyTo && (
            <div className="mrdn-preview-in mrdn-gpu mb-2 flex items-center justify-between gap-3 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3.5 py-2 backdrop-blur-md">
              <div className="min-w-0">
                <p className={`text-[11px] font-medium ${theme.textAccent}`}>
                  Replying to {replyTo.authorName}
                </p>
                <p className="truncate text-[12px] text-zinc-300">{replyTo.preview}</p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="Cancel reply"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.1] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {pendingAttachments.length > 0 && (
            <div className="mrdn-preview-in mrdn-gpu mb-2 flex flex-wrap items-center gap-2">
              {pendingAttachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2.5 rounded-2xl border border-white/[0.1] bg-[#0e0e15]/92 px-2.5 py-1.5 backdrop-blur-md"
                >
                  {att.kind === 'image' ? (
                    <img
                      src={att.url}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 shrink-0 rounded-lg border border-white/[0.12] object-cover"
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div className="max-w-[140px] min-w-0">
                    <p className="truncate text-[11.5px] font-medium text-zinc-100">
                      {att.name}
                    </p>
                    <p className="font-mono text-[9.5px] tabular-nums text-zinc-400">
                      {att.size}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Remove ${att.name}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.09] hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {isRecording ? (
            <div className="mrdn-preview-in flex h-[54px] items-center justify-between gap-3 rounded-2xl border border-red-400/35 bg-gradient-to-r from-red-500/[0.14] via-[#120e14]/94 to-[#0d0d13]/94 px-3 shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
              <div className="flex min-w-0 items-center gap-3">
                <span className="mrdn-live-dot h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                <RecordingDurationClock startedAtMs={recordingStartedAt} />
                <div className="flex h-5 items-center gap-[3px]">
                  {[0.1, 0.25, 0.05, 0.35, 0.15, 0.4, 0.08, 0.3, 0.2, 0.45, 0.12, 0.28].map((delay, i) => (
                    <span
                      key={i}
                      className="mrdn-rec-bar h-full w-[2.5px] rounded-full bg-red-300/80"
                      style={{ animationDelay: `${delay}s` }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsRecording(false)}
                  aria-label="Discard recording"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSendVoiceNote}
                  aria-label="Send voice note"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#050508] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200 active:scale-[0.92]"
                >
                  <ArrowUp className="h-4 w-4 stroke-[2.25]" />
                </button>
              </div>
            </div>
          ) : (
            <div
              className="mrdn-gpu relative flex items-center gap-1 overflow-visible rounded-2xl border border-white/[0.08] border-t-white/[0.14] bg-[#0b0b10]/85 px-1.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:border-white/[0.18] sm:gap-2 sm:px-3 sm:py-2"
            >
              {autocomplete && (
                <AutocompletePopover
                  trigger={autocomplete.trigger}
                  options={autocompleteOptions}
                  activeIndex={autocomplete.activeIndex}
                  onSelect={handleSelectAutocomplete}
                />
              )}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handlePickFile}
                className="hidden"
              />

              {/* Left side: only 2 controls (+ Quick Insert & Merishot) */}
              <div ref={insertMenuRef} className="relative flex shrink-0 items-center overflow-visible">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsInsertMenuOpen((prev) => !prev);
                    setComposerEmojiOpen(false);
                    setGameInviteMenuOpen(false);
                    setPollCreatorOpen(false);
                  }}
                  aria-label="Insert attachment, poll, or game"
                  aria-expanded={isInsertMenuOpen || gameInviteMenuOpen || pollCreatorOpen}
                  title="Insert"
                  className={`flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl transition-[transform,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 md:h-8.5 md:w-8.5 md:min-h-0 md:min-w-0 ${
                    isInsertMenuOpen || gameInviteMenuOpen || pollCreatorOpen
                      ? 'bg-white/[0.1] text-white'
                      : 'text-white/55 hover:bg-white/[0.07] hover:text-white/95'
                  }`}
                >
                  <Plus
                    className={`h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isInsertMenuOpen || gameInviteMenuOpen || pollCreatorOpen
                        ? 'rotate-45'
                        : 'rotate-0'
                    }`}
                  />
                </button>

                {isInsertMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Quick insert"
                    onClick={(e) => e.stopPropagation()}
                    className="mrdn-preview-in mrdn-gpu absolute bottom-full left-0 z-50 mb-3 w-52 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-white/[0.1] border-t-white/[0.14] bg-[#0b0b10]/95 p-1.5 shadow-[0_20px_54px_rgba(0,0,0,0.88)] backdrop-blur-xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsInsertMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium tracking-tight text-white/85 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/70">
                        <Paperclip className="h-3.5 w-3.5" />
                      </span>
                      <span>Attach file</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsInsertMenuOpen(false);
                        setPollCreatorOpen(true);
                        setGameInviteMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium tracking-tight text-white/85 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/70">
                        <BarChart2 className="h-3.5 w-3.5" />
                      </span>
                      <span>Create poll</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsInsertMenuOpen(false);
                        handleOpenGame();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium tracking-tight text-white/85 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/70">
                        <Gamepad2 className="h-3.5 w-3.5" />
                      </span>
                      <span>Arcade games</span>
                    </button>
                  </div>
                )}

                {gameInviteMenuOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mrdn-preview-in mrdn-gpu absolute bottom-full left-0 z-50 mb-3 w-56 max-w-[calc(100vw-24px)] rounded-2xl border border-white/[0.1] border-t-white/[0.14] bg-[#0b0b10]/95 p-1.5 shadow-[0_20px_54px_rgba(0,0,0,0.88)] backdrop-blur-xl"
                  >
                    <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                      Invite to play
                    </p>
                    {(['tictactoe', 'memory'] as GameId[]).map((gameId) => (
                      <button
                        key={gameId}
                        type="button"
                        onClick={() => handleDropGameInvite(gameId)}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium text-white/90 transition-colors hover:bg-white/[0.08]"
                      >
                        <span>{GAME_META[gameId].name}</span>
                        <span className="font-mono text-[10px] text-white/45">Invite</span>
                      </button>
                    ))}
                  </div>
                )}

                {pollCreatorOpen && (
                  <PollCreatorPopover
                    onCreatePoll={handleCreatePoll}
                    onClose={() => setPollCreatorOpen(false)}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  closeTransientPopovers();
                  setMerishotComposerOpen(true);
                }}
                aria-label="Send Merishot"
                title="Send Merishot"
                className="flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-[#22d3ee]/90 transition-[transform,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-cyan-500/12 hover:text-[#22d3ee] active:scale-95 md:h-8.5 md:w-8.5 md:min-h-0 md:min-w-0"
              >
                <Aperture className="h-4 w-4" />
              </button>

              {/* Center: Spacious Message Input */}
              <textarea
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(e) =>
                  handleDraftChange(e.target.value, e.target.selectionStart ?? e.target.value.length)
                }
                onKeyDown={(e) => {
                  if (autocomplete && autocompleteOptions.length > 0) {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setAutocomplete((prev) =>
                        prev
                          ? { ...prev, activeIndex: (prev.activeIndex + 1) % autocompleteOptions.length }
                          : prev
                      );
                      return;
                    }
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setAutocomplete((prev) =>
                        prev
                          ? {
                              ...prev,
                              activeIndex:
                                (prev.activeIndex - 1 + autocompleteOptions.length) %
                                autocompleteOptions.length,
                            }
                          : prev
                      );
                      return;
                    }
                    if (e.key === 'Enter' || e.key === 'Tab') {
                      e.preventDefault();
                      const chosen =
                        autocompleteOptions[autocomplete.activeIndex] ?? autocompleteOptions[0];
                      if (chosen) handleSelectAutocomplete(chosen);
                      return;
                    }
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      setAutocomplete(null);
                      return;
                    }
                  }
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={`Message ${activeTitle}...`}
                className={`meridian-scroll max-h-[148px] min-w-0 flex-1 resize-none bg-transparent px-1 py-1.5 text-base leading-snug tracking-tight text-white/95 antialiased outline-none placeholder:text-white/35 placeholder:text-ellipsis md:text-[14px] ${
                  !draft ? 'overflow-hidden whitespace-nowrap' : ''
                }`}
              />

              {/* Right side: only 2 items (Smile + Smart Mic â†” Send Morph) */}
              <div className="relative flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setComposerEmojiOpen((prev) => !prev);
                    setIsInsertMenuOpen(false);
                    setGameInviteMenuOpen(false);
                    setPollCreatorOpen(false);
                  }}
                  aria-label="Insert emoji"
                  title="Emoji"
                  className={`flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl transition-colors duration-150 md:h-8.5 md:w-8.5 md:min-h-0 md:min-w-0 ${
                    composerEmojiOpen
                      ? 'bg-white/[0.1] text-white'
                      : 'text-white/50 hover:bg-white/[0.06] hover:text-white/90'
                  }`}
                >
                  <Smile className="h-4 w-4" />
                </button>
                {composerEmojiOpen && (
                  <EmojiPickerPopover
                    align="right"
                    onSelect={(emoji) => {
                      setDraft((prev) => `${prev}${emoji}`);
                      textareaRef.current?.focus();
                    }}
                  />
                )}
              </div>

              <div className="relative h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 md:h-8.5 md:w-8.5 md:min-h-0 md:min-w-0">
                <button
                  type="button"
                  onClick={handleStartRecording}
                  tabIndex={canSend ? -1 : 0}
                  aria-label="Record voice note"
                  aria-hidden={canSend}
                  title="Voice note"
                  className={`mrdn-gpu absolute inset-0 flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-white/65 transition-[transform,opacity,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.1] hover:text-white active:scale-95 md:h-8.5 md:w-8.5 ${
                    canSend
                      ? 'pointer-events-none scale-90 opacity-0'
                      : 'pointer-events-auto scale-100 opacity-100'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleSendMessage}
                  tabIndex={canSend ? 0 : -1}
                  aria-label="Send message"
                  aria-hidden={!canSend}
                  title="Send message"
                  className={`mrdn-gpu absolute inset-0 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-[transform,opacity,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200 active:scale-[0.93] md:h-8.5 md:w-8.5 ${
                    canSend
                      ? 'pointer-events-auto scale-100 opacity-100'
                      : 'pointer-events-none scale-90 opacity-0'
                  }`}
                >
                  <ArrowUp className="h-4 w-4 stroke-[2.25]" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Single Right Panel Instance */}
      {rightPanel !== 'none' && (
        <>
          <div
            aria-hidden="true"
            onClick={() => {
              setRightPanel('none');
              if (navMode === 'games') setNavMode('rooms');
            }}
            className="mrdn-backdrop-in fixed inset-0 z-30 bg-black/62 backdrop-blur-sm xl:hidden"
          />
          <div
            className={`fixed inset-0 z-40 w-full max-w-none sm:inset-y-3 sm:left-auto sm:right-3 sm:w-[360px] xl:static xl:inset-auto xl:z-auto xl:h-full xl:max-w-none xl:shrink-0 ${
              rightPanel === 'arcade' ? 'xl:w-[372px]' : 'xl:w-[300px]'
            }`}
          >
            {rightPanel === 'arcade' ? (
              <GamesArcade
                activeGame={activeGame}
                onSelectGame={setActiveGame}
                onClose={() => {
                  setRightPanel('none');
                  if (navMode === 'games') setNavMode('rooms');
                }}
                onShareResult={handleShareGameResult}
                roomName={activeTitle}
              />
            ) : (
              <RoomDrawer
                title={activeTitle}
                isRoom={isRoomView}
                isMuted={Boolean(activeRoom?.muted ?? activeDm?.muted)}
                isBlocked={activeDmMember ? Boolean(blockedMemberIds[activeDmMember.id]) : false}
                activeMember={activeDmMember}
                members={activeMembers}
                mutualRooms={
                  activeDmMember
                    ? rooms.filter((r) => r.memberIds.includes(activeDmMember.id))
                    : []
                }
                messages={conversationMessages}
                activeTab={drawerTab}
                onSelectTab={setDrawerTab}
                onClose={() => setRightPanel('none')}
                onStartCall={handleStartCall}
                onToggleMute={handleToggleMuteActive}
                onCopyInvite={() => handleCopyInviteLink()}
                onSelectRoom={handleSelectRoom}
                onLeaveRoom={handleLeaveActiveRoom}
                onClearChat={handleClearActiveChat}
                onToggleBlockUser={handleToggleBlockActiveDm}
                onTogglePin={handleTogglePin}
                onJumpToMessage={handleJumpToMessage}
                onOpenLightbox={(attachment, authorName, timestamp) =>
                  setLightboxState({ attachment, authorName, timestamp })
                }
                listeningTrackTitle={activeListeningTitle}
                listeningMemberIds={LISTEN_TOGETHER_MEMBER_IDS}
              />
            )}
          </div>
        </>
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="mrdn-toast-in mrdn-gpu pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/[0.14] bg-[#101018]/95 px-4 py-2 text-xs font-medium text-white shadow-[0_16px_40px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      {/* Overlays & Modals */}
      {queueModalOpen && (
        <ListenQueueModal
          queue={queue}
          currentTrackId={currentTrack?.id ?? ''}
          isPlaying={listenPlaying}
          onSelectTrack={(id) => {
            setCurrentTrackId(id);
            setListenPlaying(true);
          }}
          onTogglePlay={() => setListenPlaying((prev) => !prev)}
          onSkip={handleSkipTrack}
          onAddTrack={handleAddTrack}
          onClose={() => setQueueModalOpen(false)}
        />
      )}

      {watchOpen && (
        <WatchTogetherOverlay
          roomName={activeTitle}
          initialUrl={watchUrl}
          members={activeMembers}
          recentMessages={conversationMessages}
          onQuickSend={appendTextMessage}
          onClose={() => setWatchOpen(false)}
        />
      )}

      {createRoomOpen && (
        <CreateRoomModal onClose={() => setCreateRoomOpen(false)} onCreate={handleCreateRoom} />
      )}

      {settingsOpen && (
        <SettingsModal
          profile={profile}
          preferences={preferences}
          themeMode={themeMode}
          onLiveThemeChange={(mode) => onChangeTheme?.(mode)}
          onLiveAccentChange={setLiveAccent}
          onLiveStatusChange={(status) => setProfile((prev) => ({ ...prev, status }))}
          onSave={(nextProfile, nextPrefs, nextTheme) => {
            setProfile(nextProfile);
            setPreferences(nextPrefs);
            setLiveAccent(nextPrefs.accentTheme);
            onChangeTheme?.(nextTheme);
            showToast('Saved');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {quickSwitcherOpen && (
        <QuickSwitcherModal
          items={[
            ...rooms.map((room): QuickJumpItem => ({
              id: `room:${room.id}`,
              group: 'Rooms',
              label: room.name,
              subtitle: `${room.memberIds.length} members`,
            })),
            ...dms.map((dm): QuickJumpItem => {
              const member = membersById[dm.memberId];
              return {
                id: `dm:${dm.id}`,
                group: 'Direct Messages',
                label: member?.name ?? 'User',
                subtitle: getPresenceMeta(member?.status ?? 'offline').label,
              };
            }),
            {
              id: 'game:tictactoe',
              group: 'Arcade',
              label: 'Tic-Tac-Toe',
              subtitle: 'Arcade',
            },
            {
              id: 'game:memory',
              group: 'Arcade',
              label: 'Memory Match',
              subtitle: 'Arcade',
            },
            {
              id: 'action:settings',
              group: 'Actions',
              label: 'Account Settings',
              subtitle: 'Profile & theme',
            },
          ]}
          onSelect={(item) => {
            if (item.id.startsWith('room:')) {
              handleSelectRoom(item.id.slice(5));
            } else if (item.id.startsWith('dm:')) {
              handleSelectDm(item.id.slice(3));
            } else if (item.id === 'game:tictactoe') {
              handleOpenGame('tictactoe');
            } else if (item.id === 'game:memory') {
              handleOpenGame('memory');
            } else if (item.id === 'action:settings') {
              setSettingsOpen(true);
            }
          }}
          onClose={() => setQuickSwitcherOpen(false)}
        />
      )}

      {lightboxState && (
        <ImageLightbox
          attachment={lightboxState.attachment}
          gallery={lightboxState.gallery}
          initialIndex={lightboxState.initialIndex}
          authorName={lightboxState.authorName}
          timestamp={lightboxState.timestamp}
          onClose={() => setLightboxState(null)}
        />
      )}

      {activeCall && !activeCall.isMinimized && (
        <LiveCallOverlay
          roomName={activeCall.roomName}
          mode={activeCall.mode}
          members={activeMembers}
          startedAtMs={activeCall.startedAtMs}
          isMuted={activeCall.isMuted}
          onToggleMute={() =>
            setActiveCall((prev) => (prev ? { ...prev, isMuted: !prev.isMuted } : prev))
          }
          onMinimize={() =>
            setActiveCall((prev) => (prev ? { ...prev, isMinimized: true } : prev))
          }
          onLeave={() => setActiveCall(null)}
        />
      )}

      {/* Meriarc Viewer & Creator Modals */}
      {activeMeriarcId && (() => {
        const entry = meriarcs.find((a) => a.id === activeMeriarcId);
        const author = entry ? membersById[entry.memberId] : null;
        if (!entry || !author) return null;
        return (
          <MeriarcViewerModal
            entry={entry}
            author={author}
            isOwn={entry.memberId === currentUser.id}
            onDeleteSlide={(entryId, slideId) => {
              setMeriarcs((prev) =>
                prev
                  .map((arc) =>
                    arc.id === entryId
                      ? { ...arc, slides: arc.slides.filter((s) => s.id !== slideId) }
                      : arc
                  )
                  .filter((arc) => arc.slides.length > 0)
              );
              showToast('Slide deleted');
            }}
            onReactSlide={(entryId, slideId) => {
              setMeriarcs((prev) =>
                prev.map((arc) =>
                  arc.id === entryId
                    ? {
                        ...arc,
                        slides: arc.slides.map((s) =>
                          s.id === slideId
                            ? { ...s, reactionCount: (s.reactionCount ?? 0) + 1 }
                            : s
                        ),
                      }
                    : arc
                )
              );
            }}
            onReply={handleReplyToMeriarc}
            onClose={() => setActiveMeriarcId(null)}
          />
        );
      })()}

      {createMeriarcOpen && (
        <LiveCameraModal
          mode="meriarc"
          onConfirm={(result: LiveCameraResult) => {
            // TODO: upload result.file to Supabase Storage bucket 'meridian-media' + 24h expires_at
            handlePublishMeriarc({
              imageUrl: result.mediaType === 'image' ? result.dataUrl : undefined,
              videoUrl: result.mediaType === 'video' ? result.dataUrl : undefined,
              mediaType: result.mediaType,
              filter: result.filter,
              file: result.file,
              blob: result.blob,
              gradientClass: MERIARC_GRADIENTS[0],
              caption: result.caption || 'Shared a new Meriarc.',
              captionStyle: 'sans',
              audience: 'all',
            });
            setCreateMeriarcOpen(false);
          }}
          onClose={() => setCreateMeriarcOpen(false)}
        />
      )}

      {/* Merishot Capture & Viewer Modals */}
      {merishotComposerOpen && (
        <MerishotComposerModal
          roomName={activeTitle}
          onSend={handleSendMerishot}
          onClose={() => setMerishotComposerOpen(false)}
        />
      )}

      {activeMerishotMsgId && (() => {
        const msg = messages.find((m) => m.id === activeMerishotMsgId);
        if (!msg?.merishot) return null;
        return (
          <MerishotViewerModal
            merishot={msg.merishot}
            authorName={membersById[msg.authorId]?.name ?? 'User'}
            onClose={() => setActiveMerishotMsgId(null)}
          />
        );
      })()}
    </div>
  );
}
