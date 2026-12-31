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
import { InviteGateWelcome } from './components/InviteGateWelcome';
import { MeridianAppShell, type MeridianAppShellProps } from './components/MeridianAppShell';
import { MeridianLogo } from './components/MeridianLogo';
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
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, signInWithGoogle, storage } from './lib/firebase';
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

export interface MeridianPlatformProps {
  /** Optional Supabase Storage `meridian-media` upload hook. */
  onSendMedia?: MeridianAppShellProps['onSendMedia'];
  /** Optional Supabase voice note upload hook. */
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
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const [launchWatchOnEnter, setLaunchWatchOnEnter] = useState(false);
  const [onboardingKey, setOnboardingKey] = useState(0);
  const [stage, setStage] = useState<Stage>('welcome');
  const [showBootSplash, setShowBootSplash] = useState(true);
  const [showFirstLook, setShowFirstLook] = useState(true);
  const [authProfileReady, setAuthProfileReady] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isExitingWelcome, setIsExitingWelcome] = useState(false);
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

  const [isDark, setIsDark] = useState<boolean>(
    () => resolveEffectiveTheme(themePreference) === 'dark'
  );

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setAuthChecked(true);
      setFirebaseUser(user);
      setFirebaseError(null);
      if (!user) {
        setOnboardingProfile(null);
        setShowOnboarding(false);
        setStage('welcome');
        setAuthProfileReady(true);
        return;
      }

      setAuthProfileReady(false);
      void (async () => {
        try {
          await ensureUserProfile(user);
          if (auth.currentUser?.uid !== user.uid) return;
          const storedProfile = await loadUserProfile(user.uid);
          if (auth.currentUser?.uid !== user.uid) return;

          if (typeof storedProfile?.displayName === 'string' && storedProfile.displayName.trim()) {
            const profile = {
              ...DEFAULT_MERIDIAN_PROFILE,
              ...readStoredMeridianProfile(),
              userName: storedProfile.displayName,
              handle: storedProfile.handle ?? '',
              status: storedProfile.status ?? '',
            };
            setOnboardingProfile(profile);
            setShowOnboarding(false);
            setStage('splash');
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
    });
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
    };
  }, []);

  const handleOnboardingComplete = useCallback(async (data: MeridianProfileState) => {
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
  }, [firebaseUser]);

  const handleEnterApp = useCallback(() => {
    setIsExitingWelcome(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsExitingWelcome(false);
    }, 420);
  }, []);

  const handleEmailPasswordAuth = useCallback(
    async (email: string, password: string, mode: 'sign-in' | 'create-account') => {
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
    try {
      await signInWithGoogle();
      return { valid: true };
    } catch (error) {
      const err = typeof error === 'object' && error !== null ? error : { message: String(error) };
      const code = 'code' in err ? err.code : undefined;
      const errorMessage = 'message' in err ? err.message : undefined;
      const message = `${code || 'no-code'}: ${errorMessage || JSON.stringify(err)}`;
      window.alert(`Google sign-in failed.\n${message}`);
      return { valid: false, error: message };
    }
  }, []);

  const handleSendFirebaseMedia: NonNullable<MeridianAppShellProps['onSendMedia']> =
    useCallback(
      async (payload) => {
        if (!firebaseUser || !payload.file) return;
        const safeName = payload.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storageRef = ref(
          storage,
          `meridian-media/${payload.conversationId}/${Date.now()}_${safeName}`
        );
        await uploadBytes(storageRef, payload.file, {
          contentType: payload.file.type || (payload.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
        });
        const downloadUrl = await getDownloadURL(storageRef);
        const label =
          payload.caption?.trim() ||
          (payload.mediaType === 'video' ? `Sent a video: ${downloadUrl}` : `Sent a photo: ${downloadUrl}`);
        await sendConversationMessage(payload.conversationId, {
          senderId: firebaseUser.uid,
          senderName: onboardingProfile?.userName || firebaseUser.displayName || 'You',
          text: label,
        });
      },
      [firebaseUser, onboardingProfile?.userName]
    );

  const handleSendFirebaseMessage: NonNullable<MeridianAppShellProps['onSendMessage']> =
    useCallback(
      async (payload) => {
        if (!firebaseUser) throw new Error('Sign in before sending a message.');
        await sendConversationMessage(payload.conversationId, {
          senderId: firebaseUser.uid,
          senderName:
            payload.senderName || onboardingProfile?.userName || firebaseUser.displayName || 'You',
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

  const handleUpdateFirebaseProfile: NonNullable<
    MeridianAppShellProps['onUpdateProfile']
  > = useCallback(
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

  const handleAddFirebaseQueueItem: NonNullable<
    MeridianAppShellProps['onAddQueueItem']
  > = useCallback(
    (conversationId, item) => addConversationQueueItem(conversationId, item),
    []
  );
  const handleReorderFirebaseQueue: NonNullable<
    MeridianAppShellProps['onReorderQueue']
  > = useCallback(
    (conversationId, ids) => reorderConversationQueue(conversationId, ids),
    []
  );
  const handleRemoveFirebaseQueueItem: NonNullable<
    MeridianAppShellProps['onRemoveQueueItem']
  > = useCallback(
    (conversationId, itemId) => removeConversationQueueItem(conversationId, itemId),
    []
  );
  const handleFirebaseReaction: NonNullable<
    MeridianAppShellProps['onToggleReaction']
  > = useCallback(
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
    if (onConnectSpotify) {
      await onConnectSpotify();
    } else {
      await spotifyStatus.connect();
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

  return (
    <div
      className={`relative h-[100dvh] w-full overflow-hidden overscroll-none ${
        isDark
          ? 'bg-[#1B1E23] text-[#F2F0EC]'
          : 'bg-gradient-to-br from-[#FFA586]/45 via-[#F3E7E2] to-[#E8D7CE] text-[#161E2F]'
      }`}
    >
      {showBootSplash && firebaseUser && (
        <ReturningUserSplash onFinish={() => setShowBootSplash(false)} />
      )}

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

      {!authChecked ? (
        <ReturningUserSplash onFinish={() => {}} />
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
      ) : !authProfileReady ? (
        <div className="flex h-full items-center justify-center text-[13px] text-[#384358] dark:text-[#B6B0A4]">
          Restoring your Meridian accountâ€¦
        </div>
      ) : stage === 'splash' || stage === 'workspace' ? (
        <div className="mrdn-portal-in h-full w-full">
          {stage === 'splash' && (
            <ReturningUserSplash onFinish={() => setStage('workspace')} />
          )}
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
            onSendVoiceNote={onSendVoiceNote}
            onAskMeridian={onAskMeridian}
            onStartCall={onStartCall}
            onRequestCallToken={onRequestCallToken}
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
      {firebaseError && (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-[70] flex max-w-[min(92vw,560px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-red-400/30 bg-[#2B343B] px-4 py-3 text-[12.5px] text-[#F2F0EC] shadow-xl"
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
