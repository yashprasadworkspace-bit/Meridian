# Meridian (YP Studio) - Unattended End-to-End Audit Report

- **Branch:** `auto-audit-polish` (branched from `main` at `2e805c6`; `main` was not touched)
- **Target Device:** Samsung Galaxy M17 (Android, 90-120 FPS, mobile-first `360px-412px`)
- **Final Verification:**
  - `tsc --noEmit` (`npm run lint`): **0 errors**
  - `vite build` (`npm run build`): **0 errors** (1.72s)
  - Unit tests (`npx tsx --test src/lib/*.test.ts`): **52 / 52 passed (0 failed)**
  - UTF-8 / BOM / mojibake scan across `src/`: **79 files scanned, 14 legacy BOMs stripped, 0 remaining issues**

---

## Commits on `auto-audit-polish`

1. `4ebc854` - `phase1: harden auth, firebase storage, and all handlers`
2. `7070850` - `phase2: optimistic messaging, low latency, and 90-120fps perf`
3. `fceaf2d` - `phase3: meriarc status, premium theme, and social polish`
4. `b8e190e` - `phase4: polish spotify live tracker and edge cases`
5. `3477933` - `phase5: pixel-perfect alignment, zero overlap, and premium transitions`
6. `docs: add complete unattended audit report` (includes Phase 6 BOM cleanup & Spotify normalization test fix)

---

## Phase 1 - Auth, Cold Launch, Firebase Storage & Zero-Dead-Handler Audit

### Issues Found & Fixed
- **Duplicate/stuck `ReturningUserSplash` risk** (`src/App.tsx`, `src/components/ReturningUserSplash.tsx`):
  - Previously rendered up to three overlapping/sequential splash screens and passed an inline `onFinish` callback directly into `useEffect([onFinish])`, resetting exit timers on every parent re-render.
  - Replaced with a single deterministic launch state machine (`!authChecked || (firebaseUser && !authProfileReady) || (stage === 'splash' && !splashDismissed)`), plus `onFinishRef`, `finishedRef`, and a hard `3200ms` fail-safe timeout.
- **Auth gate fail-safe & mojibake fix** (`src/App.tsx`):
  - Added a `6000ms` fail-safe timeout on `onAuthStateChanged` so cold launch never hangs indefinitely.
  - Fixed mojibake string (`Restoring your Meridian account...`).
  - Added live `online` / `offline` event tracking with a non-intrusive offline status pill and reconnect notice.
- **Google Sign-In & Firebase config hardening** (`src/lib/firebase.ts`, `src/App.tsx`):
  - Prevented synchronous crash on missing `VITE_FIREBASE_*` env vars; exported `isFirebaseConfigured` and `firebaseConfigError` and surfaced a clear user-facing fallback view in `App.tsx`.
  - Guarded `initializeAuth` on Capacitor Android against `auth/already-initialized` (falls back to `getAuth(app)`).
  - Kept `storage = getStorage(app)` exported.
  - Added `pendingGoogleRedirectPromise` so web redirect errors surface in the in-app banner instead of only `console.error`.
  - Web Google Sign-In now tries `signInWithPopup` first with automatic fallback to `signInWithRedirect` on `auth/popup-blocked` or unsupported environments; Android continues using `@capacitor-firebase/authentication`.
  - Replaced `window.alert(...)` on Google Sign-In errors with the in-app error banner.
- **Real Media & Voice Storage Uploads** (`src/App.tsx`, `src/components/MeridianAppShell.tsx`, `src/lib/firebase-data.ts`):
  - Upgraded `handleSendFirebaseMedia` to use `uploadBytesResumable` with live percentage progress notices, strict `25 MB` photo / `100 MB` video validation, offline guard, `dataUrl` fallback for camera captures, and story-vs-chat folder routing (`meriarc-stories/` vs `meridian-media/`).
  - Fixed `handleSendVoiceRecord` race condition in `MeridianAppShell.tsx` by flushing the final `MediaRecorder` chunk inside `onstop` before uploading.
  - Extended `getFirebaseAuthErrorMessage` with clear messages for `storage/*`, `permission-denied`, `unavailable`, `auth/popup-closed-by-user`, and `auth/unauthorized-domain`.
- **Wired All Previously `undefined` Handlers** (`src/App.tsx`, `src/components/MeridianCallOverlay.tsx`):
  - `onSendVoiceNote` -> `handleSendFirebaseVoiceNote` (uploads recorded audio blob to `meridian-voice/` with 25 MB limit and posts Firestore message; friendly notice when mic audio is unavailable).
  - `onAskMeridian` -> `handleAskMeridianCoHost` (attempts `/api/ai` when online and gracefully falls back to `buildMeridianCoHostReply`).
  - `onStartCall` -> `handleStartCallDefault` (user feedback notice + delegates to optional prop).
  - `onRequestCallToken` -> `handleRequestCallTokenDefault` (attempts `/api/call-token` safely, returns `null` on offline/404/500). Removed the `TODO` in `MeridianCallOverlay.tsx`, guarded against duplicate token requests, and displayed accurate call connection status (`Connecting call...`, `Voice connected (HD)`, or `Local preview`).
  - `onConnectSpotify` -> wrapped in error-catching handler surfacing issues via the in-app error banner.

### Files Modified
- `src/App.tsx`
- `src/lib/firebase.ts`
- `src/lib/firebase-data.ts`
- `src/components/ReturningUserSplash.tsx`
- `src/components/MeridianCallOverlay.tsx`
- `src/components/MeridianAppShell.tsx`

---

## Phase 2 - Ultra-Low Chat Latency, Optimistic UI & Real-Time Performance

### Issues Found & Fixed
- **Optimistic message reconciliation & Retry** (`src/lib/meridian-chat-data.ts`, `src/lib/firebase-data.ts`, `src/components/MeridianAppShell.tsx`):
  - Added `deliveryState?: 'sending' | 'sent' | 'seen' | 'failed'` and `clientTempId?: string` to `DirectMessage`.
  - Updated `sendConversationMessage` to return the new Firestore document ID for exact reconciliation.
  - Enabled `{ includeMetadataChanges: true }` on `subscribeToMessages` and mapped `snapshot.metadata.hasPendingWrites` to `'sending'` vs `'sent'`.
  - Replaced blind state overwrite in `subscribeToMessages` with reconciliation that preserves in-flight optimistic messages, failed messages, and local media/voice previews while deduplicating server-confirmed docs.
  - Stopped deleting failed messages on send error; added `handleRetryMessage` with a **one-tap Retry** button directly inside the failed outgoing bubble.
  - Added crisp delivery ticks on outgoing message bubbles: pulsing dot (`sending`), single check (`sent`), emerald double check (`seen`), and `Retry` button (`failed`).
- **Cached chat switching** (`src/components/MeridianAppShell.tsx`):
  - Removed `if (!activeConvId) setMessagesByConv({});` so revisiting a conversation renders immediately from cache while Firestore syncs silently.
- **Smart auto-scroll & Android keyboard lift** (`src/components/MeridianAppShell.tsx`):
  - Added `chatScrollRef`, `isNearBottomRef`, and `lastScrolledConvIdRef`. Switching chats snaps cleanly to the latest message (`auto`); new messages smooth-scroll only when near the bottom or sent by the current user; reading history no longer gets yanked to the bottom.
  - Added `window.visualViewport` resize listener so opening the Android soft keyboard keeps the latest message in view when near the bottom.
- **Reduced re-renders**:
  - Removed `conversations` from `appendOutgoingMessage`'s dependency array to stabilize the callback.

### Files Modified
- `src/lib/meridian-chat-data.ts`
- `src/lib/firebase-data.ts`
- `src/components/MeridianAppShell.tsx`

---

## Phase 3 - Meriarc Stories, Post Status, Reaction Bursts & Ultra-Premium Theme

### Issues Found & Fixed
- **Crash prevention & persistence hardening** (`src/components/MeriarcFeatures.tsx`, `src/components/MeridianWorkspace.tsx`):
  - Guarded `MeriarcViewerModal` against empty `slides` arrays with a clean empty-state card and Close CTA.
  - Added `onError` image/video fallbacks in both `MeriarcRow` and `MeriarcViewerModal` so broken URLs never show blank/broken frames.
  - Sanitized restored `meridian_meriarcs_v1` `localStorage` data in `MeridianWorkspace.tsx` to strip dead ephemeral `blob:` URLs from prior sessions and drop empty arcs.
  - Fixed `handlePublishMeriarc` to auto-open the resolved entry ID rather than hardcoding `'arc-you'`.
- **Rich post & story status indicators** (`src/lib/meridian-data.ts`, `src/components/MeriarcFeatures.tsx`):
  - Added `status?: 'uploading' | 'live' | 'failed'`, `viewerCount?: number`, and `reactionCount?: number` on `MeriarcSlide`.
  - Added live status dot on `MeriarcRow` when uploading or failed, and status pill (`Live` / `Posting` / `Failed` + `Retry` button) in `MeriarcViewerModal`.
  - Added viewer count and reaction count pills, safe own-slide delete button (`onDeleteSlide`), and **double-tap heart reaction burst** animation.
  - Added loading shimmer skeleton (`mrdn-skeleton`) while story media loads.
- **Ultra-premium obsidian glass theme** (`src/index.css`):
  - Deepened dark-mode tokens (`#0f1116` base, `#13161d` surface, `rgba(24, 28, 37, 0.88)` translucent glass panels, crisp `rgba(255, 255, 255, 0.08/0.13)` luminous borders, cyan/emerald/rose accents, and `--meriarc-ring` conic gradient) while keeping light-mode parity intact.
  - Added `mrdn-skeleton-shimmer` and `mrdn-burst-pop` keyframes with `prefers-reduced-motion: reduce` support.

### Files Modified
- `src/lib/meridian-data.ts`
- `src/index.css`
- `src/components/MeriarcFeatures.tsx`
- `src/components/MeridianWorkspace.tsx`

---

## Phase 4 - Spotify Live Tracker & Edge-Case Hardening

### Issues Found & Fixed
- **Drift-free 1-second countdown** (`src/hooks/useSpotifyStatus.ts`):
  - Replaced naive `+ 1000` interval increments with a timestamped `progressAnchorRef` (`baseProgressMs + (Date.now() - capturedAtMs)`) so sleep/resume and timer jitter never cause drift, flicker, or negative times.
  - Guarded `durationMs` and `progressMs` with finite non-negative sanitization (`sanitizeMs`) and clamped `progressMs <= durationMs`.
  - Cleared stale `Now Playing` state immediately on `invalid_grant` / `401` / `unauthorized` / `expired` errors.
  - Guarded `new URL(url)` inside `handleAuthorizationCallback` against malformed deep links.
  - Omitted `progressMs` / `durationMs` keys when absent so `normalizeSpotifyMePayload` matches strict unit-test equality expectations.
- **Badge resilience & `header` variant** (`src/components/SpotifyStatusBadge.tsx`):
  - Reset `imgFailed` via `useEffect([track?.albumArt])` so a failed image on one track does not suppress artwork on later tracks.
  - Clamped progress bar percentage and `-m:ss` remaining countdown strictly to non-negative finite values.
  - Added compact `header` variant alongside `avatar`, `row`, and `card`.
  - Replaced standalone `.` separator with `-` in `row` variant for clean mobile readability.

### Files Modified
- `src/hooks/useSpotifyStatus.ts`
- `src/components/SpotifyStatusBadge.tsx`

---

## Phase 5 - Full Shell Audit: Zero Overlap, Alignment & Transitions

### Issues Found & Fixed
- **Android hardware back-button navigation** (`src/components/MeridianAppShell.tsx`):
  - Added `@capacitor/app` `backButton` listener unwinding open layers cleanly (`cameraTarget` -> `lightboxState` -> `activeStoryId` -> `passcodeModalState` -> `editProfileOpen` -> `createModalState` -> `watchOpen` -> `gamesOpen` -> `activeCall` minimize -> open menus/popovers -> `chatSearchOpen` -> `profile` -> `chat` -> `history.back()` / `minimizeApp()`).
- **Bottom composer dock alignment (`50px`)** (`src/components/MeridianAppShell.tsx`):
  - Locked typing pill (`h-[50px] self-center`), `<input>` (`h-full leading-none`), status dot wrapper, action buttons, and `+`/`x` wrapper (`h-[50px] w-[50px] self-center`) to the exact same `50px` vertical center line.
  - Tightened mobile horizontal gaps (`gap-2 sm:gap-2.5`) and shortened recording label on narrow screens (`Rec...` vs `Recording voice note...`) so `360px` screens never clip Cancel/Send buttons.
- **Watch-Together & Play Game DM invite broadcasts** (`src/components/MeridianAppShell.tsx`):
  - Switched composer `+` menu invites from raw `onSendMessage?.(...)` to `appendOutgoingMessage(...)` with `hasActiveConversation` guards and haptic feedback so invites appear instantaneously with delivery ticks and Retry support.
- **RoomSpacesPanel spacing** (`src/components/RoomSpacesPanel.tsx`):
  - Fixed excessive `pb-16` gap beneath the Watch Queue list down to `pb-2`.

### Files Modified
- `src/components/MeridianAppShell.tsx`
- `src/components/RoomSpacesPanel.tsx`

---

## Phase 6 - Strict QA Gate & Encoding Cleanup

- **UTF-8 without BOM sweep across all 79 files in `src/`:**
  - Stripped UTF-8 BOM from 14 legacy files (`src/app/api/*`, `src/app/auth/callback/route.ts`, `src/app/page.tsx`, `src/app/test/page.tsx`, `src/app/watch/page.tsx`, `src/hooks/useMeridianAuth.ts`, `src/lib/supabase.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`).
  - Final scan result: **0 BOMs, 0 invalid UTF-8 bytes, 0 mojibake sequences**.
- **Dead handler & `window.alert` audit:**
  - **0** `window.alert(...)` calls and **0** empty `onClick={() => {}}` handlers in active app files.
- **Unit test fix loop:**
  - Initial test run caught 2 strict equality failures in `src/lib/spotify.test.ts` caused by explicit `progressMs: undefined, durationMs: undefined` keys in `normalizeSpotifyMePayload`.
  - Fixed in `src/hooks/useSpotifyStatus.ts` and re-ran full suite: **52 / 52 passing (0 failed)**.
- **Final type check & production build:**
  - `npm run lint` (`tsc --noEmit`): **exit 0 (0 errors)**
  - `npm run build` (`vite build`): **exit 0 (0 errors)**

---

## Manual Setup / Verification Still Needed From You

1. **Firebase Console:**
   - Ensure Firebase Storage rules permit authenticated uploads to `meridian-media/**`, `meridian-voice/**`, and `meriarc-stories/**` (matching your desired size/content-type limits).
   - Confirm authorized domains include your web deployment domain(s) and `localhost` for Google Sign-In popup/redirect, and SHA-1 / SHA-256 fingerprints are registered for Android Google Sign-In.
   - Verify Firestore rules allow creating/reading `conversations`, `messages`, `queue`, and `users` as tested in `firestore.rules`.
2. **Spotify Developer Dashboard & Env Vars:**
   - Set `VITE_SPOTIFY_CLIENT_ID` and `VITE_SPOTIFY_WEB_REDIRECT_URI` (web) and verify `com.yashprasad.meridian://callback` is registered as a redirect URI for Android PKCE OAuth.
3. **Optional LiveKit & Gemini Server Endpoints (Web):**
   - If you deploy the Next.js API routes, set `GEMINI_API_KEY` (for `/api/ai`) and `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `NEXT_PUBLIC_LIVEKIT_URL` (for `/api/call-token`). Static/Capacitor builds gracefully fall back to built-in Co-Host replies and local call preview mode when these endpoints are absent.
4. **GitHub Actions / Release Secrets:**
   - Ensure `VITE_FIREBASE_*` build secrets are configured in CI before running release Android builds.
5. **On-Device Smoke Test (Samsung Galaxy M17):**
   - After syncing Capacitor (`npx cap sync android`) and building the APK, verify soft-keyboard lift, Google Sign-In, live camera capture, 25 MB photo / 100 MB video uploads, voice recording, Spotify deep-link callback, and Android hardware back-button unwinding on device.
6. **Note on Repo Warnings (non-blocking):**
   - `vite.config.ts:22:40` emits a deprecation notice for `__dirname` under future Vite native config loader (can migrate to `import.meta.dirname` later).
   - `vite build` prints a chunk-size advisory for `dist/assets/index-*.js` (~1.4 MB raw / ~408 kB gzipped); code-splitting is optional future optimization.
