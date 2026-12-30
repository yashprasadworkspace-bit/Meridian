export type CameraFacingMode = 'user' | 'environment';
export type CameraCaptureMode = 'photo' | 'video';
export type CameraTimerOption = 0 | 3 | 5;
export type CameraFilterId = 'normal' | 'warm' | 'cool' | 'bw' | 'vivid';

export interface CameraFilterPreset {
  id: CameraFilterId;
  label: string;
  cssFilter: string;
}

export const CAMERA_FILTERS: readonly CameraFilterPreset[] = [
  { id: 'normal', label: 'Normal', cssFilter: 'none' },
  { id: 'warm', label: 'Warm', cssFilter: 'sepia(0.26) saturate(1.22) contrast(1.04) brightness(1.04)' },
  { id: 'cool', label: 'Cool', cssFilter: 'hue-rotate(14deg) saturate(1.1) brightness(1.03) contrast(1.05)' },
  { id: 'bw', label: 'B&W', cssFilter: 'grayscale(1) contrast(1.14) brightness(1.02)' },
  { id: 'vivid', label: 'Vivid', cssFilter: 'saturate(1.42) contrast(1.1) brightness(1.03)' },
] as const;

export function getCameraFilterCss(filterId: CameraFilterId | string | undefined): string {
  if (!filterId || filterId === 'normal') return 'none';
  const match = CAMERA_FILTERS.find((f) => f.id === filterId);
  return match ? match.cssFilter : 'none';
}

export function combineFilterWithBrightness(baseCssFilter: string, boost: boolean): string {
  const parts: string[] = [];
  if (baseCssFilter && baseCssFilter !== 'none') parts.push(baseCssFilter);
  if (boost) parts.push('brightness(1.14)');
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function cycleCameraTimer(current: CameraTimerOption): CameraTimerOption {
  if (current === 0) return 3;
  if (current === 3) return 5;
  return 0;
}

export function formatRecordingDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function pickSupportedVideoMimeType(
  isSupported?: (mimeType: string) => boolean
): string {
  const check =
    isSupported ??
    ((mime: string) =>
      typeof MediaRecorder !== 'undefined' &&
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(mime));

  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];

  for (const mime of candidates) {
    try {
      if (check(mime)) return mime;
    } catch {
      // Ignore browser-specific MIME probe errors
    }
  }
  return '';
}

export function createMediaFileFromBlob(
  blob: Blob,
  mediaType: 'image' | 'video',
  prefix = 'meridian'
): File {
  const stamp = Date.now();
  const isVideo = mediaType === 'video';
  const ext = isVideo
    ? blob.type.includes('mp4')
      ? 'mp4'
      : 'webm'
    : blob.type.includes('png')
      ? 'png'
      : 'jpg';
  const fallbackMime = isVideo ? 'video/webm' : 'image/jpeg';
  return new File([blob], `${prefix}-${stamp}.${ext}`, {
    type: blob.type || fallbackMime,
  });
}

export interface MediaTrackLike {
  stop: () => void;
  readyState?: string;
}

export interface MediaStreamLike {
  getTracks: () => MediaTrackLike[];
}

export interface CaptureFrameMetrics {
  sourceX: number;
  sourceY: number;
  sourceWidth: number;
  sourceHeight: number;
  destWidth: number;
  destHeight: number;
}

export type CameraErrorKind = 'denied' | 'not-found' | 'busy' | 'unsupported' | 'unknown';

export interface CameraErrorInfo {
  kind: CameraErrorKind;
  headline: string;
  detail: string;
  errorName: string;
  errorMessage: string;
}

export function toggleCameraFacing(current: CameraFacingMode): CameraFacingMode {
  return current === 'user' ? 'environment' : 'user';
}

export function shouldMirrorCamera(facing: CameraFacingMode): boolean {
  return facing === 'user';
}

export function stopMediaStream(stream: MediaStreamLike | null | undefined): number {
  if (!stream) return 0;
  let stopped = 0;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
      stopped += 1;
    } catch {
      // Ignore already-terminated hardware tracks during teardown
    }
  }
  return stopped;
}

export function isConstraintOrNotFoundError(error: unknown): boolean {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name ?? '')
      : '';
  return (
    name === 'OverconstrainedError' ||
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError'
  );
}

export function extractCameraErrorDetails(error: unknown): {
  errorName: string;
  errorMessage: string;
} {
  if (error && typeof error === 'object') {
    const rawName = 'name' in error ? String((error as { name?: unknown }).name ?? '').trim() : '';
    const rawMessage =
      'message' in error ? String((error as { message?: unknown }).message ?? '').trim() : '';
    return {
      errorName: rawName || 'Error',
      errorMessage: rawMessage,
    };
  }
  if (typeof error === 'string' && error.trim()) {
    return { errorName: 'Error', errorMessage: error.trim() };
  }
  return { errorName: 'UnknownError', errorMessage: '' };
}

export interface AcquireCameraResult<TStream extends MediaStreamLike> {
  stream: TStream;
  audioEnabled: boolean;
  usedFallbackConstraint: boolean;
}

/**
 * Acquires a camera stream reliably across desktop webcams and mobile browsers:
 * - Photo mode (`wantsAudio: false`) strictly requests `{ video: { facingMode }, audio: false }`
 *   so a blocked/missing mic never breaks camera startup.
 * - Retries with `{ video: true }` on `OverconstrainedError` or `NotFoundError`.
 * - Video mode (`wantsAudio: true`) tries audio first, then retries video-only if mic fails.
 */
export async function acquireCameraStream<TStream extends MediaStreamLike>(
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<TStream>,
  facing: CameraFacingMode,
  wantsAudio: boolean
): Promise<AcquireCameraResult<TStream>> {
  const tryVideoFallback = async (
    firstError: unknown
  ): Promise<AcquireCameraResult<TStream>> => {
    // 1. Try unconstrained video-only `{ video: true }` if facingMode failed.
    if (isConstraintOrNotFoundError(firstError)) {
      const fallbackStream = await getUserMedia({ video: true });
      return { stream: fallbackStream, audioEnabled: false, usedFallbackConstraint: true };
    }
    throw firstError;
  };

  if (!wantsAudio) {
    try {
      const stream = await getUserMedia({
        video: { facingMode: facing },
        audio: false,
      });
      return { stream, audioEnabled: false, usedFallbackConstraint: false };
    } catch (err) {
      return tryVideoFallback(err);
    }
  }

  // Video mode: request camera + mic first
  try {
    const stream = await getUserMedia({
      video: { facingMode: facing },
      audio: true,
    });
    return {
      stream,
      audioEnabled: true,
      usedFallbackConstraint: false,
    };
  } catch (err) {
    // Retry unconstrained video + audio when facingMode isn't matched
    if (isConstraintOrNotFoundError(err)) {
      try {
        const fallbackAvStream = await getUserMedia({ video: true, audio: true });
        return {
          stream: fallbackAvStream,
          audioEnabled: true,
          usedFallbackConstraint: true,
        };
      } catch {
        // Fall through to video-only retries below
      }
    }

    // Retry video-only with facingMode so missing/blocked mic never breaks video capture
    try {
      const videoOnlyStream = await getUserMedia({
        video: { facingMode: facing },
        audio: false,
      });
      return {
        stream: videoOnlyStream,
        audioEnabled: false,
        usedFallbackConstraint: false,
      };
    } catch (videoErr) {
      if (isConstraintOrNotFoundError(videoErr)) {
        const fallbackVideoOnly = await getUserMedia({ video: true });
        return {
          stream: fallbackVideoOnly,
          audioEnabled: false,
          usedFallbackConstraint: true,
        };
      }
      throw videoErr;
    }
  }
}

export function classifyCameraError(error: unknown): CameraErrorInfo {
  const { errorName, errorMessage } = extractCameraErrorDetails(error);
  const headline = 'Camera unavailable — upload media instead';

  if (
    errorName === 'NotAllowedError' ||
    errorName === 'PermissionDeniedError' ||
    errorName === 'SecurityError'
  ) {
    return {
      kind: 'denied',
      headline,
      detail: 'Camera access was denied in your browser settings. Allow access and try again.',
      errorName,
      errorMessage,
    };
  }

  if (
    errorName === 'NotFoundError' ||
    errorName === 'DevicesNotFoundError' ||
    errorName === 'OverconstrainedError'
  ) {
    return {
      kind: 'not-found',
      headline,
      detail: 'No compatible camera was detected on this device.',
      errorName,
      errorMessage,
    };
  }

  if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
    return {
      kind: 'busy',
      headline,
      detail: 'Your camera is currently in use by another app.',
      errorName,
      errorMessage,
    };
  }

  if (errorName === 'UnsupportedError') {
    return {
      kind: 'unsupported',
      headline,
      detail: 'This browser does not support live camera capture.',
      errorName,
      errorMessage,
    };
  }

  return {
    kind: 'unknown',
    headline,
    detail: 'Allow camera access or pick an existing photo or video from your device.',
    errorName,
    errorMessage,
  };
}

/**
 * Computes source crop and clamped output dimensions for drawing a video frame
 * onto an offscreen canvas without distortion, capping the longest side to maxEdge.
 */
export function computeCaptureFrame(
  videoWidth: number,
  videoHeight: number,
  maxEdge = 1600
): CaptureFrameMetrics | null {
  if (!Number.isFinite(videoWidth) || !Number.isFinite(videoHeight) || videoWidth <= 0 || videoHeight <= 0) {
    return null;
  }

  const safeMax = Math.max(320, maxEdge);
  const scale = Math.min(1, safeMax / Math.max(videoWidth, videoHeight));

  return {
    sourceX: 0,
    sourceY: 0,
    sourceWidth: Math.round(videoWidth),
    sourceHeight: Math.round(videoHeight),
    destWidth: Math.max(1, Math.round(videoWidth * scale)),
    destHeight: Math.max(1, Math.round(videoHeight * scale)),
  };
}

export interface CapturePhotoOptions {
  filterCss?: string;
  brightnessBoost?: boolean;
  quality?: number;
  maxEdge?: number;
  filenamePrefix?: string;
}

export interface CapturedPhotoMedia {
  blob: Blob;
  file: File;
  dataUrl: string;
}

function drawVideoToCanvas(
  video: HTMLVideoElement,
  facing: CameraFacingMode,
  filterCss: string,
  brightnessBoost: boolean,
  maxEdge: number
): HTMLCanvasElement | null {
  const frame = computeCaptureFrame(video.videoWidth, video.videoHeight, maxEdge);
  if (!frame) return null;

  const canvas = document.createElement('canvas');
  canvas.width = frame.destWidth;
  canvas.height = frame.destHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const resolvedFilter = combineFilterWithBrightness(filterCss, brightnessBoost);
  if ('filter' in ctx) {
    ctx.filter = resolvedFilter;
  }

  if (shouldMirrorCamera(facing)) {
    ctx.translate(frame.destWidth, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(
    video,
    frame.sourceX,
    frame.sourceY,
    frame.sourceWidth,
    frame.sourceHeight,
    0,
    0,
    frame.destWidth,
    frame.destHeight
  );

  return canvas;
}

/**
 * Captures the current video element frame into a JPEG data URL,
 * horizontally mirroring front-facing ('user') shots and baking the active CSS filter.
 */
export function captureVideoFrameToDataUrl(
  video: HTMLVideoElement,
  facing: CameraFacingMode,
  quality = 0.9,
  maxEdge = 1600,
  filterCss = 'none',
  brightnessBoost = false
): string | null {
  const canvas = drawVideoToCanvas(video, facing, filterCss, brightnessBoost, maxEdge);
  if (!canvas) return null;
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Captures the current video element frame with active filter baked in, returning
 * a ready-to-upload Blob, File, and JPEG dataUrl for instant preview/state updates.
 */
export async function captureVideoFrameToMedia(
  video: HTMLVideoElement,
  facing: CameraFacingMode,
  options: CapturePhotoOptions = {}
): Promise<CapturedPhotoMedia | null> {
  const {
    filterCss = 'none',
    brightnessBoost = false,
    quality = 0.9,
    maxEdge = 1600,
    filenamePrefix = 'meridian-shot',
  } = options;

  const canvas = drawVideoToCanvas(video, facing, filterCss, brightnessBoost, maxEdge);
  if (!canvas) return null;

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/jpeg', quality);
  });

  if (!blob) return null;
  const file = createMediaFileFromBlob(blob, 'image', filenamePrefix);
  return { blob, file, dataUrl };
}

/**
 * Converts a picked image File into a data URL for uniform preview, capture, and state handling.
 */
export function readImageFileAsDataUrl(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
