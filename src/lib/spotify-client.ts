import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';

const CLIENT_ID = import.meta.env?.VITE_SPOTIFY_CLIENT_ID?.trim() ?? '';
const ANDROID_REDIRECT_URI = 'com.yashprasad.meridian://callback';
const TOKEN_STORAGE_KEY = 'meridian_spotify_oauth_tokens';
const PENDING_STORAGE_KEY = 'meridian_spotify_oauth_pending';
const PENDING_MAX_AGE_MS = 10 * 60 * 1000;

interface SpotifyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface PendingSpotifyAuth {
  codeVerifier: string;
  redirectUri: string;
  state: string;
  createdAt: number;
}

type PlaybackResult =
  | { connected: false }
  | { connected: true; payload: Record<string, unknown> | null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSpotifyTokens(value: unknown): value is SpotifyTokens {
  return (
    isRecord(value) &&
    typeof value.accessToken === 'string' &&
    typeof value.refreshToken === 'string' &&
    typeof value.expiresAt === 'number'
  );
}

function isPendingSpotifyAuth(value: unknown): value is PendingSpotifyAuth {
  return (
    isRecord(value) &&
    typeof value.codeVerifier === 'string' &&
    typeof value.redirectUri === 'string' &&
    typeof value.state === 'string' &&
    typeof value.createdAt === 'number'
  );
}

function getSpotifyClientId(): string {
  if (!CLIENT_ID) {
    throw new Error('Spotify Client ID is missing. Configure VITE_SPOTIFY_CLIENT_ID in the build environment.');
  }
  return CLIENT_ID;
}

function getRedirectUri(): string {
  if (Capacitor.isNativePlatform()) {
    return ANDROID_REDIRECT_URI;
  }

  const redirectUri = import.meta.env?.VITE_SPOTIFY_WEB_REDIRECT_URI?.trim();
  if (!redirectUri) {
    throw new Error(
      'Spotify web Redirect URI is missing. Set VITE_SPOTIFY_WEB_REDIRECT_URI and register that exact URI in Spotify Dashboard.'
    );
  }

  let parsedUri: URL;

  try {
    parsedUri = new URL(redirectUri);
  } catch {
    throw new Error(
      'Spotify Redirect URI is invalid. Set VITE_SPOTIFY_WEB_REDIRECT_URI to the exact URI registered in Spotify Dashboard.'
    );
  }

  if (
    parsedUri.protocol !== 'https:' &&
    !(parsedUri.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsedUri.hostname))
  ) {
    throw new Error('Spotify web Redirect URI must use HTTPS (HTTP is allowed only on localhost).');
  }

  return redirectUri;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createRandomUrlSafeString(byteLength: number): string {
  return bytesToBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(byteLength)));
}

async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier)
  );
  return bytesToBase64Url(new Uint8Array(digest));
}

async function readStoredValue(key: string): Promise<unknown> {
  if (Capacitor.isNativePlatform()) {
    const value = await SecureStorage.get(key);
    return typeof value === 'string' ? JSON.parse(value) : null;
  }

  const rawValue = window.sessionStorage.getItem(key);
  return rawValue ? JSON.parse(rawValue) : null;
}

async function writeStoredValue(key: string, value: unknown): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await SecureStorage.set(key, JSON.stringify(value));
    return;
  }

  window.sessionStorage.setItem(key, JSON.stringify(value));
}

async function removeStoredValue(key: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await SecureStorage.remove(key);
    return;
  }

  window.sessionStorage.removeItem(key);
}

async function readTokens(): Promise<SpotifyTokens | null> {
  const value = await readStoredValue(TOKEN_STORAGE_KEY);
  return isSpotifyTokens(value) ? value : null;
}

async function refreshTokens(tokens: SpotifyTokens): Promise<SpotifyTokens> {
  const clientId = getSpotifyClientId();
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: tokens.refreshToken,
    }),
  });
  const payload: unknown = await response.json();

  if (!response.ok || !isRecord(payload) || typeof payload.access_token !== 'string') {
    const reason =
      isRecord(payload) && typeof payload.error_description === 'string'
        ? payload.error_description
        : isRecord(payload) && typeof payload.error === 'string'
          ? payload.error
          : JSON.stringify(payload);
    if (isRecord(payload) && payload.error === 'invalid_grant') {
      await removeStoredValue(TOKEN_STORAGE_KEY);
    }
    throw new Error(`Spotify token refresh failed (${response.status}): ${reason}`);
  }

  const refreshedTokens: SpotifyTokens = {
    accessToken: payload.access_token,
    refreshToken:
      typeof payload.refresh_token === 'string' ? payload.refresh_token : tokens.refreshToken,
    expiresAt:
      Date.now() +
      (typeof payload.expires_in === 'number' ? payload.expires_in : 3600) * 1000,
  };
  await writeStoredValue(TOKEN_STORAGE_KEY, refreshedTokens);
  return refreshedTokens;
}

async function getAccessToken(forceRefresh = false): Promise<string | null> {
  const tokens = await readTokens();
  if (!tokens) return null;
  if (!forceRefresh && tokens.expiresAt > Date.now() + 60_000) {
    return tokens.accessToken;
  }
  return (await refreshTokens(tokens)).accessToken;
}

export async function startSpotifyAuthorization(): Promise<void> {
  const clientId = getSpotifyClientId();
  const redirectUri = getRedirectUri();
  const codeVerifier = createRandomUrlSafeString(64);
  const state = createRandomUrlSafeString(32);
  const codeChallenge = await createCodeChallenge(codeVerifier);

  await writeStoredValue(PENDING_STORAGE_KEY, {
    codeVerifier,
    redirectUri,
    state,
    createdAt: Date.now(),
  } satisfies PendingSpotifyAuth);

  const authUrl = new URL('https://accounts.spotify.com/authorize');
  authUrl.search = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: 'user-read-currently-playing user-read-playback-state',
    state,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
  }).toString();

  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url: authUrl.toString() });
    } catch (error) {
      await removeStoredValue(PENDING_STORAGE_KEY);
      throw error;
    }
    return;
  }

  window.location.assign(authUrl.toString());
}

export async function completeSpotifyAuthorization(callbackUrl: string): Promise<boolean> {
  const callback = new URL(callbackUrl);
  const code = callback.searchParams.get('code');
  const state = callback.searchParams.get('state');
  const authError = callback.searchParams.get('error');
  if (!code && !authError) return false;

  const pendingValue = await readStoredValue(PENDING_STORAGE_KEY);
  await removeStoredValue(PENDING_STORAGE_KEY);

  if (authError) {
    const description = callback.searchParams.get('error_description');
    throw new Error(`Spotify authorization failed (${authError})${description ? `: ${description}` : ''}`);
  }
  if (!code) {
    throw new Error('Spotify authorization did not return a code. Please try again.');
  }
  if (!isPendingSpotifyAuth(pendingValue)) {
    throw new Error('Spotify authorization expired. Please connect again.');
  }
  if (Date.now() - pendingValue.createdAt > PENDING_MAX_AGE_MS) {
    throw new Error('Spotify authorization expired. Please connect again.');
  }
  if (!state || state !== pendingValue.state) {
    throw new Error('Spotify authorization state did not match. Please connect again.');
  }

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: getSpotifyClientId(),
      grant_type: 'authorization_code',
      code,
      redirect_uri: pendingValue.redirectUri,
      code_verifier: pendingValue.codeVerifier,
    }),
  });
  const payload: unknown = await response.json();
  if (
    !response.ok ||
    !isRecord(payload) ||
    typeof payload.access_token !== 'string' ||
    typeof payload.refresh_token !== 'string'
  ) {
    const reason =
      isRecord(payload) && typeof payload.error_description === 'string'
        ? payload.error_description
        : isRecord(payload) && typeof payload.error === 'string'
          ? payload.error
          : JSON.stringify(payload);
    throw new Error(`Spotify token exchange failed (${response.status}): ${reason}`);
  }

  await writeStoredValue(TOKEN_STORAGE_KEY, {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt:
      Date.now() + (typeof payload.expires_in === 'number' ? payload.expires_in : 3600) * 1000,
  } satisfies SpotifyTokens);
  if (Capacitor.isNativePlatform()) { try { await Browser.close(); } catch {} }
  return true;
}

export async function fetchSpotifyCurrentlyPlaying(): Promise<PlaybackResult> {
  let accessToken = await getAccessToken();
  if (!accessToken) return { connected: false };

  let response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
  });

  if (response.status === 401) {
    accessToken = await getAccessToken(true);
    if (!accessToken) return { connected: false };
    response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    });
  }

  if (response.status === 204) {
    return { connected: true, payload: null };
  }
  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(
      `Spotify playback request failed (${response.status}): ${responseText || response.statusText}`
    );
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload)) {
    throw new Error('Spotify playback response was not a valid JSON object.');
  }
  return { connected: true, payload };
}

export async function disconnectSpotify(): Promise<void> {
  await removeStoredValue(TOKEN_STORAGE_KEY);
  await removeStoredValue(PENDING_STORAGE_KEY);
}

export { CapacitorApp };
