'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Camera,
  CameraOff,
  Image as ImageIcon,
  Loader2,
  MicOff,
  Orbit,
  RotateCcw,
  Send,
  SwitchCamera,
  Timer,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import {
  CAMERA_FILTERS,
  acquireCameraStream,
  captureVideoFrameToMedia,
  classifyCameraError,
  combineFilterWithBrightness,
  createMediaFileFromBlob,
  cycleCameraTimer,
  formatRecordingDuration,
  getCameraFilterCss,
  pickSupportedVideoMimeType,
  readImageFileAsDataUrl,
  shouldMirrorCamera,
  stopMediaStream,
  toggleCameraFacing,
  type CameraCaptureMode,
  type CameraErrorInfo,
  type CameraFacingMode,
  type CameraFilterId,
  type CameraTimerOption,
} from '@/src/lib/camera-utils';

export type LiveCameraMode = 'merishot' | 'meriarc';

export interface LiveCameraResult {
  blob: Blob | null;
  file: File | null;
  dataUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  filter: CameraFilterId;
  facing: CameraFacingMode;
  saveToHighlights?: boolean;
}

interface LiveCameraModalProps {
  mode: LiveCameraMode;
  roomName?: string;
  initialFacing?: CameraFacingMode;
  onConfirm: (result: LiveCameraResult) => void;
  onClose: () => void;
}

interface CapturedMediaState {
  blob: Blob | null;
  file: File | null;
  dataUrl: string;
  mediaType: 'image' | 'video';
  filter: CameraFilterId;
  isObjectUrl: boolean;
}

const HOLD_TO_RECORD_MS = 320;
const MAX_RECORDING_SECONDS = 30;

export function LiveCameraModal({
  mode,
  roomName,
  initialFacing = 'user',
  onConfirm,
  onClose,
}: LiveCameraModalProps) {
  const [phase, setPhase] = useState<'camera' | 'review'>('camera');
  const [streamState, setStreamState] = useState<'loading' | 'live' | 'error'>('loading');
  const [captureMode, setCaptureMode] = useState<CameraCaptureMode>('photo');
  const [facing, setFacing] = useState<CameraFacingMode>(initialFacing);
  const [flashOn, setFlashOn] = useState(false);
  const [timerOption, setTimerOption] = useState<CameraTimerOption>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeFilter, setActiveFilter] = useState<CameraFilterId>('normal');
  const [hasAudio, setHasAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [retryNonce, setRetryNonce] = useState(0);
  const [cameraError, setCameraError] = useState<CameraErrorInfo | null>(null);
  const [captured, setCaptured] = useState<CapturedMediaState | null>(null);
  const [caption, setCaption] = useState('');
  const [saveToHighlights, setSaveToHighlights] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [flipSpin, setFlipSpin] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const requestSeqRef = useRef(0);
  const flipTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const recordIntervalRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartedRecordingRef = useRef(false);
  const capturedRef = useRef<CapturedMediaState | null>(null);
  const confirmedRef = useRef(false);
  const discardRecordingRef = useRef(false);
  const activeFilterRef = useRef<CameraFilterId>('normal');

  useEffect(() => {
    capturedRef.current = captured;
  }, [captured]);

  useEffect(() => {
    activeFilterRef.current = activeFilter;
  }, [activeFilter]);

  const isMerishot = mode === 'merishot';
  const isMirrored = shouldMirrorCamera(facing);
  const liveFilterCss = combineFilterWithBrightness(getCameraFilterCss(activeFilter), flashOn);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  }, []);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const clearRecordingTimer = useCallback(() => {
    if (recordIntervalRef.current !== null) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
  }, []);

  const revokeCapturedObjectUrl = useCallback((item: CapturedMediaState | null) => {
    if (item?.isObjectUrl && item.dataUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.dataUrl);
    }
  }, []);

  const stopRecorder = useCallback(
    (discard = false) => {
      discardRecordingRef.current = discard;
      clearRecordingTimer();
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore already-stopped MediaRecorder instances
        }
      }
      mediaRecorderRef.current = null;
      setIsRecording(false);
    },
    [clearRecordingTimer]
  );

  const stopActiveStream = useCallback(() => {
    requestSeqRef.current += 1;
    clearCountdown();
    clearHoldTimer();
    stopRecorder(true);
    if (micStreamRef.current) {
      stopMediaStream(micStreamRef.current);
      micStreamRef.current = null;
    }
    if (streamRef.current) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [clearCountdown, clearHoldTimer, stopRecorder]);

  // Apply hardware torch constraint on rear camera when available
  useEffect(() => {
    const stream = streamRef.current;
    if (!stream || phase !== 'camera' || streamState !== 'live') return;
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack || typeof videoTrack.applyConstraints !== 'function') return;
    const capabilities =
      typeof videoTrack.getCapabilities === 'function'
        ? (videoTrack.getCapabilities() as { torch?: boolean })
        : {};
    if (facing === 'environment' && capabilities.torch) {
      void videoTrack
        .applyConstraints({
          advanced: [{ torch: flashOn } as MediaTrackConstraintSet],
        })
        .catch(() => {
          // Fall back silently to screen-fill brightness boost
        });
    }
  }, [flashOn, facing, phase, streamState]);

  const handleClose = useCallback(() => {
    if (!confirmedRef.current) {
      revokeCapturedObjectUrl(capturedRef.current);
    }
    stopActiveStream();
    onClose();
  }, [onClose, revokeCapturedObjectUrl, stopActiveStream]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      if (!confirmedRef.current) {
        revokeCapturedObjectUrl(capturedRef.current);
      }
      stopActiveStream();
    };
  }, [revokeCapturedObjectUrl, stopActiveStream]);

  useEffect(() => {
    if (phase !== 'camera') {
      stopActiveStream();
      return;
    }

    let cancelled = false;
    stopActiveStream();
    const seq = requestSeqRef.current;
    const wantsAudio = captureMode === 'video';

    setStreamState('loading');
    setCameraError(null);
    setHasAudio(false);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        classifyCameraError({
          name: 'UnsupportedError',
          message: 'navigator.mediaDevices.getUserMedia is unavailable in this context.',
        })
      );
      setStreamState('error');
      return;
    }

    const startCamera = async () => {
      try {
        const { stream, audioEnabled } = await acquireCameraStream(
          (constraints) => navigator.mediaDevices.getUserMedia(constraints),
          facing,
          wantsAudio
        );

        if (cancelled || seq !== requestSeqRef.current) {
          stopMediaStream(stream);
          return;
        }

        streamRef.current = stream;
        setHasAudio(audioEnabled);
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {
            // Silent autoplay fallback once metadata is attached
          });
        }

        if (!cancelled && seq === requestSeqRef.current) {
          setStreamState('live');
        }
      } catch (err) {
        if (cancelled || seq !== requestSeqRef.current) return;
        setCameraError(classifyCameraError(err));
        setStreamState('error');
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopActiveStream();
    };
  }, [phase, facing, captureMode, retryNonce, stopActiveStream]);

  const snapPhotoNow = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;

    setFlashKey((k) => k + 1);
    const media = await captureVideoFrameToMedia(video, facing, {
      filterCss: getCameraFilterCss(activeFilterRef.current),
      brightnessBoost: flashOn,
      quality: 0.9,
      filenamePrefix: isMerishot ? 'merishot' : 'meriarc',
    });
    if (!media) return;

    stopActiveStream();
    setCaptured({
      blob: media.blob,
      file: media.file,
      dataUrl: media.dataUrl,
      mediaType: 'image',
      filter: activeFilterRef.current,
      isObjectUrl: false,
    });
    setPhase('review');
  }, [facing, flashOn, isMerishot, stopActiveStream]);

  const startRecordingNow = useCallback(async () => {
    const baseStream = streamRef.current;
    if (!baseStream || mediaRecorderRef.current || typeof MediaRecorder === 'undefined') return;

    // Request microphone only when actually starting recording if Photo mode stream is video-only.
    let recordStream: MediaStream = baseStream;
    if (
      baseStream.getAudioTracks().length === 0 &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    ) {
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (streamRef.current !== baseStream) {
          stopMediaStream(micStream);
          return;
        }
        micStreamRef.current = micStream;
        recordStream = new MediaStream([
          ...baseStream.getVideoTracks(),
          ...micStream.getAudioTracks(),
        ]);
        setHasAudio(true);
      } catch {
        setHasAudio(false);
      }
    }

    if (streamRef.current !== baseStream || mediaRecorderRef.current) return;

    const mimeType = pickSupportedVideoMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(recordStream, { mimeType })
        : new MediaRecorder(recordStream);
    } catch {
      return;
    }

    discardRecordingRef.current = false;
    recordedChunksRef.current = [];
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      clearRecordingTimer();
      setIsRecording(false);
      mediaRecorderRef.current = null;

      if (discardRecordingRef.current) {
        recordedChunksRef.current = [];
        return;
      }

      const chunks = recordedChunksRef.current;
      recordedChunksRef.current = [];
      if (chunks.length === 0) return;

      const blobType = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: blobType });
      const file = createMediaFileFromBlob(blob, 'video', isMerishot ? 'merishot' : 'meriarc');
      const objectUrl = URL.createObjectURL(blob);

      stopActiveStream();
      setCaptured({
        blob,
        file,
        dataUrl: objectUrl,
        mediaType: 'video',
        filter: activeFilterRef.current,
        isObjectUrl: true,
      });
      setPhase('review');
    };

    try {
      recorder.start(250);
    } catch {
      mediaRecorderRef.current = null;
      return;
    }

    setRecordingSeconds(0);
    setIsRecording(true);
    const startedAt = Date.now();
    clearRecordingTimer();
    recordIntervalRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRecordingSeconds(elapsed);
      if (elapsed >= MAX_RECORDING_SECONDS) {
        stopRecorder(false);
      }
    }, 250);
  }, [clearRecordingTimer, isMerishot, stopActiveStream, stopRecorder]);

  const runWithCountdown = useCallback(
    (action: () => void) => {
      if (timerOption === 0) {
        action();
        return;
      }

      clearCountdown();
      let remaining: number = timerOption;
      setCountdown(remaining);

      const tick = () => {
        remaining -= 1;
        if (remaining <= 0) {
          setCountdown(null);
          countdownTimerRef.current = null;
          action();
          return;
        }
        setCountdown(remaining);
        countdownTimerRef.current = window.setTimeout(tick, 1000);
      };

      countdownTimerRef.current = window.setTimeout(tick, 1000);
    },
    [clearCountdown, timerOption]
  );

  const handleShutterPointerDown = () => {
    if (streamState !== 'live' || countdown !== null) return;
    holdStartedRecordingRef.current = false;

    if (captureMode === 'photo' && !isRecording) {
      clearHoldTimer();
      holdTimerRef.current = window.setTimeout(() => {
        holdStartedRecordingRef.current = true;
        void startRecordingNow();
      }, HOLD_TO_RECORD_MS);
    }
  };

  const handleShutterPointerUp = () => {
    clearHoldTimer();
    if (holdStartedRecordingRef.current && isRecording) {
      holdStartedRecordingRef.current = false;
      stopRecorder(false);
    }
  };

  const handleShutterPointerLeave = () => {
    clearHoldTimer();
    if (holdStartedRecordingRef.current && isRecording) {
      holdStartedRecordingRef.current = false;
      stopRecorder(false);
    }
  };

  const handleShutterClick = () => {
    if (streamState !== 'live') return;

    if (countdown !== null) {
      clearCountdown();
      return;
    }

    if (holdStartedRecordingRef.current) {
      holdStartedRecordingRef.current = false;
      return;
    }

    if (isRecording) {
      stopRecorder(false);
      return;
    }

    if (captureMode === 'video') {
      runWithCountdown(() => {
        void startRecordingNow();
      });
    } else {
      runWithCountdown(() => {
        void snapPhotoNow();
      });
    }
  };

  const handleModeChange = (nextMode: CameraCaptureMode) => {
    if (isRecording || nextMode === captureMode) return;
    stopActiveStream();
    setCaptureMode(nextMode);
  };

  const handleFlipCamera = () => {
    if (isRecording) return;
    stopActiveStream();
    setFacing((prev) => toggleCameraFacing(prev));
    setFlipSpin(true);
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
    }
    flipTimerRef.current = window.setTimeout(() => setFlipSpin(false), 320);
  };

  const handleGalleryTrigger = () => {
    fileInputRef.current?.click();
  };

  const handleNativeCameraTrigger = () => {
    nativeCameraInputRef.current?.click();
  };

  const handleGalleryChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    revokeCapturedObjectUrl(capturedRef.current);
    stopActiveStream();

    if (file.type.startsWith('video/')) {
      const objectUrl = URL.createObjectURL(file);
      setCaptured({
        blob: file,
        file,
        dataUrl: objectUrl,
        mediaType: 'video',
        filter: activeFilter,
        isObjectUrl: true,
      });
      setCameraError(null);
      setPhase('review');
      return;
    }

    const dataUrl = await readImageFileAsDataUrl(file);
    if (!dataUrl) return;

    setCaptured({
      blob: file,
      file,
      dataUrl,
      mediaType: 'image',
      filter: activeFilter,
      isObjectUrl: false,
    });
    setCameraError(null);
    setPhase('review');
  };

  const handleRetake = () => {
    revokeCapturedObjectUrl(capturedRef.current);
    setCaptured(null);
    setRecordingSeconds(0);
    setPhase('camera');
    setRetryNonce((n) => n + 1);
  };

  const handleRetryCamera = () => {
    setCameraError(null);
    setPhase('camera');
    setRetryNonce((n) => n + 1);
  };

  const handleSubmit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!captured) return;
    confirmedRef.current = true;
    stopActiveStream();
    onConfirm({
      blob: captured.blob,
      file: captured.file,
      dataUrl: captured.dataUrl,
      mediaType: captured.mediaType,
      caption: caption.trim(),
      filter: captured.filter,
      facing,
      saveToHighlights,
    });
  };

  const dialogLabel = isMerishot
    ? `Merishot camera${roomName ? ` for ${roomName}` : ''}`
    : 'Meriarc camera';

  const previewFilterCss =
    captured?.mediaType === 'video' ? getCameraFilterCss(captured.filter) : 'none';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      data-keep-dark="true"
      onClick={handleClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/90 p-0 backdrop-blur-2xl sm:p-5"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`mrdn-modal-in relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border-0 bg-[#111318] antialiased shadow-[0_32px_108px_-12px_rgba(0,0,0,0.96)] sm:h-[min(88dvh,720px)] sm:max-w-[436px] sm:rounded-[28px] sm:border sm:border-t-white/[0.18] ${
          isMerishot ? 'sm:border-cyan-300/25' : 'sm:border-white/[0.14]'
        }`}
      >
        {/* Hidden gallery picker (secondary fallback for photo or video) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleGalleryChange}
          className="hidden"
          aria-label="Choose photo or video file"
        />

        {/* Hidden native device camera capture fallback (mobile Chrome/Safari) */}
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleGalleryChange}
          className="hidden"
          aria-label="Open device camera"
        />

        {/* Live Viewfinder Video Surface */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          data-facing={facing}
          data-mirrored={isMirrored ? 'true' : 'false'}
          data-filter={activeFilter}
          style={{ filter: liveFilterCss }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isMirrored ? 'scale-x-[-1]' : ''
          } ${phase === 'camera' && streamState === 'live' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        />

        {/* Captured Photo / Video Review Surface */}
        {phase === 'review' && captured && (
          captured.mediaType === 'video' ? (
            <video
              src={captured.dataUrl}
              autoPlay
              loop
              playsInline
              style={{ filter: previewFilterCss }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <img
              src={captured.dataUrl}
              alt={isMerishot ? 'Captured Merishot preview' : 'Captured Meriarc preview'}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )
        )}

        {/* Ambient backdrop tint for loading/error surfaces */}
        {phase === 'camera' && streamState !== 'live' && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              isMerishot
                ? 'bg-[radial-gradient(circle_at_50%_38%,rgba(34,211,238,0.14),rgba(17,19,24,0.96)_62%)]'
                : 'bg-[radial-gradient(circle_at_50%_38%,rgba(99,102,241,0.16),rgba(17,19,24,0.96)_62%)]'
            }`}
          />
        )}

        {/* Subtle fill-light ring overlay when Flash toggle is active on live preview */}
        {phase === 'camera' && streamState === 'live' && flashOn && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 border-[6px] border-amber-50/45 shadow-[inset_0_0_52px_rgba(255,251,235,0.28)]"
          />
        )}

        {/* Subtle shutter flash overlay (opacity-only GPU animation) */}
        {flashKey > 0 && (
          <div
            key={flashKey}
            aria-hidden="true"
            className="mrdn-shutter-flash pointer-events-none absolute inset-0 z-30 bg-white"
          />
        )}

        {/* Top & Bottom Edge Scrims for Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-56 bg-gradient-to-t from-black/92 via-black/52 to-transparent"
        />

        {/* Delicate viewfinder corner brackets during active live preview */}
        {phase === 'camera' && streamState === 'live' && !isRecording && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-6 top-20 bottom-44 z-10">
            <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-xl border-l border-t border-white/30" />
            <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-xl border-r border-t border-white/30" />
            <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-xl border-b border-l border-white/30" />
            <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-xl border-b border-r border-white/30" />
          </div>
        )}

        {/* Floating Top Bar */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-[calc(0.9rem+env(safe-area-inset-top))] sm:pt-4">
          {isRecording ? (
            <div className="flex items-center gap-2 rounded-full border border-rose-400/40 bg-black/65 px-3 py-1.5 backdrop-blur-md">
              <span className="mrdn-live-dot h-2 w-2 rounded-full bg-rose-500" />
              <span className="font-mono text-[11px] font-semibold tracking-wider text-white">
                REC
              </span>
              <span className="font-mono text-[11px] tabular-nums text-white/85">
                {formatRecordingDuration(recordingSeconds)}
              </span>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2 rounded-full border border-white/[0.12] bg-black/50 px-3 py-1.5 backdrop-blur-md">
              {isMerishot ? (
                <Aperture className="h-3.5 w-3.5 shrink-0 text-[#22d3ee]" />
              ) : (
                <Orbit className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
              )}
              <span className="truncate text-[12px] font-semibold tracking-tight text-white/95">
                {isMerishot ? 'Merishot' : 'Meriarc'}
              </span>
              {!hasAudio &&
                (captureMode === 'video' || isRecording) &&
                phase === 'camera' &&
                streamState === 'live' && (
                  <MicOff
                    className="h-3 w-3 shrink-0 text-amber-300/90"
                    aria-label="Microphone unavailable"
                  />
                )}
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            {phase === 'camera' && (
              <>
                <button
                  type="button"
                  onClick={() => setFlashOn((prev) => !prev)}
                  disabled={isRecording}
                  aria-label={flashOn ? 'Turn flash off' : 'Turn flash on'}
                  aria-pressed={flashOn}
                  title={flashOn ? 'Flash On' : 'Flash Off'}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 disabled:opacity-45 ${
                    flashOn
                      ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
                      : 'border-white/[0.14] bg-black/55 text-white/80 hover:bg-black/80 hover:text-white'
                  }`}
                >
                  {flashOn ? <Zap className="h-4 w-4" /> : <ZapOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setTimerOption((prev) => cycleCameraTimer(prev))}
                  disabled={isRecording}
                  aria-label={`Countdown timer: ${timerOption === 0 ? 'off' : `${timerOption} seconds`}`}
                  title={timerOption === 0 ? 'Timer Off' : `Timer ${timerOption}s`}
                  className={`flex h-9 items-center justify-center gap-1 rounded-full border px-2.5 backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 disabled:opacity-45 ${
                    timerOption > 0
                      ? 'border-cyan-300/55 bg-cyan-400/20 text-cyan-100'
                      : 'border-white/[0.14] bg-black/55 text-white/80 hover:bg-black/80 hover:text-white'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {timerOption > 0 && (
                    <span className="font-mono text-[10.5px] font-semibold tabular-nums">
                      {timerOption}s
                    </span>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close camera"
              title="Close camera"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white/90 backdrop-blur-md transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-black/80 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Center States: Countdown / Loading / Error Fallback / Live Caption Overlay */}
        <div className="relative z-20 flex flex-1 flex-col items-center justify-center px-6 text-center">
          {countdown !== null && (
            <div
              key={countdown}
              aria-live="assertive"
              className="mrdn-countdown-pop flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-black/45 font-mono text-5xl font-semibold tabular-nums text-white shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur-md"
            >
              {countdown}
            </div>
          )}

          {phase === 'camera' && streamState === 'loading' && countdown === null && (
            <div className="flex flex-col items-center gap-3">
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] backdrop-blur-md ${
                  isMerishot ? 'text-[#22d3ee]' : 'text-white/90'
                }`}
              >
                <Loader2 className="h-5 w-5 animate-spin" />
              </span>
              <p className="font-mono text-[11px] tracking-tight text-white/60">
                Starting camera...
              </p>
            </div>
          )}

          {phase === 'camera' && streamState === 'error' && (
            <div className="mrdn-modal-in flex w-full max-w-[324px] flex-col items-center gap-3.5 rounded-3xl border border-white/[0.14] bg-[#1c202a]/92 p-6 shadow-[0_24px_72px_-16px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.12] bg-[#252a36] text-[#f8fafc]">
                <CameraOff className="h-5 w-5" />
              </span>
              <div className="space-y-1.5">
                <h2 className="text-[14.5px] font-semibold leading-snug tracking-tight text-[#f8fafc]">
                  {cameraError?.headline ?? 'Camera unavailable — upload media instead'}
                </h2>
                {cameraError?.detail && (
                  <p className="text-[12px] leading-relaxed text-[#b6c0d0]">
                    {cameraError.detail}
                  </p>
                )}
                {cameraError?.errorName && (
                  <p
                    data-testid="camera-error-details"
                    className="break-words rounded-xl border border-white/[0.10] bg-[#252a36]/85 px-2.5 py-1.5 font-mono text-[10.5px] leading-snug text-[#b6c0d0]"
                  >
                    {cameraError.errorName}
                    {cameraError.errorMessage ? ` — ${cameraError.errorMessage}` : ''}
                  </p>
                )}
              </div>

              <div className="mt-1 flex w-full flex-col gap-2">
                <button
                  type="button"
                  onClick={handleRetryCamera}
                  className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold tracking-tight transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                    isMerishot
                      ? 'bg-[#22d3ee] text-[#111318] hover:bg-cyan-300'
                      : 'bg-white text-[#111318] hover:bg-zinc-200'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeCameraTrigger}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.18] bg-[#252a36] text-[12px] font-semibold text-[#f8fafc] transition-[transform,background-color,color] duration-150 hover:bg-[#303748] active:scale-[0.97]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Open Device Camera</span>
                </button>
                <button
                  type="button"
                  onClick={handleGalleryTrigger}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] text-[12px] font-medium text-[#b6c0d0] transition-[transform,background-color,color] duration-150 hover:bg-white/[0.12] hover:text-[#f8fafc] active:scale-[0.97]"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Choose Photo or Video</span>
                </button>
              </div>
            </div>
          )}

          {/* Live Caption Overlay Preview on captured frame */}
          {phase === 'review' && caption.trim() && (
            <div className="pointer-events-none max-w-[88%] rounded-2xl border border-white/[0.16] bg-black/50 px-4 py-2.5 text-center shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-md">
              <p className="break-words text-[15px] font-medium leading-snug tracking-tight text-white">
                {caption.trim()}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Overlay Controls */}
        {phase === 'camera' ? (
          <div className="relative z-20 flex flex-col gap-3 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:pb-5">
            {/* Quick Filter Pills */}
            {streamState === 'live' && (
              <div
                role="group"
                aria-label="Camera filters"
                className="no-scrollbar flex items-center justify-center gap-1.5 overflow-x-auto py-0.5"
              >
                {CAMERA_FILTERS.map((preset) => {
                  const selected = activeFilter === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setActiveFilter(preset.id)}
                      aria-pressed={selected}
                      className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium tracking-tight backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                        selected
                          ? isMerishot
                            ? 'border-cyan-300/65 bg-cyan-400/20 text-white'
                            : 'border-white/70 bg-white text-[#050508]'
                          : 'border-white/[0.12] bg-black/45 text-white/75 hover:border-white/[0.26] hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Photo / Video Mode Switcher */}
            {!isRecording && (
              <div className="flex justify-center">
                <div
                  role="tablist"
                  aria-label="Capture mode"
                  className="inline-flex items-center rounded-full border border-white/[0.12] bg-black/55 p-0.5 backdrop-blur-md"
                >
                  {(['photo', 'video'] as const).map((m) => {
                    const active = captureMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleModeChange(m)}
                        className={`rounded-full px-3.5 py-1 text-[11px] font-semibold capitalize tracking-tight transition-[background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          active
                            ? 'bg-white text-[#050508]'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shutter Row: Gallery fallback (left) · Shutter (center) · Flip (right) */}
            <div className="flex items-center justify-between px-4 pt-0.5">
              <button
                type="button"
                onClick={handleGalleryTrigger}
                disabled={isRecording}
                aria-label="Upload from gallery"
                title="Upload from gallery"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white/85 backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/[0.28] hover:bg-black/75 hover:text-white active:scale-95 disabled:opacity-40"
              >
                <ImageIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onPointerDown={handleShutterPointerDown}
                onPointerUp={handleShutterPointerUp}
                onPointerCancel={handleShutterPointerLeave}
                onPointerLeave={handleShutterPointerLeave}
                onClick={handleShutterClick}
                disabled={streamState !== 'live'}
                aria-label={
                  countdown !== null
                    ? 'Cancel countdown'
                    : isRecording
                      ? 'Stop recording'
                      : captureMode === 'video'
                        ? 'Start recording video'
                        : 'Take photo (hold for video)'
                }
                title={
                  countdown !== null
                    ? 'Tap to cancel'
                    : isRecording
                      ? 'Stop recording'
                      : captureMode === 'video'
                        ? 'Record video'
                        : 'Tap for photo, hold for video'
                }
                className={`group flex h-[74px] w-[74px] items-center justify-center rounded-full border-[3px] p-1 backdrop-blur-md transition-[transform,opacity,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  streamState === 'live'
                    ? isRecording
                      ? 'border-rose-400 bg-rose-500/20 active:scale-95'
                      : isMerishot
                        ? 'border-[#22d3ee]/90 bg-black/25 hover:border-[#22d3ee] active:scale-95'
                        : 'border-white/95 bg-black/25 hover:border-white active:scale-95'
                    : 'cursor-not-allowed border-white/25 bg-black/20 opacity-45'
                }`}
              >
                {isRecording ? (
                  <span className="h-6 w-6 rounded-[7px] bg-rose-500 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-90" />
                ) : (
                  <span
                    className={`h-full w-full rounded-full transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      streamState === 'live'
                        ? captureMode === 'video'
                          ? 'bg-rose-500 group-active:scale-90'
                          : 'bg-white group-active:scale-90'
                        : 'bg-white/40'
                    }`}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={handleFlipCamera}
                disabled={isRecording}
                aria-label="Flip camera"
                title={facing === 'user' ? 'Switch to rear camera' : 'Switch to front camera'}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white/85 backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/[0.28] hover:bg-black/75 hover:text-white active:scale-95 disabled:opacity-40"
              >
                <SwitchCamera
                  className={`h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    flipSpin ? 'rotate-180' : 'rotate-0'
                  }`}
                />
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="relative z-20 flex flex-col gap-3 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:pb-5"
          >
            <input
              type="text"
              value={caption}
              maxLength={140}
              onChange={(event) => setCaption(event.target.value)}
              placeholder={isMerishot ? 'Add a caption overlay...' : 'Add a caption to your Meriarc...'}
              className="h-10 w-full rounded-full border border-white/[0.14] bg-black/55 px-4 text-base tracking-tight text-white/95 outline-none backdrop-blur-md transition-colors placeholder:text-white/45 focus:border-white/[0.3] md:text-[13px]"
            />

            {/* 24h Ephemeral / Save to Room Highlights toggle */}
            <div
              role="group"
              aria-label="Retention mode"
              className="grid grid-cols-2 gap-1 rounded-full border border-white/[0.12] bg-black/55 p-1 backdrop-blur-md"
            >
              <button
                type="button"
                aria-pressed={!saveToHighlights}
                onClick={() => setSaveToHighlights(false)}
                className={`h-8 rounded-full text-[11.5px] font-medium transition-colors ${
                  !saveToHighlights
                    ? 'bg-white text-[#111318]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                24h Ephemeral
              </button>
              <button
                type="button"
                aria-pressed={saveToHighlights}
                onClick={() => setSaveToHighlights(true)}
                className={`h-8 rounded-full text-[11.5px] font-medium transition-colors ${
                  saveToHighlights
                    ? 'bg-[#f59e0b] text-[#111318]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Save to Highlights
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/[0.16] bg-black/60 px-4 text-[13px] font-medium tracking-tight text-white/90 backdrop-blur-md transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/[0.26] hover:bg-black/80 active:scale-[0.97]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retake</span>
              </button>

              <button
                type="submit"
                className={`mrdn-light-sweep inline-flex h-10 flex-[1.35] items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold tracking-tight transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                  isMerishot
                    ? 'bg-[#22d3ee] text-[#050508] hover:bg-cyan-300'
                    : 'bg-white text-[#050508] hover:bg-zinc-200'
                }`}
              >
                {isMerishot ? (
                  <Aperture className="h-4 w-4" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isMerishot ? 'Send Merishot' : 'Post to Meriarc'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
