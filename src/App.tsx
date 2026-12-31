'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { InviteGateWelcome } from './components/InviteGateWelcome';
import { MeridianAppShell, type MeridianAppShellProps } from './components/MeridianAppShell';
import { ReturningUserSplash } from './components/ReturningUserSplash';
import { MeridianFirstLook } from './components/MeridianFirstLook';
import {
  MERIDIAN_PROFILE_STORAGE_KEY,
  ONBOARDING_STORAGE_KEY,
  DEFAULT_MERIDIAN_PROFILE,
  WelcomeOnboarding,
  applyMeridianProfilePreferences,
  readStoredMeridianProfile,
  type MeridianProfileState,
} from './components/WelcomeOnboarding';
import {
  auth,
  firebaseConfigError,
  isFirebaseConfigured,
  pendingGoogleRedirectPromise,
  signInWithGoogle,
  storage,
} from './lib/firebase';
import {
  addConversationQueueItem,
  createConversation,
  ensureUserProfile,
  getFirebaseAuthErrorMessage,
  loadUserProfile,
  removeConversationQueueItem,
  reorderConversationQueue,
  saveUserProfile,
  sendConversationMessage,
  toggleConversationReaction,
} from './lib/firebase-data';
import { buildMeridianCoHostReply } from './lib/meridian-chat-data';
import {
  applyThemeToDocument,
  persistTheme,
  readStoredThemePreference,
  resolveEffectiveTheme,
  type ThemePreference,
} from './lib/theme';
import {
  DISCONNECTED_SPOTIFY_STATE,
  persistSpotifyState,
  readStoredSpotifyState,
  type SpotifyConnectionState,
} from './lib/spotify';
import { useSpotifyStatus } from './hooks/useSpotifyStatus';

type Stage = 'welcome' | 'splash' | 'workspace';

const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_VOICE_BYTES = 25 * 1024 * 1024;

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/data:([^;]+)/);
    const mime = mimeMatch?.[1] || 'image/jpeg';
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

export interface MeridianPlatformProps {
  /** Optional custom media upload hook. */
  onSendMedia?: MeridianAppShellProps['onSendMedia'];
  /** Optional custom voice note upload hook. */
  onSendVoiceNote?: MeridianAppShellProps['onSendVoiceNote'];
  /** Optional `@google/genai` co-host hook. */
  onAskMeridian?: MeridianAppShellProps['onAskMeridian'];
  /** Optional LiveKit call start hook. */
  onStartCall?: MeridianAppShellProps['onStartCall'];
  /** Optional LiveKit `/api/call-token` fetcher hook. */
  onRequestCallToken?: MeridianAppShellProps['onRequestCallToken'];
  /** Optional additional sign-out hook. */
  onSignOut?: () => void;
  /** Optional real Spotify OAuth connect hook. */
  onConnectSpotify?: () => void | Promise<void>;
}

export default function App({
  onSendMedia,
  onSendVoiceNote,
  onAskMeridian,
  onStartCall,
  onRequestCallToken,
  onSignOut,
  onConnectSpotify,
}: MeridianPlatformProps = {}) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingProfile, setOnboardingProfile] = useState<MeridianProfileState | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseError, setFirebaseError] = useState<string | null>(firebaseConfigError);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [launchWatchOnEnter, setLaunchWatchOnEnter] = useState(false);
  const [onboardingKey, setOnboardingKey] = useState(0);
  const [stage, setStage] = useState<Stage>('welcome');
  const [showFirstLook, setShowFirstLook] = useState(true);
  const [authProfileReady, setAuthProfileReady] = useState(false);
  const [authChecked, setAuthChecked] = useState(!isFirebaseConfigured);
  const [isExitingWelcome, setIsExitingWelcome] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    readStoredThemePreference()
  );
  const [storedSpotifyConnection, setSpotifyConnection] = useState<SpotifyConnectionState>(() =>
    readStoredSpotifyState()
  );
  const spotifyStatus = useSpotifyStatus();
  const spotifyConnection = useMemo<SpotifyConnectionState>(
    () => ({
      isConnected: spotifyStatus.data.connected,
      displayName: spotifyStatus.data.connected
        ? spotifyStatus.data.displayName || 'Spotify'
        : null,
      shareListeningStatus: storedSpotifyConnection.shareListeningStatus,
      currentTrack: spotifyStatus.data.track
        ? { ...spotifyStatus.data.track, isPlaying: spotifyStatus.data.isPlaying }
        : null,
    }),
    [spotifyStatus.data, storedSpotifyConnection.shareListeningStatus]
  );
  const timerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const hasShownSplashRef = useRef(false);

  const [isDark, setIsDark] = useState<boolean>(
    () => resolveEffectiveTheme(themePreference) === 'dark'
  );

  const showNotice = useCallback((message: string, durationMs = 2800) => {
    setStatusNotice(message);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
      noticeTimerRef.current = null;
    }, durationMs);
  }, []);

  // Track connectivity transitions cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOffline(false);
      showNotice('Back online. Syncing...', 2200);
    };
    const handleOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showNotice]);

  // Surface any Google redirect error from web sign-in
  useEffect(() => {
    let active = true;
    void pendingGoogleRedirectPromise.then(({ error }) => {
      if (active && error) {
        setFirebaseError(`Google sign-in failed. ${getFirebaseAuthErrorMessage(error)}`);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth gate + fail-safe timeout so launch never hangs forever
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthChecked(true);
      setAuthProfileReady(true);
      return;
    }

    const authFailSafe = window.setTimeout(() => {
      setAuthChecked(true);
    }, 6000);

    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        window.clearTimeout(authFailSafe);
        setAuthChecked(true);
        setFirebaseUser(user);
        setFirebaseError(null);
        if (!user) {
          setOnboardingProfile(null);
          setShowOnboarding(false);
          setStage('welcome');
          setAuthProfileReady(true);
          hasShownSplashRef.current = false;
          setSplashDismissed(false);
          return;
        }

        setAuthProfileReady(false);
        void (async () => {
          try {
            await ensureUserProfile(user);
            if (auth.currentUser?.uid !== user.uid) return;
            const storedProfile = await loadUserProfile(user.uid);
            if (auth.currentUser?.uid !== user.uid) return;

            if (
              typeof storedProfile?.displayName === 'string' &&
              storedProfile.displayName.trim()
            ) {
              const profile = {
                ...DEFAULT_MERIDIAN_PROFILE,
                ...readStoredMeridianProfile(),
                userName: storedProfile.displayName,
                handle: storedProfile.handle ?? '',
                status: storedProfile.status ?? '',
              };
              setOnboardingProfile(profile);
              setShowOnboarding(false);
              if (!hasShownSplashRef.current) {
                hasShownSplashRef.current = true;
                setStage('splash');
              } else {
                setStage('workspace');
              }
            } else {
              setOnboardingProfile({
                ...DEFAULT_MERIDIAN_PROFILE,
                userName: user.displayName ?? '',
              });
              setShowOnboarding(true);
              setStage('workspace');
            }
          } catch (error) {
            if (auth.currentUser?.uid !== user.uid) return;
            setFirebaseError(
              `Could not load your Firebase profile. ${getFirebaseAuthErrorMessage(error)}`
            );
            setStage('welcome');
          } finally {
            if (auth.currentUser?.uid === user.uid) setAuthProfileReady(true);
          }
        })();
      },
      (error) => {
        window.clearTimeout(authFailSafe);
        setAuthChecked(true);
        setAuthProfileReady(true);
        setFirebaseError(`Authentication error. ${getFirebaseAuthErrorMessage(error)}`);
      }
    );

    return () => {
      window.clearTimeout(authFailSafe);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('meridian_onboarding_completed');
        window.localStorage.removeItem('meridian_onboarding_v2_completed');
        window.localStorage.removeItem('meridian_onboarding_v3_completed');
        window.localStorage.removeItem('meridian_signed_in');
        if (window.location.search.includes('onboarding=reset')) {
          window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
        }
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    applyMeridianProfilePreferences(onboardingProfile);
  }, [onboardingProfile]);

  useEffect(() => {
    const apply = () => {
      const mode = resolveEffectiveTheme(themePreference);
      setIsDark(mode === 'dark');
      applyThemeToDocument(mode);
    };
    apply();
    persistTheme(themePreference);

    if (themePreference !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => apply();
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, [themePreference]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const handleFinishSplash = useCallback(() => {
    setSplashDismissed(true);
    setStage((current) => (current === 'splash' ? 'workspace' : current));
  }, []);

  const handleOnboardingComplete = useCallback(
    async (data: MeridianProfileState) => {
      if (!firebaseUser) throw new Error('Sign in before saving your profile.');
      await updateProfile(firebaseUser, { displayName: data.userName });
      await saveUserProfile(firebaseUser, {
        displayName: data.userName,
        handle: data.handle,
        status: data.status,
      });

      setFirebaseError(null);
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
          window.localStorage.setItem(MERIDIAN_PROFILE_STORAGE_KEY, JSON.stringify(data));
        }
      } catch (error) {
        setFirebaseError(
          `Your profile was saved to Firebase, but local preferences could not be saved. ${getFirebaseAuthErrorMessage(error)}`
        );
      }
      setOnboardingProfile(data);
      applyMeridianProfilePreferences(data);
      setLaunchWatchOnEnter(false);
      setShowOnboarding(false);
      setStage('workspace');
    },
    [firebaseUser]
  );

  const handleEnterApp = useCallback(() => {
    setIsExitingWelcome(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsExitingWelcome(false);
    }, 420);
  }, []);

  const handleEmailPasswordAuth = useCallback(
    async (email: string, password: string, mode: 'sign-in' | 'create-account') => {
      if (!isFirebaseConfigured) {
        return {
          valid: false,
          error: firebaseConfigError ?? 'Firebase is not configured.',
        };
      }
      try {
        if (mode === 'create-account') {
          const credential = await createUserWithEmailAndPassword(auth, email, password);
          await ensureUserProfile(credential.user);
        } else {
          await signInWithEmailAndPassword(auth, email, password);
        }
        return { valid: true };
      } catch (error) {
        return { valid: false, error: getFirebaseAuthErrorMessage(error) };
      }
    },
    []
  );

  const handleGoogleAuth = useCallback(async () => {
    if (!isFirebaseConfigured) {
      const msg = firebaseConfigError ?? 'Firebase is not configured.';
      setFirebaseError(msg);
      return { valid: false, error: msg };
    }
    try {
      await signInWithGoogle();
      setFirebaseError(null);
      return { valid: true };
    } catch (error) {
      const message = getFirebaseAuthErrorMessage(error);
      setFirebaseError(`Google sign-in failed. ${message}`);
      return { valid: false, error: message };
    }
  }, []);

  const uploadBlobWithProgress = useCallback(
    (
      storagePath: string,
      blob: Blob,
      contentType: string,
      label: string
    ): Promise<string> =>
      new Promise((resolve, reject) => {
        if (!isFirebaseConfigured) {
          reject(new Error(firebaseConfigError ?? 'Firebase Storage is not configured.'));
          return;
        }
        const storageRef = ref(storage, storagePath);
        const task = uploadBytesResumable(storageRef, blob, { contentType });
        let lastReported = -1;
        task.on(
          'state_changed',
          (snapshot) => {
            if (snapshot.totalBytes > 0) {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              if (pct === 100 || pct - lastReported >= 20) {
                lastReported = pct;
                showNotice(`Uploading ${label}... ${pct}%`, 4000);
              }
            }
          },
          (error) => {
            reject(error);
          },
          () => {
            void getDownloadURL(task.snapshot.ref).then(resolve, reject);
          }
        );
      }),
    [showNotice]
  );

  const handleSendFirebaseMedia: NonNullable<MeridianAppShellProps['onSendMedia']> = useCallback(
    async (payload) => {
      if (!firebaseUser) {
        setFirebaseError('Sign in before uploading media.');
        return;
      }
      if (isOffline) {
        setFirebaseError('You appear to be offline. Reconnect to upload media.');
        return;
      }

      const blob: Blob | null =
        payload.file ?? (payload.dataUrl ? dataUrlToBlob(payload.dataUrl) : null);
      if (!blob) {
        setFirebaseError('Could not read the selected media file. Please try again.');
        return;
      }

      const isVideo = payload.mediaType === 'video';
      const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES;
      if (blob.size > maxBytes) {
        setFirebaseError(isVideo ? 'Video must be under 100 MB.' : 'Photo must be under 25 MB.');
        return;
      }

      const rawName = payload.file?.name || (isVideo ? 'capture.mp4' : 'capture.jpg');
      const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const contentType = blob.type || (isVideo ? 'video/mp4' : 'image/jpeg');
      const folder = payload.target === 'story' ? 'meriarc-stories' : 'meridian-media';
      const storagePath = `${folder}/${payload.conversationId || firebaseUser.uid}/${Date.now()}_${safeName}`;

      try {
        showNotice(`Uploading ${isVideo ? 'video' : 'photo'}... 0%`, 4000);
        const downloadUrl = await uploadBlobWithProgress(
          storagePath,
          blob,
          contentType,
          isVideo ? 'video' : 'photo'
        );

        if (payload.target === 'chat' && payload.conversationId) {
          const caption = payload.caption?.trim();
          const label = caption
            ? `${caption}\n${downloadUrl}`
            : isVideo
              ? `Sent a video: ${downloadUrl}`
              : `Sent a photo: ${downloadUrl}`;
          await sendConversationMessage(payload.conversationId, {
            senderId: firebaseUser.uid,
            senderName: firebaseUser.displayName || onboardingProfile?.userName || 'Meridian User',
            text: label,
          });
        }
        showNotice(isVideo ? 'Video uploaded' : 'Photo uploaded', 2200);
      } catch (error) {
        setFirebaseError(`Media upload failed. ${getFirebaseAuthErrorMessage(error)}`);
      }
    },
    [firebaseUser, isOffline, onboardingProfile?.userName, showNotice, uploadBlobWithProgress]
  );

  const handleSendFirebaseVoiceNote: NonNullable<MeridianAppShellProps['onSendVoiceNote']> =
    useCallback(
      async (payload) => {
        if (!firebaseUser) {
          setFirebaseError('Sign in before sending a voice note.');
          return;
        }
        if (!payload.blob || payload.blob.size === 0) {
          showNotice('Voice note saved locally (microphone audio unavailable).', 2600);
          return;
        }
        if (payload.blob.size > MAX_VOICE_BYTES) {
          setFirebaseError('Voice note must be under 25 MB.');
          return;
        }
        if (isOffline) {
          setFirebaseError('You appear to be offline. Reconnect to upload voice notes.');
          return;
        }

        const ext = payload.blob.type.includes('mp4')
          ? 'm4a'
          : payload.blob.type.includes('ogg')
            ? 'ogg'
            : 'webm';
        const storagePath = `meridian-voice/${payload.conversationId}/${Date.now()}_voice.${ext}`;
        try {
          showNotice('Uploading voice note...', 3500);
          const downloadUrl = await uploadBlobWithProgress(
            storagePath,
            payload.blob,
            payload.blob.type || 'audio/webm',
            'voice note'
          );
          await sendConversationMessage(payload.conversationId, {
            senderId: firebaseUser.uid,
            senderName: firebaseUser.displayName || onboardingProfile?.userName || 'Meridian User',
            text: `Voice note (${payload.durationLabel}): ${downloadUrl}`,
          });
          showNotice('Voice note uploaded', 2000);
        } catch (error) {
          setFirebaseError(`Voice note upload failed. ${getFirebaseAuthErrorMessage(error)}`);
        }
      },
      [firebaseUser, isOffline, onboardingProfile?.userName, showNotice, uploadBlobWithProgress]
    );

  const handleAskMeridianCoHost: NonNullable<MeridianAppShellProps['onAskMeridian']> = useCallback(
    async (prompt, context) => {
      if (onAskMeridian) {
        try {
          return await onAskMeridian(prompt, context);
        } catch {
          return buildMeridianCoHostReply(prompt, context.roomName, context.recentMessages);
        }
      }
      // Try backend AI route if available (web deployments with /api/ai)
      try {
        if (typeof window !== 'undefined' && navigator.onLine) {
          const response = await fetch('/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, roomId: context.conversationId }),
          });
          if (response.ok) {
            const payload = (await response.json()) as { reply?: unknown };
            if (typeof payload.reply === 'string' && payload.reply.trim()) {
              return payload.reply.trim();
            }
          }
        }
      } catch {
        // Static/Capacitor builds without /api/ai gracefully use built-in co-host reply
      }
      return buildMeridianCoHostReply(prompt, context.roomName, context.recentMessages);
    },
    [onAskMeridian]
  );

  const handleStartCallDefault: NonNullable<MeridianAppShellProps['onStartCall']> = useCallback(
    (payload) => {
      if (onStartCall) {
        onStartCall(payload);
        return;
      }
      showNotice(
        payload.kind === 'video' ? 'Starting video call...' : 'Starting voice call...',
        1800
      );
    },
    [onStartCall, showNotice]
  );

  const handleRequestCallTokenDefault: NonNullable<MeridianAppShellProps['onRequestCallToken']> =
    useCallback(
      async (params) => {
        if (onRequestCallToken) {
          try {
            return await onRequestCallToken(params);
          } catch {
            return null;
          }
        }
        try {
          if (typeof window === 'undefined' || !navigator.onLine) return null;
          const participantName =
            onboardingProfile?.userName || firebaseUser?.displayName || 'member';
          const roomName = params.conversationId;
          const response = await fetch('https://meridian-w5mg.onrender.com/call-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomName, participantName }),
          });
          if (!response.ok) return null;
          const data = (await response.json()) as { token?: unknown; wsUrl?: unknown; url?: unknown };
          const serverUrl = typeof data.wsUrl === 'string' ? data.wsUrl : data.url;
          if (typeof data.token === 'string' && typeof serverUrl === 'string') {
            return { token: data.token, url: serverUrl };
          }
          return null;
        } catch {
          return null;
        }
      },
      [firebaseUser?.displayName, onRequestCallToken, onboardingProfile?.userName]
    );

  const handleSendFirebaseMessage: NonNullable<MeridianAppShellProps['onSendMessage']> =
    useCallback(
      async (payload) => {
        if (!firebaseUser) throw new Error('Sign in before sending a message.');
        return sendConversationMessage(payload.conversationId, {
          senderId: firebaseUser.uid,
          senderName:
            payload.senderName || firebaseUser.displayName || onboardingProfile?.userName || 'Meridian User',
          text: payload.text,
          replyTo: payload.replyTo,
          isAiCoHost: payload.isAiCoHost,
          aiPrompt: payload.aiPrompt,
        });
      },
      [firebaseUser, onboardingProfile?.userName]
    );

  const handleCreateFirebaseConversation: NonNullable<
    MeridianAppShellProps['onCreateConversation']
  > = useCallback(
    (payload) =>
      createConversation(firebaseUser?.uid ?? '', {
        name: payload.name,
        memberHandles: payload.memberHandles,
        type: payload.isRoom
          ? 'room'
          : payload.category === 'communities'
            ? 'community'
            : payload.isGroup
              ? 'group'
              : 'dm',
      }),
    [firebaseUser]
  );

  const handleUpdateFirebaseProfile: NonNullable<MeridianAppShellProps['onUpdateProfile']> =
    useCallback(
      async (profile) => {
        if (!firebaseUser) throw new Error('Sign in before updating your profile.');
        await updateProfile(firebaseUser, { displayName: profile.displayName });
        await saveUserProfile(firebaseUser, profile);
        setOnboardingProfile((current) => ({
          ...(current ?? DEFAULT_MERIDIAN_PROFILE),
          userName: profile.displayName,
          handle: profile.handle,
          status: profile.status,
        }));
      },
      [firebaseUser]
    );

  const handleAddFirebaseQueueItem: NonNullable<MeridianAppShellProps['onAddQueueItem']> =
    useCallback((conversationId, item) => addConversationQueueItem(conversationId, item), []);
  const handleReorderFirebaseQueue: NonNullable<MeridianAppShellProps['onReorderQueue']> =
    useCallback(
      (conversationId, ids) => reorderConversationQueue(conversationId, ids),
      []
    );
  const handleRemoveFirebaseQueueItem: NonNullable<MeridianAppShellProps['onRemoveQueueItem']> =
    useCallback(
      (conversationId, itemId) => removeConversationQueueItem(conversationId, itemId),
      []
    );
  const handleFirebaseReaction: NonNullable<MeridianAppShellProps['onToggleReaction']> =
    useCallback(
      (conversationId, messageId, emoji) => {
        if (!firebaseUser) throw new Error('Sign in before reacting to a message.');
        return toggleConversationReaction(conversationId, messageId, firebaseUser.uid, emoji);
      },
      [firebaseUser]
    );

  const handleOpenOnboarding = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
    setOnboardingKey((k) => k + 1);
    setShowOnboarding(true);
  }, []);

  const handleDisconnectSpotify = useCallback(() => {
    void spotifyStatus.disconnect();
    setSpotifyConnection(DISCONNECTED_SPOTIFY_STATE);
    persistSpotifyState(DISCONNECTED_SPOTIFY_STATE);
  }, [spotifyStatus.disconnect]);

  const handleToggleSpotifyShare = useCallback((share: boolean) => {
    setSpotifyConnection((prev) => {
      const next = { ...prev, shareListeningStatus: share };
      persistSpotifyState(next);
      return next;
    });
  }, []);

  const handleConnectSpotify = useCallback(async () => {
    try {
      if (onConnectSpotify) {
        await onConnectSpotify();
      } else {
        await spotifyStatus.connect();
      }
    } catch (error) {
      setFirebaseError(
        `Spotify could not connect. ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }, [onConnectSpotify, spotifyStatus.connect]);

  const handleSignOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
      onSignOut?.();
      setLaunchWatchOnEnter(false);
    } catch (error) {
      setFirebaseError(`Could not sign out. ${getFirebaseAuthErrorMessage(error)}`);
    }
  }, [onSignOut]);

  const showReturningSplash =
    !authChecked || (Boolean(firebaseUser) && !authProfileReady) || (stage === 'splash' && !splashDismissed);

  return (
    <div
      className={`relative h-[100dvh] w-full overflow-hidden overscroll-none ${
        isDark
          ? 'bg-[#1B1E23] text-[#F2F0EC]'
          : 'bg-gradient-to-br from-[#FFA586]/45 via-[#F3E7E2] to-[#E8D7CE] text-[#161E2F]'
      }`}
    >
      {showReturningSplash && <ReturningUserSplash onFinish={handleFinishSplash} />}

      {showOnboarding && (
        <WelcomeOnboarding
          key={onboardingKey}
          onComplete={handleOnboardingComplete}
          initialUserName={onboardingProfile?.userName}
          initialSlide={1}
          initialProfile={onboardingProfile}
          themePreference={themePreference}
          onChangeTheme={setThemePreference}
          spotifyConnection={spotifyConnection}
          onConnectSpotify={handleConnectSpotify}
          onDisconnectSpotify={handleDisconnectSpotify}
          onToggleSpotifyShare={handleToggleSpotifyShare}
        />
      )}

      {!authChecked ? null : !isFirebaseConfigured ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[#384358] dark:text-[#B6B0A4]">
          <p className="text-[15px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
            Firebase is not configured for this build.
          </p>
          <p className="max-w-md text-[12.5px] leading-relaxed">
            {firebaseConfigError}
          </p>
        </div>
      ) : !firebaseUser ? (
        <div className="mrdn-portal-in h-full w-full">
          {showFirstLook ? (
            <MeridianFirstLook onContinue={() => setShowFirstLook(false)} />
          ) : (
            <InviteGateWelcome
              isDark={isDark}
              onEmailPasswordAuth={handleEmailPasswordAuth}
              onGoogleAuth={handleGoogleAuth}
              onEnterApp={handleEnterApp}
              isExiting={isExitingWelcome}
              authRequired
            />
          )}
        </div>
      ) : !authProfileReady ? null : stage === 'splash' || stage === 'workspace' ? (
        <div className="mrdn-portal-in h-full w-full">
          <MeridianAppShell
            themePreference={themePreference}
            currentUserId={firebaseUser.uid}
            onChangeTheme={setThemePreference}
            onboardingProfile={onboardingProfile}
            initialWatchOpen={launchWatchOnEnter}
            onOpenOnboarding={handleOpenOnboarding}
            onSignOut={handleSignOut}
            onSendMessage={handleSendFirebaseMessage}
            onCreateConversation={handleCreateFirebaseConversation}
            onUpdateProfile={handleUpdateFirebaseProfile}
            onAddQueueItem={handleAddFirebaseQueueItem}
            onReorderQueue={handleReorderFirebaseQueue}
            onRemoveQueueItem={handleRemoveFirebaseQueueItem}
            onToggleReaction={handleFirebaseReaction}
            onSendMedia={onSendMedia ?? handleSendFirebaseMedia}
            onSendVoiceNote={handleSendFirebaseVoiceNote}
            onAskMeridian={handleAskMeridianCoHost}
            onStartCall={handleStartCallDefault}
            onRequestCallToken={handleRequestCallTokenDefault}
            spotifyConnection={spotifyConnection}
            spotifyStatus={spotifyStatus}
            onConnectSpotify={handleConnectSpotify}
            onDisconnectSpotify={handleDisconnectSpotify}
            onToggleSpotifyShare={handleToggleSpotifyShare}
          />
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[#384358] dark:text-[#B6B0A4]">
          <p className="text-[14px] font-semibold text-[#161E2F] dark:text-[#F2F0EC]">
            Your Meridian profile could not be loaded.
          </p>
          <p className="max-w-md text-[12.5px]">
            {firebaseError ?? 'Please try again or sign out and sign back in.'}
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-full bg-[#161e2f] px-4 py-2 text-[12px] font-semibold text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
          >
            Sign out
          </button>
        </div>
      )}

      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-[65] -translate-x-1/2 rounded-full border border-amber-400/35 bg-[#1B1E23]/92 px-3.5 py-1.5 text-[11.5px] font-medium text-amber-200 shadow-lg backdrop-blur-xl"
        >
          Offline mode - changes will sync when reconnected
        </div>
      )}

      {statusNotice && !firebaseError && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-[68] -translate-x-1/2 rounded-full border border-white/15 bg-[#1B1E23]/92 px-4 py-2 text-[12px] font-medium text-[#F2F0EC] shadow-xl backdrop-blur-xl"
        >
          {statusNotice}
        </div>
      )}

      {firebaseError && (
        <div
          role="alert"
          className="fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-[70] flex max-w-[min(92vw,560px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-red-400/30 bg-[#23272F]/95 px-4 py-3 text-[12.5px] text-[#F2F0EC] shadow-2xl backdrop-blur-xl"
        >
          <span>{firebaseError}</span>
          <button
            type="button"
            onClick={() => setFirebaseError(null)}
            className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 font-semibold hover:bg-white/20"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
