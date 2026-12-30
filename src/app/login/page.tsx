'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { MeridianLogo } from '@/src/components/MeridianLogo';

export type OAuthProvider = 'google' | 'discord';

export interface LoginPageProps {
  /** Optional callback triggered after the 400ms demo loading state to enter the workspace. */
  onAuthenticated?: (provider: OAuthProvider) => void;
  /** When true, plays the forward-scale blur portal exit transition. */
  isExiting?: boolean;
}

// Sparse ambient micro-starlight dots drifting gently on the outer flanks
const AMBIENT_PARTICLES = [
  { left: '7%', top: '76%', size: 1.5, opacity: 0.28, duration: '18s', delay: '-2s' },
  { left: '12%', top: '42%', size: 1, opacity: 0.22, duration: '24s', delay: '-9s' },
  { left: '18%', top: '86%', size: 2, opacity: 0.16, duration: '21s', delay: '-5s' },
  { left: '23%', top: '26%', size: 1, opacity: 0.24, duration: '26s', delay: '-14s' },
  { left: '15%', top: '60%', size: 1.5, opacity: 0.18, duration: '22s', delay: '-11s' },
  { left: '77%', top: '78%', size: 1, opacity: 0.24, duration: '23s', delay: '-4s' },
  { left: '83%', top: '34%', size: 1.5, opacity: 0.26, duration: '19s', delay: '-12s' },
  { left: '89%', top: '66%', size: 1, opacity: 0.2, duration: '25s', delay: '-7s' },
  { left: '92%', top: '24%', size: 2, opacity: 0.14, duration: '27s', delay: '-16s' },
  { left: '80%', top: '52%', size: 1, opacity: 0.22, duration: '20s', delay: '-3s' },
] as const;

// Ultra-fine SVG fractal noise grain encoded inline for physical obsidian surface texture
const GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

function GoogleIcon({ className = 'h-[17px] w-[17px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M21.805 10.023H12.18v3.955h5.524c-.238 1.273-.961 2.352-2.047 3.078v2.555h3.309c1.937-1.785 3.054-4.414 3.054-7.535 0-.719-.066-1.414-.215-2.053Z" />
      <path d="M12.18 22c2.762 0 5.078-.914 6.77-2.48l-3.31-2.555c-.914.613-2.086.977-3.46.977-2.66 0-4.918-1.797-5.727-4.215H3.035v2.641C4.719 19.711 8.176 22 12.18 22Z" />
      <path d="M6.453 13.727a6.12 6.12 0 0 1-.32-1.926c0-.668.117-1.316.32-1.926V7.234H3.035A10.18 10.18 0 0 0 2 11.801c0 1.645.395 3.199 1.035 4.566l3.418-2.64Z" />
      <path d="M12.18 5.66c1.504 0 2.852.516 3.914 1.531l2.938-2.937C17.25 2.59 14.938 1.6 12.18 1.6c-4.004 0-7.461 2.289-9.145 5.634l3.418 2.64c.809-2.417 3.067-4.214 5.727-4.214Z" />
    </svg>
  );
}

function DiscordIcon({ className = 'h-[17px] w-[17px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

const KEYFRAME_STYLES = `
  @keyframes meridian-glow-in {
    0% { opacity: 0; transform: scale(0.96); }
    100% { opacity: 1; transform: scale(1); }
  }

  @keyframes meridian-horizon-in {
    0% { opacity: 0; transform: scale(0.975); }
    100% { opacity: 0.34; transform: scale(1); }
  }

  @keyframes meridian-crest-pulse {
    0% { stroke-dashoffset: 580; opacity: 0; }
    16% { opacity: 0.95; }
    82% { opacity: 0.9; }
    100% { stroke-dashoffset: -1580; opacity: 0; }
  }

  @keyframes meridian-aurora-top {
    0% { transform: translate3d(-50%, 0%, 0) scale(1); opacity: 0.92; }
    50% { transform: translate3d(-46%, 4%, 0) scale(1.06); opacity: 1; }
    100% { transform: translate3d(-54%, 2%, 0) scale(0.95); opacity: 0.8; }
  }

  @keyframes meridian-aurora-bottom {
    0% { transform: translate3d(-50%, 0%, 0) scale(1); opacity: 0.85; }
    50% { transform: translate3d(-55%, -5%, 0) scale(1.07); opacity: 1; }
    100% { transform: translate3d(-46%, -2%, 0) scale(0.96); opacity: 0.78; }
  }

  @keyframes meridian-particle-drift {
    0% { transform: translate3d(0, 24px, 0); opacity: 0; }
    20% { opacity: var(--p-opacity, 0.22); }
    80% { opacity: var(--p-opacity, 0.22); }
    100% { transform: translate3d(0, -88px, 0); opacity: 0; }
  }

  @keyframes meridian-card-in {
    0% { opacity: 0; transform: translate3d(0, 16px, 0) scale(0.985); filter: blur(5px); }
    100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0); }
  }

  @keyframes meridian-edge-beam {
    0%, 10% { transform: translate3d(-110%, 0, 0); opacity: 0; }
    22% { opacity: 1; }
    52% { opacity: 0.9; }
    68%, 100% { transform: translate3d(210%, 0, 0); opacity: 0; }
  }

  @keyframes meridian-logo-in {
    0% { opacity: 0; transform: scale(0.88); filter: blur(4px); }
    100% { opacity: 1; transform: scale(1); filter: blur(0); }
  }

  @keyframes meridian-lens-breathe {
    0%, 100% { opacity: 0.7; transform: scale(0.96); }
    50% { opacity: 1; transform: scale(1.06); }
  }

  @keyframes meridian-halo-sheen {
    0% { transform: rotate(-130deg); opacity: 0; }
    25% { opacity: 0.9; }
    70% { opacity: 0.45; }
    100% { transform: rotate(230deg); opacity: 0; }
  }

  @keyframes meridian-item-in {
    0% { opacity: 0; transform: translate3d(0, 8px, 0); }
    100% { opacity: 1; transform: translate3d(0, 0, 0); }
  }

  @keyframes meridian-dot-breathe {
    0%, 100% { opacity: 0.95; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.85); }
  }

  .mrdn-glow-in { animation: meridian-glow-in 1000ms cubic-bezier(0.22, 1, 0.36, 1) both; }
  .mrdn-horizon-in { animation: meridian-horizon-in 950ms cubic-bezier(0.22, 1, 0.36, 1) both; }
  .mrdn-crest-pulse {
    stroke-dasharray: 340 1900;
    animation: meridian-crest-pulse 14s cubic-bezier(0.42, 0, 0.58, 1) 450ms infinite;
  }
  .mrdn-aurora-top { animation: meridian-aurora-top 20s ease-in-out infinite alternate; will-change: transform, opacity; }
  .mrdn-aurora-bottom { animation: meridian-aurora-bottom 24s ease-in-out infinite alternate; will-change: transform, opacity; }
  .mrdn-particle { animation: meridian-particle-drift var(--p-duration, 22s) linear var(--p-delay, 0s) infinite; will-change: transform, opacity; }
  .mrdn-card-in { animation: meridian-card-in 650ms cubic-bezier(0.22, 1, 0.36, 1) 120ms both; }
  .mrdn-edge-beam { animation: meridian-edge-beam 6.8s cubic-bezier(0.4, 0, 0.2, 1) 900ms infinite; will-change: transform, opacity; }
  .mrdn-logo-in { animation: meridian-logo-in 580ms cubic-bezier(0.22, 1, 0.36, 1) 220ms both; }
  .mrdn-lens-breathe { animation: meridian-lens-breathe 5.8s ease-in-out infinite; will-change: transform, opacity; }
  .mrdn-halo-sheen { animation: meridian-halo-sheen 1200ms cubic-bezier(0.22, 1, 0.36, 1) 340ms both; }
  .mrdn-stagger-title { animation: meridian-item-in 460ms cubic-bezier(0.22, 1, 0.36, 1) 360ms both; }
  .mrdn-stagger-google { animation: meridian-item-in 420ms cubic-bezier(0.22, 1, 0.36, 1) 460ms both; }
  .mrdn-stagger-discord { animation: meridian-item-in 420ms cubic-bezier(0.22, 1, 0.36, 1) 530ms both; }
  .mrdn-stagger-footer { animation: meridian-item-in 420ms cubic-bezier(0.22, 1, 0.36, 1) 620ms both; }
  .mrdn-dot-breathe { animation: meridian-dot-breathe 2.8s ease-in-out infinite; }

  .mrdn-grain-mask {
    mask-image: radial-gradient(ellipse 88% 82% at 50% 50%, #000 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);
    -webkit-mask-image: radial-gradient(ellipse 88% 82% at 50% 50%, #000 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);
  }

  .mrdn-spotlight-border {
    background: radial-gradient(
      270px circle at var(--spot-x, 50%) var(--spot-y, 0%),
      rgba(224, 231, 255, 0.55) 0%,
      rgba(99, 102, 241, 0.24) 34%,
      rgba(56, 189, 248, 0.1) 52%,
      transparent 72%
    );
    padding: 1px;
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
  }

  .mrdn-spotlight-surface {
    background: radial-gradient(
      360px circle at var(--spot-x, 50%) var(--spot-y, 0%),
      rgba(255, 255, 255, 0.06) 0%,
      rgba(99, 102, 241, 0.03) 40%,
      transparent 72%
    );
  }

  .mrdn-btn-sheen {
    transform: translate3d(-125%, 0, 0) skewX(-18deg);
    transition: transform 660ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease;
  }

  .group:hover:not(:disabled) .mrdn-btn-sheen {
    transform: translate3d(250%, 0, 0) skewX(-18deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .mrdn-glow-in,
    .mrdn-logo-in,
    .mrdn-card-in,
    .mrdn-stagger-title,
    .mrdn-stagger-google,
    .mrdn-stagger-discord,
    .mrdn-stagger-footer {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
      filter: none !important;
    }

    .mrdn-horizon-in { animation: none !important; opacity: 0.34 !important; transform: none !important; }
    .mrdn-crest-pulse,
    .mrdn-aurora-top,
    .mrdn-aurora-bottom,
    .mrdn-particle,
    .mrdn-edge-beam,
    .mrdn-lens-breathe,
    .mrdn-dot-breathe { animation: none !important; }
    .mrdn-particle,
    .mrdn-crest-pulse,
    .mrdn-edge-beam,
    .mrdn-halo-sheen,
    .mrdn-btn-sheen { opacity: 0 !important; transition: none !important; }
    .mrdn-spotlight-border,
    .mrdn-spotlight-surface { transition: none !important; }
  }
`;

export default function LoginPage({ onAuthenticated, isExiting = false }: LoginPageProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const authTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<OAuthProvider | null>(null);
  const [isCardHovered, setIsCardHovered] = useState(false);

  useEffect(() => {
    return () => {
      if (authTimerRef.current !== null) {
        window.clearTimeout(authTimerRef.current);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleCardMouseMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    pointerRef.current = { x: event.clientX, y: event.clientY };
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const node = cardRef.current;
      const pos = pointerRef.current;
      if (!node || !pos) return;
      const rect = node.getBoundingClientRect();
      node.style.setProperty('--spot-x', `${pos.x - rect.left}px`);
      node.style.setProperty('--spot-y', `${pos.y - rect.top}px`);
    });
  }, []);

  /**
   * Wire Supabase Auth OAuth here (Google & Discord only).
   *
   * Example Next.js App Router implementation:
   * ```ts
   * import { createBrowserClient } from '@supabase/ssr';
   *
   * const supabase = createBrowserClient(
   *   process.env.NEXT_PUBLIC_SUPABASE_URL!,
   *   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
   * );
   *
   * const { error } = await supabase.auth.signInWithOAuth({
   *   provider,
   *   options: {
   *     redirectTo: `${window.location.origin}/auth/callback`,
   *   },
   * });
   *
   * if (error) {
   *   setError(error.message);
   *   setLoadingProvider(null);
   * }
   * ```
   */
  const handleOAuth = useCallback(
    async (provider: OAuthProvider) => {
      if (loadingProvider !== null || isExiting) return;

      setError(null);
      setLoadingProvider(provider);

      // TODO(supabase): Replace this 400ms preview handoff with supabase.auth.signInWithOAuth(...)
      if (authTimerRef.current !== null) {
        window.clearTimeout(authTimerRef.current);
      }

      authTimerRef.current = window.setTimeout(() => {
        if (onAuthenticated) {
          onAuthenticated(provider);
        } else {
          setLoadingProvider(null);
        }
      }, 400);
    },
    [isExiting, loadingProvider, onAuthenticated]
  );

  const isBusy = loadingProvider !== null || isExiting;

  return (
    <main
      className={`fixed inset-0 flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#040406] px-4 py-6 font-sans text-[#F4F4F5] ${
        isExiting ? 'mrdn-portal-out pointer-events-none' : ''
      }`}
    >
      <style>{KEYFRAME_STYLES}</style>

      {/* Ambient aurora blooms */}
      <div aria-hidden="true" className="mrdn-glow-in pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="mrdn-aurora-top absolute left-1/2 top-[-22%] h-[620px] w-[960px] rounded-full blur-[150px]"
          style={{
            background:
              'radial-gradient(ellipse, rgba(99, 102, 241, 0.145) 0%, rgba(79, 70, 229, 0.055) 44%, transparent 74%)',
          }}
        />
        <div
          className="mrdn-aurora-bottom absolute bottom-[-28%] left-1/2 h-[540px] w-[900px] rounded-full blur-[150px]"
          style={{
            background:
              'radial-gradient(ellipse, rgba(56, 189, 248, 0.12) 0%, rgba(99, 102, 241, 0.045) 48%, transparent 76%)',
          }}
        />
      </div>

      {/* Multi-layered orbital meridian arcs */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="mrdn-horizon-in pointer-events-none fixed inset-0 h-full w-full opacity-[0.34]"
      >
        <defs>
          <linearGradient id="mrdn-arc-primary" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#040406" stopOpacity="0" />
            <stop offset="20%" stopColor="#6366f1" stopOpacity="0.32" />
            <stop offset="48%" stopColor="#e2e8f0" stopOpacity="0.95" />
            <stop offset="62%" stopColor="#38bdf8" stopOpacity="0.65" />
            <stop offset="84%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#040406" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mrdn-arc-pulse" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
            <stop offset="38%" stopColor="#6366f1" stopOpacity="0.7" />
            <stop offset="56%" stopColor="#e2e8f0" stopOpacity="1" />
            <stop offset="78%" stopColor="#38bdf8" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mrdn-arc-secondary" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#040406" stopOpacity="0" />
            <stop offset="28%" stopColor="#6366f1" stopOpacity="0.22" />
            <stop offset="52%" stopColor="#c7d2fe" stopOpacity="0.58" />
            <stop offset="78%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#040406" stopOpacity="0" />
          </linearGradient>
          <filter id="mrdn-arc-bloom" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="5.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          d="M -140 690 Q 800 210 1740 690"
          fill="none"
          stroke="url(#mrdn-arc-primary)"
          strokeWidth="1"
          filter="url(#mrdn-arc-bloom)"
        />
        <path
          d="M -140 690 Q 800 210 1740 690"
          fill="none"
          stroke="url(#mrdn-arc-primary)"
          strokeWidth="0.9"
        />
        <path
          d="M -140 690 Q 800 210 1740 690"
          fill="none"
          stroke="url(#mrdn-arc-pulse)"
          strokeWidth="1.6"
          strokeLinecap="round"
          filter="url(#mrdn-arc-bloom)"
          className="mrdn-crest-pulse"
        />
        <ellipse
          cx="800"
          cy="495"
          rx="1020"
          ry="215"
          transform="rotate(-7.5 800 495)"
          fill="none"
          stroke="url(#mrdn-arc-secondary)"
          strokeWidth="0.85"
          opacity="0.58"
        />
      </svg>

      {/* Sparse upward-drifting flank starlight */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {AMBIENT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="mrdn-particle absolute rounded-full bg-indigo-100"
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--p-opacity': p.opacity,
                '--p-duration': p.duration,
                '--p-delay': p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Radial-masked fine grain texture */}
      <div
        aria-hidden="true"
        className="mrdn-grain-mask pointer-events-none fixed inset-0 opacity-[0.03]"
        style={{ backgroundImage: GRAIN_DATA_URI }}
      />

      {/* Precision-milled smoked-glass card */}
      <div
        ref={cardRef}
        onMouseMove={handleCardMouseMove}
        onMouseEnter={() => setIsCardHovered(true)}
        onMouseLeave={() => setIsCardHovered(false)}
        className="mrdn-card-in relative z-10 w-full max-w-[380px] rounded-[28px]"
      >
        {/* Whisper of indigo ambient depth glow beneath card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 left-1/2 h-24 w-[76%] -translate-x-1/2 rounded-full blur-[54px]"
          style={{
            background:
              'radial-gradient(ellipse, rgba(99, 102, 241, 0.32) 0%, rgba(56, 189, 248, 0.1) 55%, transparent 80%)',
          }}
        />

        {/* Flush mouse-tracking 1px hairline border glow */}
        <div
          aria-hidden="true"
          className={`mrdn-spotlight-border pointer-events-none absolute inset-0 z-20 rounded-[28px] transition-opacity duration-300 ${
            isCardHovered ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <section
          aria-labelledby="meridian-signin-title"
          className="mrdn-gpu relative w-full overflow-hidden rounded-[28px] border border-white/[0.1] bg-gradient-to-b from-white/[0.08] via-[#0c0c12]/80 to-[#07070a]/90 p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_0_1px_rgba(255,255,255,0.03),0_32px_100px_-18px_rgba(0,0,0,0.94)] backdrop-blur-xl backdrop-saturate-[160%]"
        >
          {/* Mouse-tracking surface glow */}
          <div
            aria-hidden="true"
            className={`mrdn-spotlight-surface pointer-events-none absolute inset-0 rounded-[28px] transition-opacity duration-300 ${
              isCardHovered ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Top specular hairline & animated silver beam */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
          >
            <div className="mrdn-edge-beam h-full w-[42%] bg-gradient-to-r from-transparent via-indigo-200/85 to-transparent" />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-32"
            style={{
              background:
                'radial-gradient(ellipse 68% 92% at 50% 0%, rgba(99, 102, 241, 0.095) 0%, transparent 74%)',
            }}
          />

          {/* Hero logo stage & typography */}
          <header className="relative flex flex-col items-center text-center">
            <div className="mrdn-logo-in relative mb-5 flex h-[96px] w-[96px] items-center justify-center">
              <div
                aria-hidden="true"
                className="mrdn-lens-breathe pointer-events-none absolute -inset-3 rounded-full blur-xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(99, 102, 241, 0.34) 0%, rgba(56, 189, 248, 0.16) 45%, transparent 74%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
              />
              <div
                aria-hidden="true"
                className="mrdn-halo-sheen pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, transparent 295deg, rgba(255, 255, 255, 0.68) 338deg, transparent 360deg)',
                  maskImage: 'radial-gradient(circle closest-side, transparent 94%, #000 96%, #000 100%)',
                  WebkitMaskImage:
                    'radial-gradient(circle closest-side, transparent 94%, #000 96%, #000 100%)',
                }}
              />

              <div className="relative flex items-center justify-center">
                <MeridianLogo sizeClassName="w-20 h-20" roundedClassName="rounded-2xl" />
              </div>
            </div>

            <div className="mrdn-stagger-title">
              <h1
                id="meridian-signin-title"
                className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-[30px] font-semibold leading-tight tracking-[-0.04em] text-transparent"
              >
                Meridian
              </h1>
              <p className="mt-1.5 whitespace-nowrap text-[13.5px] leading-relaxed tracking-[-0.01em] text-zinc-400">
                Private rooms &amp; live calls.
              </p>
            </div>
          </header>

          {/* Smoothly revealed error alert pill */}
          <div
            aria-live="assertive"
            className={`relative grid transition-[grid-template-rows,opacity,margin] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              error !== null
                ? 'mt-6 grid-rows-[1fr] opacity-100'
                : 'pointer-events-none mt-0 grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              {error !== null && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* High-contrast OAuth action stack */}
          <div className="relative mt-7 space-y-3">
            <div className="mrdn-stagger-google">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleOAuth('google')}
                className="group relative flex h-11 w-full items-center justify-between overflow-hidden rounded-xl bg-white px-4 text-[13.5px] font-medium tracking-[-0.01em] text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_10px_28px_-10px_rgba(255,255,255,0.22)] transition-[background-color,transform,opacity,box-shadow] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-zinc-200 hover:shadow-[0_1px_0_rgba(255,255,255,0.9)_inset,0_14px_34px_-10px_rgba(255,255,255,0.28)] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(255,255,255,0.28)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:bg-white"
              >
                <span
                  aria-hidden="true"
                  className="mrdn-btn-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent"
                />
                <span className="relative flex min-w-0 items-center gap-3 whitespace-nowrap">
                  {loadingProvider === 'google' ? (
                    <Loader2 className="h-[17px] w-[17px] shrink-0 animate-spin text-zinc-900" />
                  ) : (
                    <GoogleIcon className="h-[17px] w-[17px] shrink-0 text-zinc-950" />
                  )}
                  <span className="truncate">
                    {loadingProvider === 'google' ? 'Connecting...' : 'Continue with Google'}
                  </span>
                </span>
                <ArrowRight
                  className={`relative h-4 w-4 shrink-0 text-zinc-500 transition-[transform,color,opacity] duration-150 ${
                    loadingProvider === 'google'
                      ? 'opacity-0'
                      : 'group-hover:translate-x-0.5 group-hover:text-zinc-950'
                  }`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="mrdn-stagger-discord">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleOAuth('discord')}
                className="group relative flex h-11 w-full items-center justify-between overflow-hidden rounded-xl border border-white/[0.12] bg-white/[0.06] px-4 text-[13.5px] font-medium tracking-[-0.01em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-[background-color,border-color,transform,opacity,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-indigo-400/35 hover:bg-white/[0.11] hover:shadow-[inset_0_1px_0_rgba(199,210,254,0.22),0_12px_30px_-10px_rgba(99,102,241,0.38)] focus-visible:border-indigo-400/45 focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(99,102,241,0.18)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-white/[0.12] disabled:hover:bg-white/[0.06]"
              >
                <span
                  aria-hidden="true"
                  className="mrdn-btn-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-indigo-200/[0.22] to-transparent"
                />
                <span className="relative flex min-w-0 items-center gap-3 whitespace-nowrap">
                  {loadingProvider === 'discord' ? (
                    <Loader2 className="h-[17px] w-[17px] shrink-0 animate-spin text-white" />
                  ) : (
                    <DiscordIcon className="h-[17px] w-[17px] shrink-0 text-zinc-200 transition-colors duration-150 group-hover:text-indigo-200" />
                  )}
                  <span className="truncate">
                    {loadingProvider === 'discord' ? 'Connecting...' : 'Continue with Discord'}
                  </span>
                </span>
                <ArrowRight
                  className={`relative h-4 w-4 shrink-0 text-zinc-400 transition-[transform,color,opacity] duration-150 ${
                    loadingProvider === 'discord'
                      ? 'opacity-0'
                      : 'group-hover:translate-x-0.5 group-hover:text-indigo-200'
                  }`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Single clean footer inside card */}
          <footer className="mrdn-stagger-footer relative mt-7 flex items-center justify-center">
            <p className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-400/70">
              <span className="mrdn-dot-breathe h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              <span>Private · Real-time workspace</span>
            </p>
          </footer>
        </section>
      </div>
    </main>
  );
}
