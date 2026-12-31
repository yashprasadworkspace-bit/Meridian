import type { MonogramTone } from '@/src/components/MonogramBadge';
import type { SpotifyTrack } from '@/src/lib/spotify';

export type ChatFilter = 'all' | 'favorites' | 'dms' | 'rooms' | 'groups' | 'communities';
export type DockTab = 'chats' | 'call' | 'updates' | 'profile';
export type CallKind = 'voice' | 'video';
export type NotificationPref = 'all' | 'mentions' | 'muted';
export type PresenceActivityType = 'listening' | 'watching' | 'playing' | 'voice' | 'custom';

export interface PresenceActivity {
  type: PresenceActivityType;
  label: string;
  detail?: string;
  elapsed?: string;
  roomId?: string;
}

export interface StorySlide {
  id: string;
  mediaType: 'image' | 'video' | 'card';
  /** Populated ONLY when the user captures live camera media or uploads a file. */
  mediaUrl?: string;
  gradient: string;
  accentGlow?: string;
  initials: string;
  caption: string;
  filter?: string;
  timestamp: string;
}

export interface StoryUser {
  id: string;
  name: string;
  initials: string;
  tone: MonogramTone;
  cardGradient: string;
  isMe?: boolean;
  isLive?: boolean;
  viewed: boolean;
  streakDays?: number;
  slides: StorySlide[];
}

export interface WatchQueueItem {
  id: string;
  title: string;
  url: string;
  addedBy: string;
  timestamp: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  addedBy: string;
}

export interface ScoreboardEntry {
  id: string;
  name: string;
  initials: string;
  wins: number;
  losses: number;
}

export interface ReactionPill {
  emoji: string;
  count: number;
  reacted: boolean;
}

export interface MediaStackItem {
  id: string;
  label: string;
  subtitle?: string;
  gradient: string;
  accentGlow?: string;
  initials: string;
  /** Populated ONLY when previewing real user-captured/uploaded media. */
  url?: string;
  mediaType?: 'image' | 'video';
  filter?: string;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderInitials?: string;
  senderTone?: MonogramTone;
  isOutgoing: boolean;
  text?: string;
  timestamp: string;
  timestampGroup?: string;
  edited?: boolean;
  read?: boolean;
  mediaStack?: MediaStackItem[];
  extraMediaCount?: number;
  richCards?: {
    id: string;
    kind: 'watch' | 'audio' | 'game';
    title: string;
    meta: string;
    ctaLabel?: string;
    isLive?: boolean;
  }[];
  replyTo?: {
    senderName: string;
    text: string;
  };
  reactions?: ReactionPill[];
  media?: {
    url: string;
    mediaType: 'image' | 'video';
    filter?: string;
    caption?: string;
    saveToHighlights?: boolean;
  };
  voiceDuration?: string;
  gameInvite?: {
    gameId: 'ttt' | 'rps';
    gameName: 'Tic-Tac-Toe' | 'Rock-Paper-Scissors';
    scoreLabel: string;
    accepted?: boolean;
  };
  isAiCoHost?: boolean;
  aiPrompt?: string;
  /** Optimistic delivery tracking for instant messaging feedback. */
  deliveryState?: 'sending' | 'sent' | 'seen' | 'failed';
  /** Client-generated key used to reconcile optimistic messages with Firestore snapshots. */
  clientTempId?: string;
  /** Real-time synced poll votes: userId -> optionIndex. */
  pollVotes?: Record<string, number>;
  /** Real-time synced Split Bill paid slot indices. */
  splitPaid?: number[];
  /** Real-time synced Event Countdown RSVP user IDs. */
  rsvps?: string[];
}

export interface ConversationItem {
  id: string;
  name: string;
  initials: string;
  tone: MonogramTone;
  memberListSubtitle?: string;
  isOnline: boolean;
  isRoom: boolean;
  isGroup: boolean;
  isCommunity?: boolean;
  isPinned?: boolean;
  memberCount?: number;
  category: Exclude<ChatFilter, 'all'>[];
  isFavorite: boolean;
  isMuted: boolean;
  lastMessageSender?: string;
  lastMessage: string;
  lastMessageOutgoing: boolean;
  lastMessageRead: boolean;
  timeLabel: string;
  unreadCount: number;
  streakDays?: number;
  connectedLabel?: string;
  sharedMediaCount?: number;
  /** Ready to wire to real-time Supabase presence. */
  activity?: PresenceActivity;
  /** Real authenticated Spotify playback state; never populated with mock tracks. */
  spotifyAuthenticated?: boolean;
  spotifyTrack?: SpotifyTrack | null;
}

export interface CallHistoryEntry {
  id: string;
  conversationId: string;
  name: string;
  initials: string;
  tone: MonogramTone;
  kind: CallKind;
  direction: 'incoming' | 'outgoing' | 'missed';
  timeLabel: string;
  duration: string;
}

export interface DiscoverRoomItem {
  id: string;
  name: string;
  initials: string;
  tone: MonogramTone;
  description: string;
  memberCount: number;
  isLive?: boolean;
  joined: boolean;
}

export interface MonogramChoice {
  id: MonogramTone;
  label: string;
}

export const MONOGRAM_TONE_CHOICES: MonogramChoice[] = [
  { id: 'slate', label: 'Slate' },
  { id: 'graphite', label: 'Graphite' },
  { id: 'iron', label: 'Obsidian' },
  { id: 'sand', label: 'Titanium' },
  { id: 'amber', label: 'Amber' },
];

export const MERIDIAN_INVITE_CODE = 'MERIDIAN-2026';

export const SHARED_MEDIA_GALLERY: MediaStackItem[] = [];

export const ACTIVITY_STATUS_PRESETS: {
  id: string;
  label: string;
  activity: PresenceActivity;
}[] = [
  {
    id: 'watching',
    label: 'Watching',
    activity: {
      type: 'watching',
      label: 'Watch-Together',
    },
  },
  {
    id: 'playing',
    label: 'Playing',
    activity: {
      type: 'playing',
      label: 'Tic-Tac-Toe',
    },
  },
  {
    id: 'chess',
    label: 'Playing Chess',
    activity: {
      type: 'playing',
      label: 'Chess',
    },
  },
  {
    id: 'studying',
    label: 'Studying',
    activity: {
      type: 'custom',
      label: 'Studying',
    },
  },
  {
    id: 'chilling',
    label: 'Chilling',
    activity: {
      type: 'custom',
      label: 'Chilling',
    },
  },
];

export const CURRENT_USER_PROFILE: {
  id: string;
  name: string;
  displayName: string;
  initials: string;
  tone: MonogramTone;
  handle: string;
  bio: string;
  notificationPref: NotificationPref;
  activity?: PresenceActivity;
  stats: {
    messages: number;
    groups: number;
    spaces: number;
  };
} = {
  id: 'me',
  name: '',
  displayName: '',
  initials: '',
  tone: 'amber',
  handle: '',
  bio: '',
  notificationPref: 'all',
  stats: {
    messages: 0,
    groups: 0,
    spaces: 0,
  },
};

export const INITIAL_STORIES: StoryUser[] = [];

export const INITIAL_CONVERSATIONS: ConversationItem[] = [];

export const INITIAL_MESSAGES_BY_CONVERSATION: Record<string, DirectMessage[]> = {};

export const INITIAL_CALL_HISTORY: CallHistoryEntry[] = [];

export const INITIAL_DISCOVER_ROOMS: DiscoverRoomItem[] = [];

export const CALL_PEERS: { id: string; name: string; initials: string; tone: MonogramTone }[] = [];

export const INITIAL_WATCH_QUEUE_BY_ROOM: Record<string, WatchQueueItem[]> = {};

export const INITIAL_CHECKLIST_BY_ROOM: Record<string, ChecklistItem[]> = {};

export const INITIAL_SCOREBOARD_BY_ROOM: Record<string, ScoreboardEntry[]> = {};

export const MERIDIAN_COHOST_PROMPTS = [
  { id: 'sum', label: 'Summarize missed', prompt: '@meridian summarize missed messages' },
  { id: 'movie', label: 'Pick a movie', prompt: '@meridian pick a movie for tonight' },
  { id: 'trivia', label: 'Start trivia', prompt: '@meridian start a quick trivia round' },
];

export function triggerHaptic(durationMs = 10): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore vibration errors in restricted browsers
  }
}

export function buildMeridianCoHostReply(
  prompt: string,
  roomName: string,
  recentMessages: DirectMessage[]
): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('summarize')) {
    const snippets = recentMessages
      .filter((m) => !m.isAiCoHost && m.text)
      .slice(-3)
      .map((m) => `${m.senderName}: "${m.text}"`);
    return snippets.length > 0
      ? `Catch-up for ${roomName} — ${snippets.join(' · ')}`
      : `${roomName} is quiet so far. Drop a video or game invite to kick things off.`;
  }
  if (lower.includes('movie') || lower.includes('watch')) {
    return `Queue pick for ${roomName}: try "Interstellar", "Blade Runner 2049", or "Spider-Verse" — tap Watch-Together to sync up.`;
  }
  if (lower.includes('trivia')) {
    return `Quick trivia: Which planet has the shortest day in our solar system? Reply in chat — first answer wins the point!`;
  }
  return `Noted for ${roomName}. Try asking me to summarize missed messages, pick a movie, or start trivia.`;
}

export function formatReactionCount(count: number): string {
  return String(Math.max(0, count));
}

