import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  completeSpotifyAuthorization,
  disconnectSpotify,
  fetchSpotifyCurrentlyPlaying,
  startSpotifyAuthorization,
} from '../lib/spotify-client';

export interface SpotifyStatusTrack {
  title: string;
  artist: string;
  albumArt?: string | null;
  trackUrl?: string;
  progressMs?: number;
  durationMs?: number;
}

export interface SpotifyStatusData {
  connected: boolean;
  isPlaying: boolean;
  track: SpotifyStatusTrack | null;
  displayName?: string | null;
}

export interface UseSpotifyStatusResult {
  data: SpotifyStatusData;
  loading: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const DEFAULT_SPOTIFY_STATUS: SpotifyStatusData = {
  connected: false,
  isPlaying: false,
  track: null,
  displayName: null,
};

function extractText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function sanitizeMs(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined;
  return Math.floor(value);
}

export function normalizeSpotifyMePayload(payload: unknown): SpotifyStatusData {
  if (!payload || typeof payload !== 'object') {
    return DEFAULT_SPOTIFY_STATUS;
  }

  const raw = payload as Record<string, unknown>;
  const connected = raw.connected === true || raw.isConnected === true;
  if (!connected) {
    return DEFAULT_SPOTIFY_STATUS;
  }

  const rawTrack =
    (raw.track && typeof raw.track === 'object' ? raw.track : null) ??
    (raw.currentTrack && typeof raw.currentTrack === 'object' ? raw.currentTrack : null) ??
    (raw.item && typeof raw.item === 'object' ? raw.item : null);

  let track: SpotifyStatusTrack | null = null;
  if (rawTrack) {
    const t = rawTrack as Record<string, unknown>;
    const title = extractText(t.title ?? t.name);
    const artist =
      extractText(t.artist) ||
      (Array.isArray(t.artists)
        ? t.artists
            .map((a) =>
              typeof a === 'string'
                ? a.trim()
                : a && typeof a === 'object'
                  ? extractText((a as Record<string, unknown>).name)
                  : ''
            )
            .filter(Boolean)
            .join(', ')
        : '');
    const albumImages =
      isRecord(t.album) && Array.isArray(t.album.images) ? t.album.images : [];
    const firstAlbumImage = albumImages.find(isRecord);
    const albumArt =
      extractText(t.albumArt ?? t.albumImageUrl ?? t.imageUrl ?? t.coverUrl) ||
      (firstAlbumImage ? extractText(firstAlbumImage.url) || null : null);
    const externalUrls = isRecord(t.external_urls) ? t.external_urls : {};
    const trackUrl =
      extractText(t.trackUrl ?? t.externalUrl ?? t.url ?? externalUrls.spotify) || undefined;

    if (title && artist) {
      const rawDuration =
        sanitizeMs(t.duration_ms) ?? sanitizeMs(t.durationMs) ?? sanitizeMs(raw.duration_ms);
      const validDuration =
        typeof rawDuration === 'number' && rawDuration > 0 ? rawDuration : undefined;
      const rawProgress =
        sanitizeMs(raw.progress_ms) ?? sanitizeMs(raw.progressMs) ?? sanitizeMs(t.progress_ms);
      const clampedProgress =
        typeof rawProgress === 'number'
          ? validDuration
            ? Math.min(rawProgress, validDuration)
            : rawProgress
          : undefined;
      track = {
        title,
        artist,
        albumArt,
        trackUrl,
        ...(typeof clampedProgress === 'number' ? { progressMs: clampedProgress } : {}),
        ...(typeof validDuration === 'number' ? { durationMs: validDuration } : {}),
      };
    }
  }

  const isPlaying = Boolean(
    track &&
      (raw.isPlaying === true ||
        raw.is_playing === true ||
        (rawTrack && (rawTrack as Record<string, unknown>).isPlaying === true))
  );

  const displayName = extractText(raw.displayName ?? raw.userName) || null;

  return {
    connected: true,
    isPlaying,
    track,
    displayName,
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface ProgressAnchor {
  trackKey: string;
  baseProgressMs: number;
  durationMs: number;
  capturedAtMs: number;
}

export function useSpotifyStatus(pollIntervalMs = 15_000): UseSpotifyStatusResult {
  const [data, setData] = useState<SpotifyStatusData>(DEFAULT_SPOTIFY_STATUS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const callbackInProgressRef = useRef(false);
  const processedCallbackUrlRef = useRef<string | null>(null);
  const requestInProgressRef = useRef(false);
  const progressAnchorRef = useRef<ProgressAnchor | null>(null);

  const fetchStatus = useCallback(async () => {
    if (requestInProgressRef.current) return;
    requestInProgressRef.current = true;
    try {
      const result = await fetchSpotifyCurrentlyPlaying();
      if (!mountedRef.current) return;
      const nextData = !result.connected
        ? DEFAULT_SPOTIFY_STATUS
        : result.payload === null
          ? { ...DEFAULT_SPOTIFY_STATUS, connected: true }
          : normalizeSpotifyMePayload({ ...result.payload, connected: true });

      if (
        nextData.isPlaying &&
        nextData.track &&
        typeof nextData.track.durationMs === 'number' &&
        nextData.track.durationMs > 0
      ) {
        progressAnchorRef.current = {
          trackKey: `${nextData.track.title}::${nextData.track.artist}`,
          baseProgressMs: Math.max(0, nextData.track.progressMs ?? 0),
          durationMs: nextData.track.durationMs,
          capturedAtMs: Date.now(),
        };
      } else {
        progressAnchorRef.current = null;
      }

      setData((current) =>
        JSON.stringify(current) === JSON.stringify(nextData) ? current : nextData
      );
      setError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      const message = getErrorMessage(err);
      setError(message);
      // Clear stale "Now Playing" state if token expired or was revoked
      if (/invalid_grant|401|unauthorized|expired/i.test(message)) {
        progressAnchorRef.current = null;
        setData(DEFAULT_SPOTIFY_STATUS);
      }
    } finally {
      requestInProgressRef.current = false;
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const connect = useCallback(async () => {
    try {
      setError(null);
      await startSpotifyAuthorization();
    } catch (err) {
      const message = getErrorMessage(err);
      if (mountedRef.current) setError(message);
      throw err;
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      progressAnchorRef.current = null;
      await disconnectSpotify();
      if (mountedRef.current) {
        setData(DEFAULT_SPOTIFY_STATUS);
        setError(null);
      }
    } catch (err) {
      if (mountedRef.current) setError(getErrorMessage(err));
    }
  }, []);

  const handleAuthorizationCallback = useCallback(
    async (url: string) => {
      let callback: URL;
      try {
        callback = new URL(url);
      } catch {
        return;
      }
      if (!callback.searchParams.has('code') && !callback.searchParams.has('error')) return;
      if (callbackInProgressRef.current || processedCallbackUrlRef.current === url) return;

      callbackInProgressRef.current = true;
      processedCallbackUrlRef.current = url;
      try {
        await completeSpotifyAuthorization(url);
        if (!Capacitor.isNativePlatform()) {
          callback.searchParams.delete('code');
          callback.searchParams.delete('state');
          callback.searchParams.delete('error');
          callback.searchParams.delete('error_description');
          window.history.replaceState(
            {},
            document.title,
            `${callback.pathname}${callback.search}${callback.hash}`
          );
        }
        await fetchStatus();
      } catch (err) {
        if (mountedRef.current) setError(getErrorMessage(err));
      } finally {
        callbackInProgressRef.current = false;
      }
    },
    [fetchStatus]
  );

  useEffect(() => {
    mountedRef.current = true;
    let timeoutId: number | undefined;
    let active = true;

    const poll = async () => {
      await fetchStatus();
      if (active && pollIntervalMs > 0) {
        timeoutId = window.setTimeout(() => void poll(), pollIntervalMs);
      }
    };
    void poll();

    return () => {
      active = false;
      mountedRef.current = false;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [fetchStatus, pollIntervalMs]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      void handleAuthorizationCallback(window.location.href);
      return;
    }

    let active = true;
    let urlListener: { remove: () => Promise<void> } | undefined;
    let stateListener: { remove: () => Promise<void> } | undefined;

    void CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      void handleAuthorizationCallback(url);
    })
      .then((listener) => {
        if (active) {
          urlListener = listener;
        } else {
          void listener.remove();
        }
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      });
    void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) void fetchStatus();
    })
      .then((listener) => {
        if (active) {
          stateListener = listener;
        } else {
          void listener.remove();
        }
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      });
    void CapacitorApp.getLaunchUrl()
      .then((launch) => {
        if (active && launch?.url) void handleAuthorizationCallback(launch.url);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      });

    return () => {
      active = false;
      void urlListener?.remove();
      void stateListener?.remove();
    };
  }, [fetchStatus, handleAuthorizationCallback]);

  // Drift-free 1-second progress ticker anchored to server poll timestamp
  const activeTrackKey =
    data.isPlaying && data.track ? `${data.track.title}::${data.track.artist}` : '';
  const activeDurationMs =
    data.isPlaying && data.track && typeof data.track.durationMs === 'number' && data.track.durationMs > 0
      ? data.track.durationMs
      : 0;

  useEffect(() => {
    if (!activeTrackKey || activeDurationMs <= 0) return;

    const id = window.setInterval(() => {
      const anchor = progressAnchorRef.current;
      if (!anchor || anchor.trackKey !== activeTrackKey) return;
      const elapsed = Math.max(0, Date.now() - anchor.capturedAtMs);
      const nextProgress = Math.min(anchor.baseProgressMs + elapsed, anchor.durationMs);
      setData((current) => {
        if (
          !current.isPlaying ||
          !current.track ||
          typeof current.track.durationMs !== 'number' ||
          current.track.durationMs <= 0
        ) {
          return current;
        }
        const curProgress = current.track.progressMs ?? 0;
        if (Math.floor(curProgress / 1000) === Math.floor(nextProgress / 1000)) {
          return current;
        }
        return {
          ...current,
          track: { ...current.track, progressMs: nextProgress },
        };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [activeTrackKey, activeDurationMs]);

  return {
    data,
    loading,
    error,
    connect,
    disconnect,
    refresh: fetchStatus,
  };
}

export default useSpotifyStatus;
