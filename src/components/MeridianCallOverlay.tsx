'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  SwitchCamera,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type MonogramTone } from '@/src/components/MonogramBadge';
import {
  shouldMirrorCamera,
  stopMediaStream,
  toggleCameraFacing,
  type CameraFacingMode,
} from '@/src/lib/camera-utils';
import { CALL_PEERS, type CallKind } from '@/src/lib/meridian-chat-data';

export interface MeridianCallOverlayProps {
  conversationId: string;
  name: string;
  initials: string;
  tone: MonogramTone;
  kind: CallKind;
  isGroup?: boolean;
  isMinimized: boolean;
  onMinimize: (minimized: boolean) => void;
  onEnd: () => void;
  /**
   * Ready to connect to LiveKit backend route (`POST /api/call-token`).
   * Return `{ token, url }` when wired to LiveKit.
   */
  onRequestCallToken?: (params: {
    conversationId: string;
    kind: CallKind;
  }) => Promise<{ token: string; url: string } | null>;
}

function formatCallElapsed(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface CallAvatarProps {
  name: string;
  initials: string;
  sizeClassName: string;
  textClassName: string;
  isSpeaking?: boolean;
}

/** High-contrast call avatar — zero muddy brown/maroon fills in either mode. */
function CallAvatar({
  name,
  initials,
  sizeClassName,
  textClassName,
  isSpeaking = false,
}: CallAvatarProps) {
  return (
    <div className="relative flex items-center justify-center">
      {isSpeaking && (
        <span
          aria-hidden="true"
          className="mrdn-speaker-breathe pointer-events-none absolute -inset-2.5 rounded-full border border-[#10B981]/55 shadow-[0_0_28px_rgba(16,185,129,0.35)]"
        />
      )}
      <span
        role="img"
        aria-label={name}
        style={{ fontFamily: 'var(--font-display)' }}
        className={`relative z-10 inline-flex shrink-0 select-none items-center justify-center rounded-full border font-semibold tracking-wider ${
          isSpeaking
            ? 'ring-2 ring-[#10B981] shadow-[0_0_24px_rgba(16,185,129,0.45)]'
            : 'shadow-md dark:shadow-lg'
        } border-[#161E2F]/15 bg-[#161E2F]/10 text-[#161E2F] dark:border-[#B6B0A4]/35 dark:bg-[#525E66] dark:text-[#F2F0EC] ${sizeClassName} ${textClassName}`}
      >
        {initials.toUpperCase()}
      </span>
    </div>
  );
}

export function MeridianCallOverlay({
  conversationId,
  name,
  initials,
  tone: _tone,
  kind,
  isGroup = false,
  isMinimized,
  onMinimize,
  onEnd,
  onRequestCallToken,
}: MeridianCallOverlayProps) {
  const [elapsed, setElapsed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(kind === 'video');
  const [facing, setFacing] = useState<CameraFacingMode>('user');
  const [hasLiveVideo, setHasLiveVideo] = useState(false);
  const [callTokenStatus, setCallTokenStatus] = useState<'idle' | 'connecting' | 'ready' | 'preview'>('idle');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const tokenRequestedRef = useRef<string | null>(null);

  useEffect(() => {
    const requestKey = `${conversationId}:${kind}`;
    if (!onRequestCallToken || tokenRequestedRef.current === requestKey) {
      if (!onRequestCallToken) setCallTokenStatus('preview');
      return;
    }
    tokenRequestedRef.current = requestKey;
    let active = true;
    setCallTokenStatus('connecting');
    void Promise.resolve(onRequestCallToken({ conversationId, kind }))
      .then((res) => {
        if (!active) return;
        setCallTokenStatus(res?.token ? 'ready' : 'preview');
      })
      .catch(() => {
        if (!active) return;
        setCallTokenStatus('preview');
      });
    return () => {
      active = false;
    };
  }, [conversationId, kind, onRequestCallToken]);

  useEffect(() => {
    const id = window.setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHasLiveVideo(false);
  }, []);

  useEffect(() => {
    if (kind !== 'video' || !isCameraOn || isMinimized) {
      stopTracks();
      return;
    }

    let cancelled = false;
    stopTracks();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      return;
    }

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
        if (cancelled) {
          stopMediaStream(stream);
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setHasLiveVideo(true);
      } catch {
        setHasLiveVideo(false);
      }
    };

    void start();
    return () => {
      cancelled = true;
      stopTracks();
    };
  }, [kind, isCameraOn, facing, isMinimized, stopTracks]);

  useEffect(() => {
    return () => stopTracks();
  }, [stopTracks]);

  const handleEnd = () => {
    stopTracks();
    onEnd();
  };

  if (isMinimized) {
    return (
      <div
        role="status"
        aria-label={`${kind === 'video' ? 'Video' : 'Voice'} call with ${name}`}
        className="mrdn-light-sweep fixed right-5 top-5 z-40 flex items-center gap-3 rounded-full border border-white/90 bg-white/90 px-3.5 py-2 shadow-[0_12px_32px_rgba(22,30,47,0.18)] backdrop-blur-2xl dark:border-[#B6B0A4]/25 dark:bg-[#1B1E23]/92 dark:shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
      >
        <span className="mrdn-live-dot h-2 w-2 rounded-full bg-[#059669] dark:bg-[#10B981]" />
        <button
          type="button"
          onClick={() => onMinimize(false)}
          className="flex items-center gap-2 text-left text-[13px] font-medium text-[#161E2F] transition-opacity hover:opacity-85 dark:text-[#F2F0EC]"
        >
          <span className="max-w-[120px] truncate">{name}</span>
          <span className="font-mono text-[11.5px] tabular-nums text-[#059669] dark:text-[#10B981]">
            {formatCallElapsed(elapsed)}
          </span>
        </button>
        <button
          type="button"
          onClick={handleEnd}
          aria-label="End call"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-[0_0_16px_rgba(225,29,72,0.45)] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F43F5E] active:scale-[0.94]"
        >
          <PhoneOff className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const controlBaseClass =
    'flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.95]';
  const controlDefaultClass =
    'border-[#161E2F]/12 bg-white text-[#161E2F] shadow-sm hover:bg-[#161E2F]/[0.06] dark:border-white/[0.16] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]';
  const controlToggledOffClass =
    'border-[#161E2F] bg-[#161E2F] text-white shadow-md hover:bg-[#242F49] dark:border-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${kind === 'video' ? 'Video' : 'Voice'} call with ${name}`}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#161E2F]/45 p-3 backdrop-blur-md dark:bg-[#1B1E23]/80 sm:p-6"
    >
      <div
        className={`mrdn-modal-in relative flex flex-col overflow-hidden rounded-[32px] border border-white bg-white/90 shadow-[0_24px_60px_rgba(22,30,47,0.22)] backdrop-blur-2xl dark:border-white/[0.14] dark:bg-[#1B1E23]/95 dark:shadow-[0_30px_80px_rgba(0,0,0,0.65)] ${
          kind === 'video'
            ? 'h-[min(88dvh,700px)] w-full max-w-[740px]'
            : 'h-[min(84dvh,600px)] w-full max-w-[420px]'
        }`}
      >
        {/* Clean Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5">
          <div className="flex min-w-0 items-center gap-2.5 rounded-full border border-[#161E2F]/12 bg-white/85 px-3.5 py-1.5 shadow-sm backdrop-blur-md dark:border-white/[0.12] dark:bg-[#2B343B]">
            <span className="mrdn-live-dot h-2 w-2 shrink-0 rounded-full bg-[#059669] dark:bg-[#10B981]" />
            <span className="truncate text-[13px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
              {name}
            </span>
            <span className="shrink-0 font-mono text-[11.5px] font-medium tabular-nums text-[#059669] dark:text-[#10B981]">
              {formatCallElapsed(elapsed)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onMinimize(true)}
            aria-label="Minimize call"
            title="Minimize"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#161E2F]/12 bg-white text-[#161E2F] shadow-sm backdrop-blur-md transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#161E2F]/[0.06] active:scale-[0.95] dark:border-white/[0.12] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <Minimize2 className="h-4 w-4" />
          </button>
        </div>

        {/* Center Call Stage */}
        {kind === 'video' ? (
          <div className="relative z-10 grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
            {/* Local camera tile */}
            <div className="relative flex min-h-[168px] items-center justify-center overflow-hidden rounded-2xl border border-[#161E2F]/[0.08] bg-[#F8F9FB] dark:border-white/[0.10] dark:bg-[#2B343B]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                  shouldMirrorCamera(facing) ? 'scale-x-[-1]' : ''
                } ${hasLiveVideo && isCameraOn ? 'opacity-100' : 'opacity-0'}`}
              />
              {(!hasLiveVideo || !isCameraOn) && (
                <div className="flex flex-col items-center gap-3 text-center">
                  <CallAvatar
                    name="You"
                    initials="YO"
                    sizeClassName="h-16 w-16"
                    textClassName="text-lg"
                  />
                  <span className="text-[12px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                    {isCameraOn ? 'Waiting for camera...' : 'Camera off'}
                  </span>
                </div>
              )}
              <span className="absolute bottom-3 left-3 rounded-full border border-[#161E2F]/12 bg-white/85 px-2.5 py-1 text-[11px] font-medium text-[#161E2F] shadow-sm backdrop-blur-md dark:border-white/[0.14] dark:bg-[#1B1E23]/85 dark:text-[#F2F0EC]">
                You {isMuted ? '· Muted' : ''}
              </span>
            </div>

            {/* Remote participant tiles */}
            {isGroup ? (
              CALL_PEERS.slice(0, 3).map((peer, idx) => {
                const isSpeaking = idx === 0;
                return (
                  <div
                    key={peer.id}
                    style={{ animationDelay: `${idx * 55}ms` }}
                    className={`mrdn-row-in relative flex min-h-[148px] flex-col items-center justify-center overflow-hidden rounded-2xl border ${
                      isSpeaking
                        ? 'border-[#10B981]/60 bg-[#F8F9FB] dark:border-[#10B981]/60 dark:bg-[#2B343B]'
                        : 'border-[#161E2F]/[0.08] bg-[#F8F9FB] dark:border-white/[0.10] dark:bg-[#2B343B]'
                    }`}
                  >
                    <CallAvatar
                      name={peer.name}
                      initials={peer.initials}
                      sizeClassName="h-16 w-16"
                      textClassName="text-lg"
                      isSpeaking={isSpeaking}
                    />
                    <span className="mt-3 text-[13.5px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
                      {peer.name}
                    </span>
                    <span
                      className={`mt-0.5 text-[11.5px] font-medium ${
                        isSpeaking
                          ? 'text-[#059669] dark:text-[#10B981]'
                          : 'text-[#384358] dark:text-[#B6B0A4]'
                      }`}
                    >
                      {isSpeaking ? 'Speaking...' : 'Connected'}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="mrdn-row-in relative flex min-h-[180px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#10B981]/60 bg-[#F8F9FB] dark:border-[#10B981]/60 dark:bg-[#2B343B]">
                <CallAvatar
                  name={name}
                  initials={initials}
                  sizeClassName="h-24 w-24"
                  textClassName="text-3xl"
                  isSpeaking
                />
                <span className="mt-4 text-[16px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
                  {name}
                </span>
                <span className="mt-0.5 text-[12px] font-medium text-[#059669] dark:text-[#10B981]">
                  Connected
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-6">
              <CallAvatar
                name={name}
                initials={initials}
                sizeClassName="h-28 w-28"
                textClassName="text-3xl"
                isSpeaking={!isMuted}
              />
            </div>
            <h2
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-[22px] font-semibold tracking-tight text-[#161E2F] dark:text-[#F2F0EC]"
            >
              {name}
            </h2>
            <p
              className={`mt-1.5 text-[13px] font-medium ${
                isMuted
                  ? 'text-[#B51A2B] dark:text-[#B6B0A4]'
                  : 'text-[#059669] dark:text-[#10B981]'
              }`}
            >
              {isMuted
                ? 'Microphone muted'
                : callTokenStatus === 'connecting'
                  ? 'Connecting call...'
                  : callTokenStatus === 'ready'
                    ? 'Voice connected (HD)'
                    : 'Local preview (add LiveKit keys for live audio)'}
            </p>
          </div>
        )}

        {/* Upgraded Glass Tactile Bottom Controls */}
        <div className="relative z-10 flex items-center justify-center gap-3 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-1 sm:pb-6">
          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className={`${controlBaseClass} ${
              isMuted ? controlToggledOffClass : controlDefaultClass
            }`}
          >
            {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          {kind === 'voice' ? (
            <button
              type="button"
              onClick={() => setIsSpeakerOn((prev) => !prev)}
              aria-label={isSpeakerOn ? 'Disable speaker' : 'Enable speaker'}
              title={isSpeakerOn ? 'Speaker on' : 'Speaker off'}
              className={`${controlBaseClass} ${
                !isSpeakerOn ? controlToggledOffClass : controlDefaultClass
              }`}
            >
              {isSpeakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsCameraOn((prev) => !prev)}
                aria-label={isCameraOn ? 'Turn camera off' : 'Turn camera on'}
                title={isCameraOn ? 'Camera off' : 'Camera on'}
                className={`${controlBaseClass} ${
                  !isCameraOn ? controlToggledOffClass : controlDefaultClass
                }`}
              >
                {isCameraOn ? <Camera className="h-5 w-5" /> : <CameraOff className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={() => setFacing((prev) => toggleCameraFacing(prev))}
                aria-label="Flip camera"
                title="Flip camera"
                className={`${controlBaseClass} ${controlDefaultClass}`}
              >
                <SwitchCamera className="h-5 w-5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleEnd}
            aria-label="End call"
            title="End call"
            className="mrdn-light-sweep flex h-12 w-14 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-[0_0_24px_rgba(225,29,72,0.5)] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F43F5E] active:scale-[0.95]"
          >
            <PhoneOff className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
