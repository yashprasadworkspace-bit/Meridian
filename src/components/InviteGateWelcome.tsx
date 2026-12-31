'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Loader2, X } from 'lucide-react';
import { MeridianLogo } from '@/src/components/MeridianLogo';
import { playIntroSound } from '@/src/lib/sounds';

export interface InviteGateWelcomeProps {
  /** Current effective theme mode. */
  isDark?: boolean;
  onEmailPasswordAuth: (
    email: string,
    password: string,
    mode: 'sign-in' | 'create-account'
  ) => Promise<{ valid: boolean; error?: string }>;
  onGoogleAuth: () => Promise<{ valid: boolean; error?: string }>;
  /** Called after Firebase Auth succeeds. */
  onEnterApp: () => void;
  isExiting?: boolean;
  /** Keeps the auth sheet open until Firebase confirms a signed-in user. */
  authRequired?: boolean;
}

/** Sculpted liquid-chrome loop rendered with layered metallic gradients & specular highlights. */
function ChromeLoopTop() {
  return (
    <svg
      viewBox="0 0 640 460"
      fill="none"
      aria-hidden="true"
      className="h-full w-full overflow-visible drop-shadow-[0_28px_42px_rgba(12,18,26,0.42)]"
    >
      <defs>
        <linearGradient id="mrdn-ch-outer-t" x1="80" y1="20" x2="560" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#121820" />
          <stop offset="22%" stopColor="#4f6377" />
          <stop offset="44%" stopColor="#eef5fc" />
          <stop offset="60%" stopColor="#16202b" />
          <stop offset="80%" stopColor="#c9d7e6" />
          <stop offset="100%" stopColor="#263342" />
        </linearGradient>
        <linearGradient id="mrdn-ch-core-t" x1="120" y1="60" x2="500" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d9e4f0" />
          <stop offset="18%" stopColor="#1b2633" />
          <stop offset="35%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#657a90" />
          <stop offset="68%" stopColor="#f3f8ff" />
          <stop offset="86%" stopColor="#141d27" />
          <stop offset="100%" stopColor="#9eb1c4" />
        </linearGradient>
        <linearGradient id="mrdn-ch-rim-t" x1="90" y1="30" x2="580" y2="280" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
          <stop offset="38%" stopColor="rgba(218,232,248,0.8)" />
          <stop offset="62%" stopColor="rgba(255,255,255,0.2)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.92)" />
        </linearGradient>
        <linearGradient id="mrdn-ch-back-t" x1="400" y1="80" x2="650" y2="410" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f151d" />
          <stop offset="28%" stopColor="#91a6bc" />
          <stop offset="50%" stopColor="#f8fbff" />
          <stop offset="72%" stopColor="#2b3a4a" />
          <stop offset="100%" stopColor="#dce7f2" />
        </linearGradient>
        <linearGradient id="mrdn-ch-shim-t" x1="0" y1="0" x2="600" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.95)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>

      {/* Back crossing ribbon descending off right edge */}
      <path
        d="M412 192 C480 280, 560 360, 665 442"
        stroke="rgba(10,16,24,0.55)"
        strokeWidth="74"
        strokeLinecap="round"
      />
      <path
        d="M412 192 C480 280, 560 360, 665 442"
        stroke="url(#mrdn-ch-back-t)"
        strokeWidth="62"
        strokeLinecap="round"
      />
      <path
        d="M420 184 C488 272, 568 352, 665 432"
        stroke="#0e141c"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M402 198 C470 286, 550 366, 655 448"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.82"
      />

      {/* Secondary upper rear branch */}
      <path
        d="M362 184 C446 130, 556 76, 680 30"
        stroke="url(#mrdn-ch-back-t)"
        strokeWidth="44"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M362 184 C446 130, 556 76, 680 30"
        stroke="#101822"
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Main foreground chrome loop arch */}
      <path
        d="M654 114 C560 176, 464 252, 344 266 C206 282, 118 206, 134 114 C150 24, 274 -12, 368 42 C450 90, 476 196, 434 274"
        stroke="#0f151d"
        strokeWidth="92"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
      <path
        d="M654 114 C560 176, 464 252, 344 266 C206 282, 118 206, 134 114 C150 24, 274 -12, 368 42 C450 90, 476 196, 434 274"
        stroke="url(#mrdn-ch-outer-t)"
        strokeWidth="84"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M650 110 C556 172, 462 248, 344 262 C210 278, 126 204, 140 116 C154 32, 272 -2, 364 48 C444 92, 468 192, 428 268"
        stroke="url(#mrdn-ch-core-t)"
        strokeWidth="52"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Deep horizon reflection groove inside tube */}
      <path
        d="M648 118 C556 178, 464 252, 346 266 C222 280, 144 212, 154 128 C164 52, 270 18, 354 62"
        stroke="#101720"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Razor-sharp outer specular highlight */}
      <path
        d="M648 92 C552 154, 456 226, 342 238 C218 252, 142 184, 154 102 C164 36, 268 8, 350 48 C416 80, 444 156, 424 224"
        stroke="url(#mrdn-ch-rim-t)"
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.95"
      />
      {/* Fine inner white bounce highlight */}
      <path
        d="M412 108 C362 56, 250 28, 180 86 C132 126, 138 196, 198 232"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.92"
      />
      {/* Animated specular light sweep */}
      <path
        d="M654 114 C560 176, 464 252, 344 266 C206 282, 118 206, 134 114 C150 24, 274 -12, 368 42 C450 90, 476 196, 434 274"
        stroke="url(#mrdn-ch-shim-t)"
        strokeWidth="14"
        strokeLinecap="round"
        className="mrdn-chrome-shimmer"
      />
    </svg>
  );
}

function ChromeLoopBottom() {
  return (
    <svg
      viewBox="0 0 640 460"
      fill="none"
      aria-hidden="true"
      className="h-full w-full overflow-visible drop-shadow-[0_26px_44px_rgba(12,18,26,0.45)]"
    >
      <defs>
        <linearGradient id="mrdn-ch-outer-b" x1="30" y1="80" x2="520" y2="430" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#dce7f4" />
          <stop offset="20%" stopColor="#16202c" />
          <stop offset="40%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#586d82" />
          <stop offset="78%" stopColor="#121a24" />
          <stop offset="100%" stopColor="#d2e0ee" />
        </linearGradient>
        <linearGradient id="mrdn-ch-core-b" x1="60" y1="110" x2="460" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1c2735" />
          <stop offset="25%" stopColor="#eef5fc" />
          <stop offset="48%" stopColor="#354657" />
          <stop offset="70%" stopColor="#ffffff" />
          <stop offset="92%" stopColor="#17212c" />
          <stop offset="100%" stopColor="#94a9be" />
        </linearGradient>
        <linearGradient id="mrdn-ch-back-b" x1="20" y1="360" x2="360" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#263342" />
          <stop offset="30%" stopColor="#f4f9ff" />
          <stop offset="55%" stopColor="#131b25" />
          <stop offset="82%" stopColor="#9fb3c8" />
          <stop offset="100%" stopColor="#1d2836" />
        </linearGradient>
        <linearGradient id="mrdn-ch-shim-b" x1="0" y1="420" x2="540" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.92)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>

      {/* Rear stem diving underneath */}
      <path
        d="M-30 338 C64 252, 168 184, 276 218 C362 246, 398 352, 342 465"
        stroke="url(#mrdn-ch-back-b)"
        strokeWidth="62"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M-30 338 C64 252, 168 184, 276 218 C362 246, 398 352, 342 465"
        stroke="#0f151d"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Primary foreground chrome loop arching up from bottom-left */}
      <path
        d="M-24 236 C78 130, 214 84, 326 146 C432 204, 464 334, 408 468"
        stroke="#0e151d"
        strokeWidth="92"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M-24 236 C78 130, 214 84, 326 146 C432 204, 464 334, 408 468"
        stroke="url(#mrdn-ch-outer-b)"
        strokeWidth="84"
        strokeLinecap="round"
      />
      <path
        d="M-20 232 C80 128, 212 88, 322 148 C422 204, 452 328, 398 462"
        stroke="url(#mrdn-ch-core-b)"
        strokeWidth="50"
        strokeLinecap="round"
      />
      {/* Dark metallic reflection crease */}
      <path
        d="M-12 246 C86 148, 210 112, 314 166 C404 214, 434 328, 386 454"
        stroke="#0e161f"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Crisp specular white ridge */}
      <path
        d="M-14 214 C86 112, 212 74, 318 128 C410 176, 444 282, 412 396"
        stroke="#ffffff"
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M84 148 C154 102, 248 92, 326 138"
        stroke="#eef6ff"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.94"
      />
      {/* Sweeping metallic shimmer */}
      <path
        d="M-24 236 C78 130, 214 84, 326 146 C432 204, 464 334, 408 468"
        stroke="url(#mrdn-ch-shim-b)"
        strokeWidth="13"
        strokeLinecap="round"
        className="mrdn-chrome-shimmer"
      />
    </svg>
  );
}

export function InviteGateWelcome({
  isDark = false,
  onEmailPasswordAuth,
  onEnterApp,
  isExiting = false,
  authRequired = false,
  onGoogleAuth,
}: InviteGateWelcomeProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'sign-in' | 'create-account'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // Interactive slide-to-enter state
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLButtonElement | null>(null);
  const dragStartXRef = useRef(0);
  const dragMovedRef = useRef(false);
  const isDraggingRef = useRef(false);
  const maxDragRef = useRef(0);
  const skipNextClickRef = useRef(false);

  // Desktop mouse parallax refs (zero React re-renders for 120fps motion)
  const topParallaxRef = useRef<HTMLDivElement | null>(null);
  const bottomParallaxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && sheetOpen && !isLoading && !authRequired) {
        setSheetOpen(false);
        setErrorMsg(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen, isLoading, authRequired]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
    const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    if (topParallaxRef.current) {
      topParallaxRef.current.style.transform = `translate3d(${(-nx * 26).toFixed(1)}px, ${(-ny * 20).toFixed(1)}px, 0)`;
    }
    if (bottomParallaxRef.current) {
      bottomParallaxRef.current.style.transform = `translate3d(${(nx * 24).toFixed(1)}px, ${(ny * 18).toFixed(1)}px, 0)`;
    }
  }, []);

  const handleOpenSheet = useCallback(() => {
    playIntroSound();
    setErrorMsg(null);
    setSheetOpen(true);
    setDragX(0);
    setIsDragging(false);
    isDraggingRef.current = false;
  }, []);

  const computeMaxDrag = () => {
    const trackW = trackRef.current?.clientWidth ?? 320;
    const pillW = pillRef.current?.clientWidth ?? 164;
    return Math.max(0, trackW - pillW - 12);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragStartXRef.current = e.clientX;
    dragMovedRef.current = false;
    isDraggingRef.current = true;
    maxDragRef.current = computeMaxDrag();
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic or unsupported pointer capture environments
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggingRef.current) return;
    const delta = e.clientX - dragStartXRef.current;
    if (Math.abs(delta) > 6) dragMovedRef.current = true;
    const clamped = Math.max(0, Math.min(maxDragRef.current, delta));
    setDragX(clamped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
    const max = maxDragRef.current || computeMaxDrag();
    const shouldComplete = !dragMovedRef.current || dragX >= max * 0.85;
    skipNextClickRef.current = true;
    if (shouldComplete) {
      setDragX(max);
      window.setTimeout(() => handleOpenSheet(), 130);
    } else {
      setDragX(0);
    }
  };

  const handlePillClick = () => {
    if (skipNextClickRef.current) {
      skipNextClickRef.current = false;
      return;
    }
    const max = computeMaxDrag();
    setDragX(max);
    window.setTimeout(() => handleOpenSheet(), 130);
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setShakeKey((k) => k + 1);
  };

  const handleEmailPasswordAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const result = await onEmailPasswordAuth(email.trim(), password, authMode);
      if (!result.valid) {
        triggerError(result.error ?? 'Authentication failed. Please try again.');
        setIsLoading(false);
        return;
      }
      if (!authRequired) setSheetOpen(false);
      setPassword('');
      setIsLoading(false);
      onEnterApp();
    } catch (error) {
      triggerError(
        error instanceof Error ? error.message : 'Could not complete sign-in. Please try again.'
      );
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (isLoading) return;
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const result = await onGoogleAuth();
      if (!result.valid) {
        triggerError(result.error ?? 'Google sign-in failed. Please try again.');
        return;
      }
      if (!authRequired) setSheetOpen(false);
      onEnterApp();
    } catch (error) {
      const errorRecord = typeof error === 'object' && error !== null ? error : {};
      const code =
        'code' in errorRecord && typeof errorRecord.code === 'string' ? errorRecord.code : '';
      const message =
        'message' in errorRecord && typeof errorRecord.message === 'string'
          ? errorRecord.message
          : '';
      triggerError(`${code || 'no-code'}: ${message || JSON.stringify(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`relative flex h-[100dvh] w-full flex-col justify-between overflow-hidden overscroll-none antialiased transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isDark
          ? 'bg-[#1B1E23] text-[#F2F0EC]'
          : 'bg-gradient-to-br from-[#FFA586]/45 via-[#F3E7E2] to-[#E8D7CE] text-[#161E2F]'
      } ${
        isExiting
          ? 'scale-[1.06] opacity-0'
          : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle theme-matched ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at 50% 48%, rgba(82,94,102,0.18) 0%, rgba(16,20,26,0.45) 100%)'
            : 'radial-gradient(ellipse at 25% 20%, rgba(255,165,134,0.38) 0%, transparent 60%), radial-gradient(ellipse at 85% 80%, rgba(255,255,255,0.55) 0%, transparent 65%)',
        }}
      />

      {/* Top-Right Liquid-Chrome Sculpture with Mouse Parallax */}
      <div
        ref={topParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -right-[36%] -top-[16%] z-0 h-[40vh] w-[90vw] opacity-70 transition-transform duration-300 ease-out sm:-right-[8%] sm:-top-[8%] sm:h-[52vh] sm:w-[68vw] sm:opacity-100 lg:-right-[4%] lg:-top-[10%] lg:h-[62vh] lg:w-[46vw]"
      >
        <div className="mrdn-chrome-top h-full w-full">
          <ChromeLoopTop />
        </div>
      </div>

      {/* Bottom-Left Liquid-Chrome Sculpture with Mouse Parallax */}
      <div
        ref={bottomParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[6%] -left-[18%] z-0 h-[42vh] w-[98vw] transition-transform duration-300 ease-out sm:-bottom-[8%] sm:-left-[10%] sm:h-[50vh] sm:w-[68vw] lg:-bottom-[12%] lg:-left-[6%] lg:h-[60vh] lg:w-[46vw]"
      >
        <div className="mrdn-chrome-bottom h-full w-full">
          <ChromeLoopBottom />
        </div>
      </div>

      {/* Top Minimal Centered Brand Mark */}
      <header className="mrdn-fade-up-1 relative z-10 flex shrink-0 items-center justify-center pt-[calc(1.75rem+env(safe-area-inset-top))]">
        <div
          className={`flex items-center gap-2.5 text-[15px] tracking-wide ${
            isDark ? 'text-[#F2F0EC]/90' : 'text-[#161E2F]'
          }`}
        >
          <MeridianLogo sizeClassName="w-8 h-8" />
          <span
            className={`font-[var(--font-display)] font-semibold tracking-wide ${
              isDark ? 'text-[#F2F0EC]' : 'text-[#161E2F]'
            }`}
          >
            Meridian
          </span>
        </div>
      </header>

      {/* Center Hero Headline & Subtitle */}
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 text-center">
        <h1
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          className={`mrdn-fade-up-2 text-[clamp(2.35rem,7vw,3.85rem)] font-extrabold leading-[1.03] tracking-[-0.035em] ${
            isDark
              ? 'text-[#F2F0EC] drop-shadow-[0_4px_24px_rgba(12,18,26,0.3)]'
              : 'text-[#161E2F] drop-shadow-[0_2px_12px_rgba(255,255,255,0.65)]'
          }`}
        >
          Your world, live in one place
        </h1>

        <p
          className={`mrdn-fade-up-3 mt-4 max-w-[390px] text-[15.5px] leading-[1.55] sm:text-[16.5px] ${
            isDark ? 'text-[#B6B0A4]' : 'text-[#384358]'
          }`}
        >
          Private rooms, crystal-clear calls, live merisnap, watch-together, and inbuilt games —
          built for real moments.
        </p>
      </main>

      {/* Bottom Slide-to-Enter Capsule Track */}
      <div className="mrdn-fade-up-4 relative z-10 mx-auto w-full max-w-[440px] shrink-0 px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:pb-10">
        <div
          ref={trackRef}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleOpenSheet();
          }}
          className={`relative flex h-14 w-full touch-none select-none items-center rounded-full border p-1.5 backdrop-blur-xl ${
            isDark
              ? 'border-white/[0.10] bg-[#2B343B]/90 text-[#F2F0EC] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.6)]'
              : 'border-white/70 bg-white/85 text-[#161E2F] shadow-[0_18px_45px_-14px_rgba(22,30,47,0.18)]'
          }`}
        >
          {/* Three sweeping chevron arrows on the right */}
          <div
            aria-hidden="true"
            onClick={() => handleOpenSheet()}
            className={`ml-auto flex cursor-pointer items-center pr-6 ${
              isDark ? 'text-[#B6B0A4]' : 'text-[#384358]'
            }`}
          >
            <ChevronRight className="mrdn-chevron-1 h-5 w-5 stroke-[2]" />
            <ChevronRight className="mrdn-chevron-2 -ml-1.5 h-5 w-5 stroke-[2]" />
            <ChevronRight className="mrdn-chevron-3 -ml-1.5 h-5 w-5 stroke-[2]" />
          </div>

          {/* Draggable & Clickable Pill Handle with smooth spring snap-back */}
          <button
            ref={pillRef}
            type="button"
            onClick={handlePillClick}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              transform: `translate3d(${dragX}px, 0, 0)`,
              transition: isDragging
                ? 'none'
                : 'transform 420ms cubic-bezier(0.34, 1.4, 0.64, 1)',
            }}
            className={`absolute bottom-1.5 left-1.5 top-1.5 flex touch-none cursor-grab items-center justify-center rounded-full px-8 text-[15px] font-semibold tracking-tight active:cursor-grabbing sm:px-10 ${
              isDark
                ? 'bg-[#B6B0A4] text-[#1B1E23] shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                : 'bg-[#161E2F] text-white shadow-[0_8px_24px_rgba(22,30,47,0.22)]'
            }`}
          >
            Get started
          </button>
        </div>

        <p
          className={`mt-3 text-center text-[12px] ${
            isDark ? 'text-[#B6B0A4]/80' : 'text-[#384358]'
          }`}
        >
          Slide or tap to continue
        </p>
      </div>

      {/* Frosted-Glass Firebase Auth Sheet */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to Meridian"
          onClick={() => {
            if (!isLoading && !authRequired) {
              setSheetOpen(false);
              setErrorMsg(null);
            }
          }}
          className={`mrdn-backdrop-in fixed inset-0 z-40 flex items-end justify-center backdrop-blur-sm sm:items-center sm:p-5 ${
            isDark ? 'bg-[#1B1E23]/75' : 'bg-[#161E2F]/25'
          }`}
        >
          <div
            key={shakeKey}
            onClick={(e) => e.stopPropagation()}
            className={`mrdn-sheet-up relative w-full max-w-[400px] rounded-t-[32px] border px-6 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-5 backdrop-blur-xl sm:rounded-[32px] sm:pb-6 ${
              isDark
                ? 'border-white/[0.10] bg-[#2B343B]/95 text-[#F2F0EC] shadow-[0_28px_90px_rgba(0,0,0,0.65)]'
                : 'border-white/70 bg-white/90 text-[#161E2F] shadow-[0_28px_90px_rgba(22,30,47,0.22)]'
            } ${errorMsg ? 'mrdn-shake' : ''}`}
          >
            {/* Mobile grab bar */}
            <div
              aria-hidden="true"
              className={`mx-auto mb-4 h-1 w-10 rounded-full sm:hidden ${
                isDark ? 'bg-white/20' : 'bg-[#161E2F]/15'
              }`}
            />

            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2
                  style={{ fontFamily: 'var(--font-display)' }}
                  className={`text-[20px] font-bold tracking-tight ${
                    isDark ? 'text-[#F2F0EC]' : 'text-[#161E2F]'
                  }`}
                >
                  {authMode === 'sign-in' ? 'Continue to Meridian' : 'Create your account'}
                </h2>
                <p className={`mt-0.5 text-[13px] ${isDark ? 'text-[#B6B0A4]' : 'text-[#384358]'}`}>
                  {authMode === 'sign-in'
                    ? 'Sign in with your email and password.'
                    : 'Create an account to start your Meridian profile.'}
                </p>
              </div>

              {!authRequired && (
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    setErrorMsg(null);
                  }}
                  disabled={isLoading}
                  aria-label="Close sign-in sheet"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${
                    isDark
                      ? 'bg-white/10 text-[#F2F0EC]/80 hover:bg-white/20 hover:text-white'
                      : 'bg-[#161E2F]/[0.07] text-[#384358] hover:bg-[#161E2F]/[0.12] hover:text-[#161E2F]'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleEmailPasswordAuth} className="space-y-3">
              <button
                type="button"
                onClick={() => void handleGoogleAuth()}
                disabled={isLoading}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[#161E2F]/[0.12] bg-white px-4 text-[13.5px] font-semibold text-[#161E2F] transition-colors hover:bg-[#F7F7F7] disabled:opacity-60 dark:border-white/[0.12]"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44a5.5 5.5 0 0 1-2.39 3.61v2.95h3.88c2.27-2.09 3.56-5.17 3.56-8.8Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.96-1.08 7.95-2.93l-3.88-2.95c-1.08.72-2.46 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.04A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.32a7.2 7.2 0 0 1 0-4.64V6.64H1.27a12 12 0 0 0 0 10.72l4-3.04Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.73c1.77 0 3.35.61 4.6 1.82l3.45-3.45A11.54 11.54 0 0 0 12 0 12 12 0 0 0 1.27 6.64l4 3.04C6.22 6.84 8.87 4.73 12 4.73Z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>
              <div className="flex items-center gap-3 py-1 text-[11px] text-[#384358]/70 dark:text-[#B6B0A4]/65">
                <span className="h-px flex-1 bg-[#161E2F]/10 dark:bg-white/10" />
                <span>or continue with email</span>
                <span className="h-px flex-1 bg-[#161E2F]/10 dark:bg-white/10" />
              </div>
              <label className="block space-y-1.5">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? 'text-[#B6B0A4]' : 'text-[#384358]'}`}>
                  Email
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  disabled={isLoading}
                  className={`h-11 w-full rounded-xl border px-3.5 text-[14px] outline-none transition-colors disabled:opacity-60 ${
                    isDark
                      ? 'border-white/[0.10] bg-[#1B1E23] text-[#F2F0EC] placeholder:text-[#B6B0A4]/55 focus:border-white/30'
                      : 'border-[#161E2F]/[0.10] bg-white text-[#161E2F] placeholder:text-[#384358]/55 focus:border-[#161E2F]/35'
                  }`}
                />
              </label>
              <label className="block space-y-1.5">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? 'text-[#B6B0A4]' : 'text-[#384358]'}`}>
                  Password
                </span>
                <input
                  type="password"
                  autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'}
                  minLength={6}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  disabled={isLoading}
                  className={`h-11 w-full rounded-xl border px-3.5 text-[14px] outline-none transition-colors disabled:opacity-60 ${
                    isDark
                      ? 'border-white/[0.10] bg-[#1B1E23] text-[#F2F0EC] placeholder:text-[#B6B0A4]/55 focus:border-white/30'
                      : 'border-[#161E2F]/[0.10] bg-white text-[#161E2F] placeholder:text-[#384358]/55 focus:border-[#161E2F]/35'
                  }`}
                />
              </label>

              {errorMsg && (
                <p role="alert" className="pt-1 text-center text-[12.5px] font-medium text-red-300">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className={`flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-[14.5px] font-semibold transition-[transform,opacity] active:scale-[0.985] disabled:opacity-75 ${
                  isDark
                    ? 'bg-[#F2F0EC] text-[#1B1E23]'
                    : 'bg-[#161E2F] text-white'
                }`}
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isLoading
                    ? 'Please wait...'
                    : authMode === 'sign-in'
                      ? 'Sign In'
                      : 'Create Account'}
                </span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setAuthMode((mode) => (mode === 'sign-in' ? 'create-account' : 'sign-in'));
                  setErrorMsg(null);
                }}
                className={`w-full py-1 text-[12.5px] font-medium transition-colors disabled:opacity-50 ${
                  isDark ? 'text-[#B6B0A4] hover:text-[#F2F0EC]' : 'text-[#384358] hover:text-[#161E2F]'
                }`}
              >
                {authMode === 'sign-in'
                  ? 'New to Meridian? Create an account'
                  : 'Already have an account? Sign in'}
              </button>

              <p className="pt-2 text-center text-[12px] text-white/55">
                Your account keeps your profile, conversations, and rooms in sync.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
