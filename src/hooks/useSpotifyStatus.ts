import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpotifyStatusTrack {
  title: string;
  artist: string;
  albumArt?: string | null;
  trackUrl?: string;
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
    (raw.currentTrack && typeof raw.currentTrack === 'object' ? raw.currentTrack : null);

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
    const albumArt =
      extractText(t.albumArt ?? t.albumImageUrl ?? t.imageUrl ?? t.coverUrl) || null;
    const trackUrl = extractText(t.trackUrl ?? t.externalUrl ?? t.url) || undefined;

    if (title && artist) {
      track = { title, artist, albumArt, trackUrl };
    }
  }

  const isPlaying = Boolean(
    track &&
      (raw.isPlaying === true ||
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

export function useSpotifyStatus(pollIntervalMs = 5000): UseSpotifyStatusResult {
  const [data, setData] = useState<SpotifyStatusData>(DEFAULT_SPOTIFY_STATUS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/spotify/me', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (!mountedRef.current) return;

      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.toLowerCase().includes('application/json')) {
        setData(DEFAULT_SPOTIFY_STATUS);
        setError(null);
        return;
      }

      const json: unknown = await response.json();
      if (!mountedRef.current) return;
      setData(normalizeSpotifyMePayload(json));
      setError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      setData(DEFAULT_SPOTIFY_STATUS);
      setError(err instanceof Error ? err.message : 'Unable to reach Spotify status');
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      await fetch('/api/spotify/disconnect', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Ignore network errors when clearing client state
    } finally {
      if (mountedRef.current) {
        setData(DEFAULT_SPOTIFY_STATUS);
        setError(null);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchStatus();

    if (pollIntervalMs <= 0) {
      return () => {
        mountedRef.current = false;
      };
    }

    const intervalId = window.setInterval(() => {
      void fetchStatus();
    }, pollIntervalMs);

    return () => {
      mountedRef.current = false;
      window.clearInterval(intervalId);
    };
  }, [fetchStatus, pollIntervalMs]);

  return {
    data,
    loading,
    error,
    disconnect,
    refresh: fetchStatus,
  };
}

export default useSpotifyStatus;
