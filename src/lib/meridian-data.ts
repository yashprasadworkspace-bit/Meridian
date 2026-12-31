/**
 * Meridian Workspace Types & Empty Initial Data
 *
 * // TODO: wire Supabase Realtime / Broadcast / Storage / LiveKit:
 * - Auth: `supabase.auth.getSession()` / `supabase.auth.onAuthStateChange(...)`
 * - Presence: `supabase.channel('presence').track({ user_id, status })`
 * - Realtime messages & polls: `supabase.channel('conv:' + id).on('postgres_changes', ...)`
 * - Broadcast sync (Watch Together / Listen Together): `supabase.channel('media:' + id).send(...)`
 * - Storage: `supabase.storage.from('attachments').upload(...)`
 * - LiveKit: `fetch('/api/livekit/token?room=' + encodeURIComponent(id))`
 * // TODO: wire Supabase Storage + 24h expiry timestamp for Meriarc & Merishot
 */

export type CallMode = 'voice' | 'video';

export type NavMode = 'rooms' | 'dms' | 'games';

export type DrawerTab = 'media' | 'files' | 'links' | 'voice' | 'pinned' | 'search';

export type PresenceStatus = 'online' | 'idle' | 'dnd' | 'invisible' | 'offline';

export type GameId = 'tictactoe' | 'memory';

export type AccentTheme = 'indigo' | 'cyan' | 'emerald' | 'violet' | 'silver';

export type MessageDensity = 'spatial' | 'compact';
export type GlassBlur = 'crisp' | 'frosted' | 'solid';
export type FontSizeScale = 'small' | 'default' | 'large';

export interface UserProfileState {
  displayName: string;
  handle: string;
  bio: string;
  customStatus: string;
  avatarUrl: string | null;
  ringId: string;
  status: Exclude<PresenceStatus, 'offline'>;
}

export interface WorkspacePreferences {
  accentTheme: AccentTheme;
  showOrbs: boolean;
  density: MessageDensity;
  glassBlur: GlassBlur;
  fontSize: FontSizeScale;
  showReadReceipts: boolean;
  showTypingIndicator: boolean;
  desktopNotifications: boolean;
  soundEnabled: boolean;
  micDevice: string;
  speakerDevice: string;
  cameraDevice: string;
  noiseSuppression: boolean;
  reducedMotion: boolean;
}

export const AVATAR_RING_PRESETS = [
  { id: 'indigo', label: 'Indigo', ringClass: 'from-indigo-400 via-[#6366f1] to-cyan-400' },
  { id: 'cyan', label: 'Cyan', ringClass: 'from-cyan-300 via-[#22d3ee] to-sky-500' },
  { id: 'emerald', label: 'Emerald', ringClass: 'from-emerald-300 via-[#10b981] to-teal-400' },
  { id: 'violet', label: 'Violet', ringClass: 'from-violet-300 via-[#a78bfa] to-fuchsia-400' },
  { id: 'silver', label: 'Silver', ringClass: 'from-white via-zinc-300 to-zinc-500' },
];

export const DEFAULT_PROFILE: UserProfileState = {
  displayName: '',
  handle: '',
  bio: '',
  customStatus: '',
  avatarUrl: null,
  ringId: 'indigo',
  status: 'invisible',
};

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  accentTheme: 'indigo',
  showOrbs: true,
  density: 'spatial',
  glassBlur: 'frosted',
  fontSize: 'default',
  showReadReceipts: true,
  showTypingIndicator: true,
  desktopNotifications: true,
  soundEnabled: true,
  micDevice: 'Default Microphone',
  speakerDevice: 'Default Speakers',
  cameraDevice: 'Integrated HD Camera',
  noiseSuppression: true,
  reducedMotion: false,
};

export const ACCENT_THEMES: Record<
  AccentTheme,
  {
    label: string;
    swatch: string;
    orbTop: string;
    orbBottom: string;
    ownBubble: string;
    activeRim: string;
    activePill: string;
    readCheck: string;
    pollBar: string;
    focusBorder: string;
    textAccent: string;
  }
> = {
  indigo: {
    label: 'Indigo',
    swatch: 'bg-[#6366f1]',
    orbTop: 'bg-[#6366f1]/[0.09]',
    orbBottom: 'bg-[#06b6d4]/[0.05]',
    ownBubble: 'border-white/[0.11] border-t-white/[0.16] bg-[#6366f1]/[0.14] text-white/95',
    activeRim: 'bg-[#6366f1]',
    activePill: 'border-white/[0.08] border-t-white/[0.14] bg-white/[0.06]',
    readCheck: 'text-indigo-400',
    pollBar: 'from-[#6366f1]/45 to-[#6366f1]/25',
    focusBorder: 'focus-within:border-white/[0.18]',
    textAccent: 'text-indigo-300',
  },
  cyan: {
    label: 'Cyan',
    swatch: 'bg-[#22d3ee]',
    orbTop: 'bg-[#06b6d4]/[0.09]',
    orbBottom: 'bg-[#3b82f6]/[0.05]',
    ownBubble: 'border-white/[0.11] border-t-white/[0.16] bg-[#06b6d4]/[0.13] text-white/95',
    activeRim: 'bg-[#22d3ee]',
    activePill: 'border-white/[0.08] border-t-white/[0.14] bg-white/[0.06]',
    readCheck: 'text-cyan-400',
    pollBar: 'from-[#06b6d4]/45 to-[#06b6d4]/25',
    focusBorder: 'focus-within:border-white/[0.18]',
    textAccent: 'text-cyan-300',
  },
  emerald: {
    label: 'Emerald',
    swatch: 'bg-[#10b981]',
    orbTop: 'bg-[#10b981]/[0.08]',
    orbBottom: 'bg-[#06b6d4]/[0.04]',
    ownBubble: 'border-white/[0.11] border-t-white/[0.16] bg-[#10b981]/[0.13] text-white/95',
    activeRim: 'bg-[#10b981]',
    activePill: 'border-white/[0.08] border-t-white/[0.14] bg-white/[0.06]',
    readCheck: 'text-emerald-400',
    pollBar: 'from-[#10b981]/45 to-[#10b981]/25',
    focusBorder: 'focus-within:border-white/[0.18]',
    textAccent: 'text-emerald-300',
  },
  violet: {
    label: 'Violet',
    swatch: 'bg-[#a78bfa]',
    orbTop: 'bg-[#7c3aed]/[0.09]',
    orbBottom: 'bg-[#6366f1]/[0.05]',
    ownBubble: 'border-white/[0.11] border-t-white/[0.16] bg-[#8b5cf6]/[0.14] text-white/95',
    activeRim: 'bg-[#a78bfa]',
    activePill: 'border-white/[0.08] border-t-white/[0.14] bg-white/[0.06]',
    readCheck: 'text-violet-300',
    pollBar: 'from-[#8b5cf6]/45 to-[#8b5cf6]/25',
    focusBorder: 'focus-within:border-white/[0.18]',
    textAccent: 'text-violet-300',
  },
  silver: {
    label: 'Silver',
    swatch: 'bg-zinc-200',
    orbTop: 'bg-zinc-200/[0.06]',
    orbBottom: 'bg-zinc-400/[0.04]',
    ownBubble: 'border-white/[0.14] border-t-white/[0.2] bg-white/[0.09] text-white/95',
    activeRim: 'bg-white/80',
    activePill: 'border-white/[0.09] border-t-white/[0.15] bg-white/[0.07]',
    readCheck: 'text-white/75',
    pollBar: 'from-white/35 to-white/15',
    focusBorder: 'focus-within:border-white/[0.2]',
    textAccent: 'text-white/85',
  },
};

export interface Member {
  id: string;
  name: string;
  initials: string;
  accentClass: string;
  status: PresenceStatus;
  isCurrentUser?: boolean;
}

export interface Room {
  id: string;
  name: string;
  unread: number;
  muted?: boolean;
  memberIds: string[];
  inviteCode: string;
}

export interface DirectMessageThread {
  id: string;
  memberId: string;
  unread: number;
  muted?: boolean;
}

export interface MessageAttachment {
  id: string;
  kind: 'image' | 'file';
  name: string;
  size: string;
  url: string;
  mimeType?: string;
}

export interface VoiceNotePayload {
  durationSec: number;
  bars: number[];
  /** Optional voice-to-text transcript (TODO: wire Whisper / Deepgram transcription). */
  transcript?: string;
}

export type NotificationLevel = 'all' | 'mentions' | 'muted';
export type MutePreset = '1h' | '8h' | 'always';

export interface ConversationNotificationSetting {
  level: NotificationLevel;
  mutedUntil?: number | null;
  presetLabel?: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
  votedByMe: boolean;
}

export interface PollPayload {
  question: string;
  options: PollOption[];
}

export interface WatchInvitePayload {
  title: string;
  hostName: string;
  sourceLabel: string;
  url?: string;
}

export interface ListenTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  timestamp: string;
}

export interface Reaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ReplyRef {
  id: string;
  authorName: string;
  preview: string;
}

export interface GameInvitePayload {
  gameId: GameId;
  hostName: string;
  label: string;
}

export interface GameResultPayload {
  gameId: GameId;
  title: string;
  summary: string;
  metric: string;
}

export type UserActivity = 'viewing-meriarc' | 'sending-merishot' | null;

export type MeriarcCaptionStyle = 'sans' | 'mono' | 'editorial';
export type MeriarcAudience = 'all' | 'close';
export type MeriarcPostStatus = 'uploading' | 'live' | 'failed';

export interface MeriarcSlide {
  id: string;
  imageUrl?: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  filter?: string;
  gradientClass: string;
  caption: string;
  captionStyle?: MeriarcCaptionStyle;
  audience?: MeriarcAudience;
  timestamp: string;
  status?: MeriarcPostStatus;
  viewerCount?: number;
  reactionCount?: number;
}

export interface MeriarcEntry {
  id: string;
  memberId: string;
  viewed: boolean;
  expiresInLabel: string;
  slides: MeriarcSlide[];
}

export interface MerishotPayload {
  id: string;
  imageUrl?: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  filter?: string;
  gradientClass: string;
  caption: string;
  viewed: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  authorId: string;
  content: string;
  timestamp: string;
  dateLabel?: string;
  edited?: boolean;
  deleted?: boolean;
  pinned?: boolean;
  read?: boolean;
  /** Member IDs who have read this outgoing message (TODO: wire Supabase read_receipts). */
  readBy?: string[];
  unreadStart?: boolean;
  replyTo?: ReplyRef;
  attachment?: MessageAttachment;
  attachments?: MessageAttachment[];
  voiceNote?: VoiceNotePayload;
  poll?: PollPayload;
  watchInvite?: WatchInvitePayload;
  merishot?: MerishotPayload;
  gameInvite?: GameInvitePayload;
  gameResult?: GameResultPayload;
  reactions: Reaction[];
  isFresh?: boolean;
}

export const MERIARC_GRADIENTS = [
  'from-indigo-600/60 via-[#0d0f24] to-cyan-500/45',
  'from-violet-600/60 via-[#120b20] to-indigo-500/45',
  'from-cyan-600/55 via-[#07151e] to-emerald-500/40',
  'from-zinc-700/55 via-[#0b0b12] to-indigo-500/40',
];

// TODO: wire Supabase Storage + 24h expiry timestamp
export const INITIAL_MERIARCS: MeriarcEntry[] = [];

export const QUICK_EMOJIS = ['✨', '👍', '🔥', '❤️', '🙌', '🎮'];

export const EMOJI_PICKER_GROUPS = [
  {
    label: 'Recent',
    emojis: ['✨', '👍', '🔥', '❤️', '🙌', '🎮', '😂', '👀'],
  },
  {
    label: 'Reactions',
    emojis: ['🎯', '🚀', '💯', '👏', '🤝', '😮', '🤔', '🥳'],
  },
  {
    label: 'Symbols',
    emojis: ['🎧', '📎', '📌', '⚡', '🌙', '☕', '🏆', '💬'],
  },
];

export const INITIAL_QUEUE: ListenTrack[] = [];

/** Members currently synced into the shared Listen Together session. */
export const LISTEN_TOGETHER_MEMBER_IDS: ReadonlySet<string> = new Set();

export const INITIAL_MEMBERS: Member[] = [];

export const INITIAL_ROOMS: Room[] = [];

export const INITIAL_DMS: DirectMessageThread[] = [];

export const GAME_META: Record<
  GameId,
  { name: string; subtitle: string; badge: string }
> = {
  tictactoe: {
    name: 'Tic-Tac-Toe',
    subtitle: 'Quick 3×3 Neon Obsidian match',
    badge: '2P / Bot',
  },
  memory: {
    name: 'Memory Match',
    subtitle: 'Flip & match dark-glass pairs',
    badge: 'Solo / Race',
  },
};

export const INITIAL_MESSAGES: ChatMessage[] = [];