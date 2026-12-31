import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCONNECTED_SPOTIFY_STATE,
  hasActiveSpotifyTrack,
} from './spotify';
import {
  DEFAULT_SPOTIFY_STATUS,
  normalizeSpotifyMePayload,
} from '../hooks/useSpotifyStatus';

test('default Spotify state is strictly disconnected with zero tracks', () => {
  assert.equal(DISCONNECTED_SPOTIFY_STATE.isConnected, false);
  assert.equal(DISCONNECTED_SPOTIFY_STATE.displayName, null);
  assert.equal(DISCONNECTED_SPOTIFY_STATE.currentTrack, null);
  assert.equal(hasActiveSpotifyTrack(DISCONNECTED_SPOTIFY_STATE), false);
});

test('hasActiveSpotifyTrack returns false when unauthenticated or paused', () => {
  assert.equal(
    hasActiveSpotifyTrack({
      isConnected: false,
      displayName: 'User',
      shareListeningStatus: true,
      currentTrack: { title: 'Track', artist: 'Artist', isPlaying: true },
    }),
    false
  );

  assert.equal(
    hasActiveSpotifyTrack({
      isConnected: true,
      displayName: 'User',
      shareListeningStatus: true,
      currentTrack: { title: 'Track', artist: 'Artist', isPlaying: false },
    }),
    false
  );

  assert.equal(
    hasActiveSpotifyTrack({
      isConnected: true,
      displayName: 'User',
      shareListeningStatus: false,
      currentTrack: { title: 'Track', artist: 'Artist', isPlaying: true },
    }),
    false
  );
});

test('hasActiveSpotifyTrack returns true only when connected, sharing, and playing', () => {
  assert.equal(
    hasActiveSpotifyTrack({
      isConnected: true,
      displayName: 'User',
      shareListeningStatus: true,
      currentTrack: {
        title: 'Everything In Its Right Place',
        artist: 'Radiohead',
        albumArt: 'https://i.scdn.co/image/example',
        isPlaying: true,
      },
    }),
    true
  );
});

test('normalizeSpotifyMePayload handles disconnected and live track payloads safely', () => {
  assert.deepEqual(normalizeSpotifyMePayload(null), DEFAULT_SPOTIFY_STATUS);
  assert.deepEqual(normalizeSpotifyMePayload({ connected: false }), DEFAULT_SPOTIFY_STATUS);

  assert.deepEqual(
    normalizeSpotifyMePayload({
      connected: true,
      isPlaying: true,
      displayName: 'User',
      track: {
        title: 'Let Down',
        artist: 'Radiohead',
        albumArt: 'https://i.scdn.co/image/album',
      },
    }),
    {
      connected: true,
      isPlaying: true,
      displayName: 'User',
      track: {
        title: 'Let Down',
        artist: 'Radiohead',
        albumArt: 'https://i.scdn.co/image/album',
        trackUrl: undefined,
      },
    }
  );
});

test('normalizeSpotifyMePayload reads Spotify current-playing responses', () => {
  assert.deepEqual(
    normalizeSpotifyMePayload({
      connected: true,
      is_playing: true,
      item: {
        name: 'Let Down',
        artists: [{ name: 'Radiohead' }],
        album: {
          images: [{ url: 'https://i.scdn.co/image/album' }],
        },
        external_urls: { spotify: 'https://open.spotify.com/track/example' },
      },
    }),
    {
      connected: true,
      isPlaying: true,
      displayName: null,
      track: {
        title: 'Let Down',
        artist: 'Radiohead',
        albumArt: 'https://i.scdn.co/image/album',
        trackUrl: 'https://open.spotify.com/track/example',
      },
    }
  );
});

