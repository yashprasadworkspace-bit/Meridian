'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutGrid,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  PhoneOff,
  Pin,
  Video,
  VideoOff,
} from 'lucide-react';
import type { CallMode, Member } from '@/src/lib/meridian-data';

interface LiveCallOverlayProps {
  roomName: string;
  mode: CallMode;
  members: Member[];
  startedAtMs?: number;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onMinimize?: () => void;
  onLeave: () => void;
}

type CallLayout = 'grid' | 'spotlight';

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getElapsedSeconds(startedAtMs?: number): number {
  return startedAtMs ? Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)) : 0;
}

/** Isolated 1Hz leaf component so the ticking call clock never re-renders tiles or dock. */
const CallDurationClock = React.memo(function CallDurationClock({
  startedAtMs,
}: {
  startedAtMs?: number;
}) {
  const [seconds, setSeconds] = useState(() => getElapsedSeconds(startedAtMs));

  useEffect(() => {
    setSeconds(getElapsedSeconds(startedAtMs));
    const timer = window.setInterval(() => {
      if (startedAtMs) {
        setSeconds(getElapsedSeconds(startedAtMs));
      } else {
        setSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startedAtMs]);

  return (
    <span className="font-mono text-[11.5px] tabular-nums text-white/55">
      {formatDuration(seconds)}
    </span>
  );
});

const SignalBars = React.memo(function SignalBars({ strong = true }: { strong?: boolean }) {
  return (
    <span
      aria-label={strong ? 'Strong connection' : 'Fair connection'}
      title={strong ? 'Connection: Good' : 'Connection: Fair'}
      className="inline-flex h-2.5 items-end gap-[1.5px] opacity-65"
    >
      <span className="h-[4px] w-[2px] rounded-full bg-emerald-400/80" />
      <span className="h-[7px] w-[2px] rounded-full bg-emerald-400/80" />
      <span
        className={`h-[10px] w-[2px] rounded-full ${
          strong ? 'bg-emerald-400/80' : 'bg-white/25'
        }`}
      />
    </span>
  );
});

const AudioEqualizer = React.memo(function AudioEqualizer() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3 items-end gap-[1.5px]"
    >
      {[
        { delay: '0s', duration: '0.72s' },
        { delay: '0.16s', duration: '0.58s' },
        { delay: '0.28s', duration: '0.82s' },
      ].map((bar, idx) => (
        <span
          key={idx}
          className="mrdn-eq-bar h-full w-[2px] rounded-full bg-emerald-400"
          style={{ animationDelay: bar.delay, animationDuration: bar.duration }}
        />
      ))}
    </span>
  );
});

interface ParticipantTileProps {
  member: Member;
  isSpeaking: boolean;
  showVideo: boolean;
  isPinned: boolean;
  isMuted: boolean;
  isScreenSharing: boolean;
  compact?: boolean;
  onTogglePin: (memberId: string) => void;
}

const ParticipantTile = React.memo(function ParticipantTile({
  member,
  isSpeaking,
  showVideo,
  isPinned,
  isMuted,
  isScreenSharing,
  compact = false,
  onTogglePin,
}: ParticipantTileProps) {
  return (
    <div
      data-speaker={isSpeaking ? 'true' : 'false'}
      data-pinned={isPinned ? 'true' : 'false'}
      className={`mrdn-gpu group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border bg-[#0b0b11] transition-[border-color,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        compact ? 'min-h-[100px] sm:min-h-0' : 'min-h-[168px] sm:min-h-0'
      } ${
        isSpeaking
          ? 'mrdn-speaker-breathe border-emerald-400/50 ring-1 ring-emerald-400/60'
          : 'border-white/[0.07] border-t-white/[0.12]'
      }`}
    >
      {/* Subtle studio camera wash / matte obsidian ambient gradient */}
      {showVideo ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-35 ${member.accentClass}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.025] via-transparent to-black/45"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.06),transparent_58%)]"
      />

      {/* Avatar Initials */}
      <div
        className={`relative flex items-center justify-center rounded-full border bg-gradient-to-br font-mono font-semibold tracking-tight shadow-[0_14px_34px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.2)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          compact ? 'h-12 w-12 text-xs' : 'h-20 w-20 text-lg'
        } ${member.accentClass}`}
      >
        <span>{member.initials}</span>
      </div>

      {/* Screen Share Indicator */}
      {member.isCurrentUser && isScreenSharing && (
        <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] bg-black/60 px-2.5 py-1 text-[11px] font-medium tracking-tight text-white/90 backdrop-blur-md">
          <MonitorUp className="h-3 w-3 text-[#22d3ee]" />
          <span>Sharing</span>
        </div>
      )}

      {/* Top-Right Hover Micro-Control: Pin / Spotlight */}
      <button
        type="button"
        onClick={() => onTogglePin(member.id)}
        aria-label={isPinned ? `Unpin ${member.name}` : `Spotlight ${member.name}`}
        title={isPinned ? 'Return to grid' : `Spotlight ${member.name}`}
        className={`absolute right-2.5 top-2.5 z-10 inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.12] bg-black/60 px-2 text-[11px] font-medium text-white/80 backdrop-blur-md transition-[transform,opacity,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-black/80 hover:text-white active:scale-95 ${
          isPinned
            ? 'opacity-100'
            : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100'
        }`}
      >
        {isPinned ? (
          <Minimize2 className="h-3 w-3" />
        ) : (
          <>
            <Pin className="h-3 w-3" />
            <Maximize2 className="h-2.5 w-2.5 opacity-70" />
          </>
        )}
      </button>

      {/* Bottom Name Pill with Live 3-Bar Equalizer & Connection Signal */}
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-2 rounded-lg border border-white/[0.1] bg-black/55 px-2.5 py-1 text-[12px] font-medium tracking-tight text-white/95 backdrop-blur-md">
          <span className="truncate">{member.name}</span>
          {isSpeaking && <AudioEqualizer />}
          {member.isCurrentUser && isMuted && (
            <MicOff className="h-3 w-3 shrink-0 text-rose-400" />
          )}
          <SignalBars strong={member.status !== 'offline'} />
        </span>
      </div>
    </div>
  );
});

/**
 * LiveKit-ready obsidian glass call overlay.
 */
export function LiveCallOverlay({
  roomName,
  mode,
  members,
  startedAtMs,
  isMuted: controlledMuted,
  onToggleMute,
  onMinimize,
  onLeave,
}: LiveCallOverlayProps) {
  const [internalMuted, setInternalMuted] = useState(false);
  const isMuted = controlledMuted ?? internalMuted;
  const toggleMute = onToggleMute ?? (() => setInternalMuted((prev) => !prev));
  const [isCameraOn, setIsCameraOn] = useState(mode === 'video');
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [activeSpeakerIndex, setActiveSpeakerIndex] = useState(1);
  const [layout, setLayout] = useState<CallLayout>('grid');
  const [pinnedMemberId, setPinnedMemberId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (onMinimize) onMinimize();
        else onLeave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onLeave, onMinimize]);

  useEffect(() => {
    const speakerTimer = window.setInterval(() => {
      setActiveSpeakerIndex((prev) => {
        const next = (prev + 1) % members.length;
        return members[next]?.isCurrentUser && isMuted
          ? (next + 1) % members.length
          : next;
      });
    }, 3200);
    return () => window.clearInterval(speakerTimer);
  }, [isMuted, members]);

  const handleTogglePin = useCallback((memberId: string) => {
    setPinnedMemberId((cur) => {
      if (cur === memberId) {
        setLayout('grid');
        return null;
      }
      setLayout('spotlight');
      return memberId;
    });
  }, []);

  const handleToggleLayout = useCallback(() => {
    setLayout((prev) => {
      if (prev === 'grid') {
        const speaker = members[activeSpeakerIndex] ?? members[0];
        if (speaker) setPinnedMemberId((cur) => cur ?? speaker.id);
        return 'spotlight';
      }
      setPinnedMemberId(null);
      return 'grid';
    });
  }, [activeSpeakerIndex, members]);

  const spotlightMember =
    members.find((m) => m.id === pinnedMemberId) ??
    members[activeSpeakerIndex] ??
    members[0];

  const renderTile = (member: Member, index: number, compact = false) => (
    <ParticipantTile
      key={member.id}
      member={member}
      isSpeaking={index === activeSpeakerIndex && !(member.isCurrentUser && isMuted)}
      showVideo={member.isCurrentUser ? isCameraOn : mode === 'video'}
      isPinned={layout === 'spotlight' && spotlightMember?.id === member.id}
      isMuted={isMuted}
      isScreenSharing={isScreenSharing}
      compact={compact}
      onTogglePin={handleTogglePin}
    />
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Live call in ${roomName}`}
      data-keep-dark="true"
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-0 backdrop-blur-md sm:p-5"
    >
      <div className="mrdn-creator-in mrdn-gpu relative flex h-[100dvh] max-h-[100dvh] w-full max-w-[940px] flex-col overflow-hidden rounded-none border-0 bg-[#07070b]/96 antialiased shadow-[0_32px_100px_-16px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:h-full sm:max-h-[min(680px,calc(100dvh-2.5rem))] sm:rounded-[24px] sm:border sm:border-white/[0.08] sm:border-t-white/[0.14]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:h-15 sm:px-5 sm:py-0">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="mrdn-live-dot h-2 w-2 shrink-0 rounded-full bg-[#10b981]" />
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-white/95">
              {roomName}
            </h2>
            <CallDurationClock startedAtMs={startedAtMs} />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">
              {mode === 'video' ? 'VIDEO CALL' : 'VOICE CALL'}
            </span>
            {onMinimize && (
              <button
                type="button"
                onClick={onMinimize}
                aria-label="Minimize call to mini-bar"
                title="Keep talking in mini-bar"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/60 transition-colors hover:bg-white/[0.1] hover:text-white active:scale-95"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            )}
            <kbd className="hidden rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-white/45 sm:inline-block">
              Esc
            </kbd>
          </div>
        </div>

        {/* Participant Stage */}
        <div className="meridian-scroll-subtle min-h-0 flex-1 overflow-y-auto p-4 sm:overflow-hidden sm:p-5">
          {layout === 'spotlight' && spotlightMember ? (
            <div className="flex h-full min-h-0 flex-col gap-3.5">
              <div className="min-h-0 flex-1">
                <div className="grid h-full min-h-[260px] grid-cols-1">
                  {renderTile(
                    spotlightMember,
                    members.findIndex((m) => m.id === spotlightMember.id)
                  )}
                </div>
              </div>
              <div className="grid h-[126px] shrink-0 grid-cols-3 gap-3.5">
                {members
                  .filter((m) => m.id !== spotlightMember.id)
                  .map((member) =>
                    renderTile(
                      member,
                      members.findIndex((m) => m.id === member.id),
                      true
                    )
                  )}
              </div>
            </div>
          ) : (
            <div className="grid h-full min-h-0 grid-cols-1 gap-3.5 sm:grid-cols-2 sm:grid-rows-2">
              {members.map((member, index) => renderTile(member, index))}
            </div>
          )}
        </div>

        {/* Floating Call Dock (Centerpiece) */}
        <div className="flex shrink-0 items-center justify-center px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2 sm:px-4 sm:pb-5 sm:pt-1">
          <div className="mrdn-gpu flex max-w-full items-center gap-1.5 rounded-2xl border border-white/[0.10] border-t-white/[0.14] bg-[#0a0a0f]/82 p-1.5 shadow-2xl backdrop-blur-md sm:gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`inline-flex h-10 w-10 items-center justify-center gap-2 rounded-xl border text-[12px] font-medium tracking-tight whitespace-nowrap transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 sm:w-auto sm:px-3.5 ${
                isMuted
                  ? 'border-rose-500/30 bg-rose-500/15 text-rose-400 hover:bg-rose-500/20'
                  : 'border-white/[0.07] bg-white/[0.06] text-white/90 hover:bg-white/[0.11]'
              }`}
            >
              {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span className="hidden sm:inline">{isMuted ? 'Unmute' : 'Mic'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCameraOn((prev) => !prev)}
              aria-label={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
              className={`inline-flex h-10 w-10 items-center justify-center gap-2 rounded-xl border text-[12px] font-medium tracking-tight whitespace-nowrap transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 sm:w-auto sm:px-3.5 ${
                isCameraOn
                  ? 'border-white/[0.07] bg-white/[0.08] text-white/95 hover:bg-white/[0.13]'
                  : 'border-rose-500/30 bg-rose-500/15 text-rose-400 hover:bg-rose-500/20'
              }`}
            >
              {isCameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              <span className="hidden sm:inline">Camera</span>
            </button>

            <button
              type="button"
              onClick={() => setIsScreenSharing((prev) => !prev)}
              aria-label={isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
              className={`inline-flex h-10 w-10 items-center justify-center gap-2 rounded-xl border text-[12px] font-medium tracking-tight whitespace-nowrap transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 sm:w-auto sm:px-3.5 ${
                isScreenSharing
                  ? 'border-white/[0.2] bg-white/[0.14] text-white'
                  : 'border-white/[0.07] bg-white/[0.06] text-white/90 hover:bg-white/[0.11]'
              }`}
            >
              <MonitorUp className="h-4 w-4" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={handleToggleLayout}
              aria-label={
                layout === 'grid' ? 'Switch to spotlight view' : 'Switch to grid view'
              }
              title={layout === 'grid' ? 'Spotlight view' : 'Grid view'}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                layout === 'spotlight'
                  ? 'border-white/[0.2] bg-white/[0.14] text-white'
                  : 'border-white/[0.07] bg-white/[0.06] text-white/75 hover:bg-white/[0.11] hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-white/[0.08]" />

            <button
              type="button"
              onClick={onLeave}
              aria-label="End Call"
              className="inline-flex h-10 w-10 items-center justify-center gap-2 rounded-xl bg-rose-500 text-[12px] font-semibold tracking-tight text-white whitespace-nowrap transition-[transform,opacity,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-rose-400 active:scale-95 sm:w-auto sm:px-4"
            >
              <PhoneOff className="h-4 w-4" />
              <span className="hidden sm:inline">End Call</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact frosted PiP mini-bar pinned in the sidebar while switching rooms during an active call.
 * // TODO: bind audio stream & mute track directly to LiveKit Room participant
 */
export const ActiveCallMiniBar = React.memo(function ActiveCallMiniBar({
  roomName,
  mode,
  startedAtMs,
  isMuted,
  onToggleMute,
  onReturn,
  onLeave,
}: {
  roomName: string;
  mode: CallMode;
  startedAtMs: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onReturn: () => void;
  onLeave: () => void;
}) {
  return (
    <div
      data-testid="active-call-minibar"
      className="mrdn-preview-in mrdn-gpu mx-4 mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/25 border-t-emerald-300/35 bg-[#091210]/90 px-2.5 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-md"
    >
      <button
        type="button"
        onClick={onReturn}
        className="min-w-0 flex-1 text-left"
        title="Return to call"
      >
        <div className="flex items-center gap-1.5">
          <span className="mrdn-live-dot h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
          <span className="truncate text-[11.5px] font-semibold tracking-tight text-white/95">
            {roomName}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-emerald-300/80">
          <span className="font-mono uppercase">{mode}</span>
          <span>·</span>
          <CallDurationClock startedAtMs={startedAtMs} />
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute call mic' : 'Mute call mic'}
          title={isMuted ? 'Unmute' : 'Mute'}
          className={`flex h-6.5 w-6.5 items-center justify-center rounded-lg border transition-colors active:scale-95 ${
            isMuted
              ? 'border-rose-500/35 bg-rose-500/20 text-rose-300'
              : 'border-white/[0.08] bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white'
          }`}
        >
          {isMuted ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
        </button>
        <button
          type="button"
          onClick={onReturn}
          aria-label="Return to call"
          title="Return to call"
          className="flex h-6.5 w-6.5 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.06] text-white/80 transition-colors hover:bg-white/[0.12] hover:text-white active:scale-95"
        >
          <Maximize2 className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onLeave}
          aria-label="Leave call"
          title="Leave call"
          className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-rose-500/90 text-white transition-colors hover:bg-rose-400 active:scale-95"
        >
          <PhoneOff className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
});
