import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
};

export const missingFirebaseConfig: string[] = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`);

export const isFirebaseConfigured = missingFirebaseConfig.length === 0;

export const firebaseConfigError: string | null = isFirebaseConfigured
  ? null
  : `Missing Firebase configuration: ${missingFirebaseConfig.join(', ')}`;

if (!isFirebaseConfigured) {
  console.error(`[Meridian] ${firebaseConfigError}`);
}

const resolvedConfig = isFirebaseConfigured
  ? (firebaseConfig as Record<keyof typeof firebaseConfig, string>)
  : {
      apiKey: 'unconfigured-api-key',
      authDomain: 'unconfigured.firebaseapp.com',
      projectId: 'unconfigured-project',
      storageBucket: 'unconfigured.appspot.com',
      messagingSenderId: '000000000000',
      appId: '1:000000000000:web:0000000000000000',
    };

function resolveAuth(firebaseApp: FirebaseApp): Auth {
  if (!Capacitor.isNativePlatform()) {
    return getAuth(firebaseApp);
  }
  try {
    return initializeAuth(firebaseApp, { persistence: indexedDBLocalPersistence });
  } catch {
    // Guard against HMR or duplicate initialization throwing auth/already-initialized
    return getAuth(firebaseApp);
  }
}

const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);

export const auth: Auth = resolveAuth(app);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app);

// Complete any pending Google redirect sign-in when the web app reloads
export const pendingGoogleRedirectPromise: Promise<{ error: unknown | null }> =
  !Capacitor.isNativePlatform() && isFirebaseConfigured
    ? getRedirectResult(auth)
        .then(() => ({ error: null }))
        .catch((error: unknown) => {
          console.error('Google redirect sign-in error:', error);
          return { error };
        })
    : Promise.resolve({ error: null });

export async function signInWithGoogle() {
  if (!isFirebaseConfigured) {
    throw new Error(firebaseConfigError ?? 'Firebase is not configured.');
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle({
      useCredentialManager: false,
    });
    const idToken = result.credential?.idToken;
    if (!idToken) {
      throw new Error('Google sign-in did not return an ID token.');
    }
    return signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  }

  // Prefer popup on desktop browsers for instant feedback; fall back to redirect if blocked
  try {
    return await signInWithPopup(auth, provider);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      return signInWithRedirect(auth, provider);
    }
    throw error;
  }
}
