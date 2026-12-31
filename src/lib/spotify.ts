export interface SpotifyTrack {
  title: string;
  artist: string;
  albumArt?: string | null;
  isPlaying: boolean;
  progressMs?: number;
  durationMs?: number;
  trackUrl?: string;
}

export interface SpotifyConnectionState {
  isConnected: boolean;
  displayName: string | null;
  shareListeningStatus: boolean;
  currentTrack: SpotifyTrack | null;
}

export const SPOTIFY_STORAGE_KEY = 'meridian_spotify_connection';

export const DISCONNECTED_SPOTIFY_STATE: SpotifyConnectionState = {
  isConnected: false,
  displayName: null,
  shareListeningStatus: true,
  currentTrack: null,
};

export function hasActiveSpotifyTrack(
  connection?: SpotifyConnectionState | null
): connection is SpotifyConnectionState & { currentTrack: SpotifyTrack } {
  return Boolean(
    connection &&
      connection.isConnected &&
      connection.shareListeningStatus &&
      connection.currentTrack &&
      connection.currentTrack.isPlaying &&
      connection.currentTrack.title.trim() &&
      connection.currentTrack.artist.trim()
  );
}

export function readStoredSpotifyState(): SpotifyConnectionState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DISCONNECTED_SPOTIFY_STATE;
    }
    const raw = window.localStorage.getItem(SPOTIFY_STORAGE_KEY);
    if (!raw) return DISCONNECTED_SPOTIFY_STATE;
    const parsed = JSON.parse(raw) as Partial<SpotifyConnectionState>;
    const isConnected =
      parsed.isConnected === true &&
      typeof parsed.displayName === 'string' &&
      parsed.displayName.trim().length > 0;

    if (!isConnected) {
      return DISCONNECTED_SPOTIFY_STATE;
    }

    const track =
      parsed.currentTrack &&
      parsed.currentTrack.isPlaying === true &&
      typeof parsed.currentTrack.title === 'string' &&
      parsed.currentTrack.title.trim().length > 0 &&
      typeof parsed.currentTrack.artist === 'string' &&
      parsed.currentTrack.artist.trim().length > 0
        ? {
            title: parsed.currentTrack.title.trim(),
            artist: parsed.currentTrack.artist.trim(),
            albumArt:
              typeof parsed.currentTrack.albumArt === 'string' &&
              parsed.currentTrack.albumArt.trim().length > 0
                ? parsed.currentTrack.albumArt.trim()
                : null,
            isPlaying: true,
            progressMs:
              typeof parsed.currentTrack.progressMs === 'number'
                ? parsed.currentTrack.progressMs
                : undefined,
            durationMs:
              typeof parsed.currentTrack.durationMs === 'number'
                ? parsed.currentTrack.durationMs
                : undefined,
            trackUrl:
              typeof parsed.currentTrack.trackUrl === 'string'
                ? parsed.currentTrack.trackUrl
                : undefined,
          }
        : null;

    return {
      isConnected: true,
      displayName: parsed.displayName!.trim(),
      shareListeningStatus: parsed.shareListeningStatus !== false,
      currentTrack: track,
    };
  } catch {
    return DISCONNECTED_SPOTIFY_STATE;
  }
}

export function persistSpotifyState(state: SpotifyConnectionState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!state.isConnected) {
      window.localStorage.removeItem(SPOTIFY_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(SPOTIFY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage restrictions
  }
}
