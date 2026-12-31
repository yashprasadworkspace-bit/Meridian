'use client';

import { useEffect, useRef, useState } from 'react';
import { MERIDIAN_LOGO_SRC } from './MeridianLogo';

export interface ReturningUserSplashProps {
  onFinish: () => void;
  /** Optional exit delay in ms before fading out (defaults to 1500ms). */
  holdMs?: number;
}

const EXIT_TRANSITION_MS = 450;
const FAILSAFE_TIMEOUT_MS = 3200;

export function ReturningUserSplash({ onFinish, holdMs = 1500 }: ReturningUserSplashProps) {
  const [isExiting, setIsExiting] = useState(false);
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const finishOnce = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onFinishRef.current();
    };

    const safeHold = Math.max(400, Math.min(holdMs, 2400));

    // Smooth Exit Transition: trigger exit fade & scale
    const exitTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, safeHold);

    // Unmount splash screen cleanly once exit transition finishes
    const unmountTimer = window.setTimeout(() => {
      finishOnce();
    }, safeHold + EXIT_TRANSITION_MS);

    // Hard fail-safe so a returning user can never get stuck on the splash
    const failsafeTimer = window.setTimeout(() => {
      setIsExiting(true);
      finishOnce();
    }, FAILSAFE_TIMEOUT_MS);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
      window.clearTimeout(failsafeTimer);
    };
  }, [holdMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Meridian"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#141517] transition-[transform,opacity] duration-500 ease-in-out select-none ${
        isExiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Ambient glow behind the center logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-56 w-56 rounded-full bg-amber-100/10 blur-3xl"
        style={{
          animation: 'meridian-glow 2.2s ease-in-out infinite',
        }}
      />

      {/* Center Meridian Logo (M.) */}
      <div
        className="relative overflow-hidden rounded-2xl w-20 h-20"
        style={{
          animation:
            'meridian-pop-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards, meridian-pulse 1.4s ease-in-out 0.6s infinite',
        }}
      >
        <img
          src={MERIDIAN_LOGO_SRC}
          alt="Meridian"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-[1.22] object-cover select-none"
        />
        {/* Diagonal light-sheen overlay div */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent w-1/2"
          style={{
            animation: 'meridian-sheen 0.9s ease-in-out 0.55s 1 forwards',
          }}
        />
      </div>

      {/* Bottom Credit Label */}
      <div
        className="absolute bottom-10 flex flex-col items-center gap-0.5 opacity-0 select-none"
        style={{
          animation: 'yp-slide-up 0.5s ease-out 0.25s forwards',
        }}
      >
        <span className="text-xs text-zinc-500 tracking-wide">
          from
        </span>
        <span className="text-base font-semibold tracking-wider text-amber-50/90 font-[var(--font-display)]">
          YP Studio
        </span>
      </div>
    </div>
  );
}
