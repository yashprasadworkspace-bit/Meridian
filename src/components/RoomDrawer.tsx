'use client';

import React, { useMemo, useState } from 'react';
import {
  Ban,
  Bell,
  BellOff,
  Check,
  Download,
  FileText,
  Gamepad2,
  Link2,
  LogOut,
  Mic,
  Phone,
  Pin,
  PinOff,
  Search,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  HighlightedText,
  LinkPreviewCard,
  VoiceNotePlayer,
  extractFirstUrl,
} from '@/src/components/MessageWidgets';
import { PresenceBadge } from '@/src/components/PresenceBadge';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { ListeningActivityLine } from '@/src/components/MediaFeatures';
import { getPresenceMeta } from '@/src/lib/presence';
import type {
  CallMode,
  ChatMessage,
  DrawerTab,
  Member,
  MessageAttachment,
  Room,
} from '@/src/lib/meridian-data';

interface RoomDrawerProps {
  title: string;
  isRoom: boolean;
  isMuted: boolean;
  isBlocked?: boolean;
  activeMember?: Member | null;
  members: Member[];
  mutualRooms: Room[];
  messages: ChatMessage[];
  activeTab: DrawerTab;
  onSelectTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onStartCall: (mode: CallMode) => void;
  onToggleMute: () => void;
  onCopyInvite: () => void;
  onSelectRoom: (roomId: string) => void;
  onLeaveRoom: () => void;
  onClearChat: () => void;
  onToggleBlockUser: () => void;
  onTogglePin: (messageId: string) => void;
  onJumpToMessage: (messageId: string) => void;
  onOpenLightbox: (attachment: MessageAttachment, authorName: string, timestamp: string) => void;
  listeningTrackTitle?: string | null;
  listeningMemberIds?: ReadonlySet<string>;
}

const VAULT_TABS: { id: DrawerTab; label: string }[] = [
  { id: 'media', label: 'Media' },
  { id: 'files', label: 'Files' },
  { id: 'links', label: 'Links' },
  { id: 'voice', label: 'Voice' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'search', label: 'Search' },
];

export const RoomDrawer = React.memo(function RoomDrawer({
  title,
  isRoom,
  isMuted,
  isBlocked = false,
  activeMember,
  members,
  mutualRooms,
  messages,
  activeTab,
  onSelectTab,
  onClose,
  onStartCall,
  onToggleMute,
  onCopyInvite,
  onSelectRoom,
  onLeaveRoom,
  onClearChat,
  onToggleBlockUser,
  onTogglePin,
  onJumpToMessage,
  onOpenLightbox,
  listeningTrackTitle = null,
  listeningMemberIds,
}: RoomDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const membersById = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members]
  );

  const mediaImages = useMemo(() => {
    const items: { msg: ChatMessage; attachment: MessageAttachment }[] = [];
    for (const m of messages) {
      if (m.deleted) continue;
      if (m.attachment?.kind === 'image') items.push({ msg: m, attachment: m.attachment });
      if (m.attachments) {
        for (const att of m.attachments) {
          if (att.kind === 'image') items.push({ msg: m, attachment: att });
        }
      }
    }
    return items;
  }, [messages]);

  const sharedFiles = useMemo(() => {
    const items: { msg: ChatMessage; attachment: MessageAttachment }[] = [];
    for (const m of messages) {
      if (m.deleted) continue;
      if (m.attachment?.kind === 'file') items.push({ msg: m, attachment: m.attachment });
      if (m.attachments) {
        for (const att of m.attachments) {
          if (att.kind === 'file') items.push({ msg: m, attachment: att });
        }
      }
    }
    return items;
  }, [messages]);

  const sharedLinks = useMemo(() => {
    const entries: { id: string; url: string; authorName: string; timestamp: string }[] = [];
    for (const msg of messages) {
      if (msg.deleted) continue;
      const fromText = msg.content ? extractFirstUrl(msg.content) : null;
      const fromWatch = msg.watchInvite?.url ?? null;
      const url = fromText || fromWatch;
      if (url) {
        entries.push({
          id: msg.id,
          url,
          authorName: membersById[msg.authorId]?.name ?? 'User',
          timestamp: msg.timestamp,
        });
      }
    }
    return entries;
  }, [messages, membersById]);

  const voiceNotes = useMemo(
    () => messages.filter((m) => !m.deleted && Boolean(m.voiceNote)),
    [messages]
  );

  const pinnedMessages = useMemo(
    () => messages.filter((m) => !m.deleted && m.pinned),
    [messages]
  );

  const gameStats = useMemo(() => {
    const invites = messages.filter((m) => Boolean(m.gameInvite)).length;
    const results = messages.filter((m) => Boolean(m.gameResult)).length;
    return { invites, results };
  }, [messages]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return messages.filter((m) => {
      const hay = [
        m.content,
        m.poll?.question,
        m.watchInvite?.title,
        m.attachment?.name,
        m.gameInvite?.label,
        m.gameResult?.title,
        membersById[m.authorId]?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [messages, searchQuery, membersById]);

  const handleCopy = () => {
    onCopyInvite();
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1500);
  };

  const statusMeta = getPresenceMeta(activeMember?.status ?? 'online');

  return (
    <aside
      aria-label={`${title} info and shared vault`}
      className="mrdn-drawer-in mrdn-gpu relative z-20 flex h-full w-full shrink-0 flex-col overflow-hidden rounded-none border-0 bg-[#09090e]/96 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] backdrop-blur-md sm:rounded-[22px] sm:border sm:border-white/[0.07] sm:border-t-white/[0.12] sm:bg-[#09090e]/92 xl:w-[300px]"
    >

      {/* Close Button Bar */}
      <div className="flex shrink-0 items-center justify-between px-4 pb-1 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:pt-3.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
          {isRoom ? 'Room Info' : 'Chat Info'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close drawer"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/[0.1] hover:text-white active:scale-[0.94] sm:h-7 sm:w-7"
        >
          <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
        </button>
      </div>

      {/* Scrollable Vault & Controls */}
      <div className="meridian-scroll flex-1 overflow-y-auto px-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:pb-4">
        {/* Hero Avatar + Name + 4 Quick Actions */}
        <div className="flex flex-col items-center pb-4 text-center">
          <div className="relative mb-2.5 h-16 w-16">
            {isRoom ? (
              <div className="flex h-full w-full items-center justify-center rounded-2xl border border-white/[0.14] bg-gradient-to-br from-white/[0.12] via-[#12121d] to-[#08080e] font-mono text-xl font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                {title.slice(0, 1).toUpperCase()}
              </div>
            ) : (
              <div
                className={`flex h-full w-full items-center justify-center rounded-full border bg-gradient-to-br font-mono text-lg font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] ${
                  activeMember?.accentClass ??
                  'border-white/[0.15] from-white/[0.1] to-white/[0.03] text-white'
                }`}
              >
                {activeMember?.initials ?? 'U'}
              </div>
            )}
            {isRoom ? (
              <StatusIndicator
                status="online"
                size="md"
                withRing
                ringClassName="ring-2 ring-[#0b0b12]"
                className="mrdn-live-dot absolute -bottom-0.5 -right-0.5"
              />
            ) : (
              <PresenceBadge
                status={activeMember?.status ?? 'online'}
                size="md"
                className="absolute -bottom-0.5 -right-0.5"
              />
            )}
          </div>

          <h2 className="truncate text-[15px] font-semibold tracking-tight text-white/95">
            {title}
          </h2>
          {isRoom ? (
            <p className="mt-0.5 font-mono text-[10px] tabular-nums text-white/40">
              {`${members.length} members · Live`}
            </p>
          ) : (
            <div className="mt-0.5 flex max-w-full justify-center px-2">
              <ListeningActivityLine
                trackTitle={listeningTrackTitle ?? ''}
                fallbackText={isBlocked ? 'Blocked' : statusMeta.label}
                isActive={Boolean(
                  !isBlocked &&
                    activeMember &&
                    listeningTrackTitle &&
                    listeningMemberIds?.has(activeMember.id)
                )}
                align="center"
              />
            </div>
          )}

          {/* 4 Quick Action Buttons */}
          <div className="mt-3.5 grid w-full grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => onStartCall('voice')}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] py-2 text-[10px] font-medium text-zinc-300 transition hover:border-white/[0.18] hover:bg-white/[0.09] hover:text-white active:scale-[0.95]"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Voice</span>
            </button>
            <button
              type="button"
              onClick={() => onStartCall('video')}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] py-2 text-[10px] font-medium text-zinc-300 transition hover:border-white/[0.18] hover:bg-white/[0.09] hover:text-white active:scale-[0.95]"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Video</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('search')}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[10px] font-medium transition active:scale-[0.95] ${
                activeTab === 'search'
                  ? 'border-white/[0.24] bg-white/[0.12] text-white'
                  : 'border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:border-white/[0.18] hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[10px] font-medium transition active:scale-[0.95] ${
                isMuted
                  ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                  : 'border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:border-white/[0.18] hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              {isMuted ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
              <span>{isMuted ? 'Muted' : 'Mute'}</span>
            </button>
          </div>
        </div>

        {/* Shared Content Vault Tabs (6 Tabs) */}
        <div className="mb-3 border-t border-white/[0.07] pt-3">
          <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
            Shared Content Vault
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1">
            {VAULT_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`h-7 rounded-lg text-[11px] font-medium transition ${
                    active
                      ? 'bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Bodies */}
        <div className="min-h-[160px] pb-4">
          {activeTab === 'media' && (
            <div className="mrdn-room-enter">
              {mediaImages.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-[12px] font-medium text-white/60">No photos yet</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    Images dropped in chat will collect here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {mediaImages.map(({ msg, attachment }) => (
                    <button
                      key={attachment.id}
                      type="button"
                      onClick={() =>
                        onOpenLightbox(
                          attachment,
                          membersById[msg.authorId]?.name ?? 'User',
                          msg.timestamp
                        )
                      }
                      className="group aspect-[4/3] overflow-hidden rounded-xl border border-white/[0.07] bg-black/35"
                    >
                      <img
                        src={attachment.url}
                        alt={attachment.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'files' && (
            <div className="mrdn-room-enter space-y-2">
              {sharedFiles.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-[12px] font-medium text-white/60">No files shared</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    Attach PDFs or docs to keep them handy.
                  </p>
                </div>
              ) : (
                sharedFiles.map(({ msg, attachment }) => (
                  <a
                    key={attachment.id}
                    href={attachment.url}
                    download={attachment.name}
                    onClick={(e) => {
                      if (attachment.url === '#') e.preventDefault();
                    }}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 transition hover:border-white/[0.14] hover:bg-white/[0.05]"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-white/60" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium text-white/95">
                        {attachment.name}
                      </span>
                      <span className="block font-mono text-[10px] tabular-nums text-white/40">
                        {attachment.size} · {membersById[msg.authorId]?.name ?? 'User'}
                      </span>
                    </span>
                    <Download className="h-3.5 w-3.5 shrink-0 text-white/40" />
                  </a>
                ))
              )}
            </div>
          )}

          {activeTab === 'links' && (
            <div className="mrdn-room-enter space-y-2">
              {sharedLinks.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-[12px] font-medium text-white/60">No links yet</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    URLs and watch invites appear here.
                  </p>
                </div>
              ) : (
                sharedLinks.map((entry) => (
                  <div key={entry.id}>
                    <p className="mb-0.5 px-1 font-mono text-[9.5px] tabular-nums text-white/40">
                      {entry.authorName} · {entry.timestamp}
                    </p>
                    <LinkPreviewCard url={entry.url} />
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'voice' && (
            <div className="mrdn-room-enter space-y-2.5">
              {voiceNotes.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Mic className="mb-2 h-4 w-4 text-white/40" />
                  <p className="text-[12px] font-medium text-white/60">No voice notes yet</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    Tap the mic in chat to leave a clip.
                  </p>
                </div>
              ) : (
                voiceNotes.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5"
                  >
                    <div className="mb-1.5 flex items-center justify-between px-0.5">
                      <span className="text-[11px] font-medium text-white/80">
                        {membersById[msg.authorId]?.name ?? 'User'}
                      </span>
                      <span className="font-mono text-[9.5px] tabular-nums text-white/40">
                        {msg.timestamp}
                      </span>
                    </div>
                    {msg.voiceNote && (
                      <VoiceNotePlayer voiceNote={msg.voiceNote} isYou={false} />
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'pinned' && (
            <div className="mrdn-room-enter space-y-2.5">
              {pinnedMessages.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Pin className="mb-2 h-4 w-4 text-white/40" />
                  <p className="text-[12px] font-medium text-white/60">Nothing pinned yet</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    Hover any message to keep it handy.
                  </p>
                </div>
              ) : (
                pinnedMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-indigo-200">
                        {membersById[msg.authorId]?.name ?? 'User'}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                        {msg.timestamp}
                      </span>
                    </div>
                    <p className="line-clamp-3 text-[12px] leading-relaxed text-zinc-200">
                      {msg.content ||
                        msg.poll?.question ||
                        msg.watchInvite?.title ||
                        msg.attachment?.name ||
                        msg.gameInvite?.label ||
                        'Pinned item'}
                    </p>
                    <div className="mt-2.5 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onJumpToMessage(msg.id)}
                        className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-medium text-zinc-200 transition hover:bg-white/[0.12] hover:text-white"
                      >
                        Jump
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePin(msg.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] px-2 py-1 text-[10.5px] font-medium text-zinc-400 transition hover:bg-red-500/15 hover:text-red-300"
                      >
                        <PinOff className="h-3 w-3" />
                        Unpin
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'search' && (
            <div className="mrdn-room-enter space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search this conversation..."
                  className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/45 pl-9 pr-8 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-white/[0.28] md:h-9 md:text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {!searchQuery.trim() ? (
                <p className="py-8 text-center text-[12px] text-zinc-500">
                  Type a keyword, filename, or link.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-zinc-500">
                  No matches for &ldquo;{searchQuery.trim()}&rdquo;.
                </p>
              ) : (
                <div className="space-y-2">
                  {searchResults.map((msg) => {
                    const body =
                      msg.content ||
                      msg.poll?.question ||
                      msg.watchInvite?.title ||
                      msg.attachment?.name ||
                      msg.gameInvite?.label ||
                      msg.gameResult?.title ||
                      '';
                    return (
                      <button
                        key={msg.id}
                        type="button"
                        onClick={() => onJumpToMessage(msg.id)}
                        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 text-left transition hover:border-white/[0.2] hover:bg-white/[0.06]"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-indigo-200">
                            {membersById[msg.authorId]?.name ?? 'User'}
                          </span>
                          <span className="font-mono text-[9.5px] tabular-nums text-zinc-500">
                            {msg.timestamp}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-[12px] leading-relaxed text-zinc-200">
                          <HighlightedText text={body} query={searchQuery} />
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Contextual Section: Room vs DM */}
        <div className="space-y-3 border-t border-white/[0.07] pt-3.5">
          {isRoom ? (
            <>
              <div>
                <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
                  Members ({members.length})
                </p>
                <div className="space-y-1.5">
                  {members.map((member) => {
                    const st = getPresenceMeta(member.status);
                    const isListening = Boolean(
                      listeningTrackTitle && listeningMemberIds?.has(member.id)
                    );
                    return (
                      <div
                        key={member.id}
                        className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2"
                      >
                        <div className="relative h-7 w-7 shrink-0">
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
                          <p className="truncate text-[12px] font-medium tracking-tight text-zinc-100">
                            {member.name}
                            {member.isCurrentUser ? ' (You)' : ''}
                          </p>
                          <ListeningActivityLine
                            trackTitle={listeningTrackTitle ?? ''}
                            fallbackText={st.label}
                            isActive={isListening}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] border-t-white/[0.14] bg-white/[0.05] text-xs font-medium text-white/95 transition hover:bg-white/[0.09] active:scale-[0.98]"
              >
                {copiedInvite ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#10b981]" />
                    <span>Invite link copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onLeaveRoom}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-500/[0.08] text-xs font-medium text-red-300 transition hover:border-red-400/35 hover:bg-red-500/[0.16] active:scale-[0.98]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Leave Room</span>
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
                  Mutual Rooms ({mutualRooms.length})
                </p>
                {mutualRooms.length === 0 ? (
                  <p className="text-[11.5px] text-zinc-500">No shared rooms yet.</p>
                ) : (
                  <div className="space-y-1">
                    {mutualRooms.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => onSelectRoom(room.id)}
                        className="flex h-9 w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 text-left text-[12px] font-medium text-zinc-200 transition hover:bg-white/[0.07] hover:text-white"
                      >
                        <span className="truncate">{room.name}</span>
                        <span className="font-mono text-[9.5px] text-zinc-500">Open</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-violet-300/20 bg-violet-500/[0.08] p-3">
                <div className="flex items-center gap-2 text-[#a78bfa]">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <p className="text-[11.5px] font-semibold text-white">Game Score Summary</p>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg bg-black/35 py-1.5">
                    <p className="font-mono text-sm font-semibold tabular-nums text-white">
                      {gameStats.invites}
                    </p>
                    <p className="font-mono text-[9px] text-zinc-400">Challenges</p>
                  </div>
                  <div className="rounded-lg bg-black/35 py-1.5">
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#a78bfa]">
                      {gameStats.results}
                    </p>
                    <p className="font-mono text-[9px] text-zinc-400">Completed</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onClearChat}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] text-[11.5px] font-medium text-zinc-200 transition hover:bg-white/[0.09] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Chat</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBlockUser}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-red-400/25 bg-red-500/[0.09] text-[11.5px] font-medium text-red-300 transition hover:bg-red-500/[0.18]"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>{isBlocked ? 'Unblock' : 'Block User'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
});
