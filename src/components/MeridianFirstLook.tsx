'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { MeridianLogo } from '@/src/components/MeridianLogo';
import { playIntroSound } from '@/src/lib/sounds';

export interface MeridianFirstLookProps {
  /** Called after the 400ms cinematic exit sequence completes to enter the Sign-In screen. */
  onContinue: () => void;
}

const TAGLINE_LINE_1 = ['Watch', 'together,', 'synced'] as const;
const TAGLINE_LINE_2 = ['with', 'your', 'people'] as const;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EXIT_DURATION_MS = 400;

// Ultra-subtle monochrome film grain data URI (opacity kept at 0.03 in markup)
const FILM_GRAIN_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`;

export function MeridianFirstLook({ onContinue }: MeridianFirstLookProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isLeaving, setIsLeaving] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const handleContinue = useCallback(() => {
    if (isLeaving) return;
    playIntroSound();
    setIsLeaving(true);
    exitTimerRef.current = window.setTimeout(
      () => {
        onContinue();
      },
      prefersReducedMotion ? 120 : EXIT_DURATION_MS
    );
  }, [isLeaving, onContinue, prefersReducedMotion]);

  return (
    <motion.main
      aria-label="Welcome to Meridian"
      initial={false}
      animate={
        isLeaving
          ? {
              opacity: 0,
              filter: prefersReducedMotion ? 'blur(0px)' : 'blur(8px)',
            }
          : {
              opacity: 1,
              filter: 'blur(0px)',
            }
      }
      transition={{ duration: prefersReducedMotion ? 0.12 : 0.4, ease: EASE_OUT }}
      className={`relative flex min-h-[100dvh] w-full select-none flex-col justify-between overflow-hidden bg-[#F2F0EC] px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-[#1B1E23] dark:bg-[#1B1E23] dark:text-[#F2F0EC] ${
        isLeaving ? 'pointer-events-none' : ''
      }`}
    >
      {/* 0.0s - 0.6s: Atmospheric matte backdrop */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#EAE6DE] via-[#EFECE6] to-[#F2F0EC] dark:from-[#2B343B] dark:via-[#20252B] dark:to-[#1B1E23]"
      />

      {/* Soft slow-breathing monochrome radial spotlight behind icon (depth without neon) */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { opacity: 0.65, scale: 0.96 }}
        animate={
          prefersReducedMotion
            ? { opacity: 1, scale: 1 }
            : {
                opacity: [0.65, 1, 0.65],
                scale: [0.96, 1.05, 0.96],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 8,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="pointer-events-none absolute left-1/2 top-[44%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(27,30,35,0.045)_0%,rgba(27,30,35,0)_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(242,240,236,0.045)_0%,rgba(242,240,236,0)_70%)]"
      />

      {/* Ultra-subtle matte film grain overlay */}
      <div
        aria-hidden="true"
        style={{ backgroundImage: FILM_GRAIN_SVG }}
        className="pointer-events-none absolute inset-0 opacity-[0.03] mix-blend-overlay"
      />

      {/* Center Brand Lockup */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
        {/* Logo Entrance + Hairline Landing Ring + Gentle 5s Float + Exit Scale */}
        <motion.div
          initial={false}
          animate={
            isLeaving
              ? { scale: prefersReducedMotion ? 1 : 1.04 }
              : { scale: 1 }
          }
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className="relative mb-6 flex items-center justify-center"
        >
          {/* Crisp 1px hairline ring expanding outward once as the icon lands */}
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{
                opacity: [0, 0.85, 0],
                scale: [0.86, 1.38],
              }}
              transition={{
                delay: 0.85,
                duration: 0.9,
                ease: EASE_OUT,
              }}
              className="pointer-events-none absolute h-24 w-24 rounded-[28px] border border-[#1B1E23]/10 dark:border-white/10"
            />
          )}

          {/* Entrance: fade + scale (0.84 -> 1.0) + vertical settle (12 -> 0) + focus pull blur */}
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, scale: 0.84, y: 12, filter: 'blur(6px)' }
            }
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              filter: 'blur(0px)',
            }}
            transition={{
              delay: prefersReducedMotion ? 0 : 0.45,
              duration: prefersReducedMotion ? 0.15 : 0.72,
              ease: EASE_OUT,
            }}
          >
            {/* Idle: extremely gentle 5s floating motion */}
            <motion.div
              animate={
                prefersReducedMotion || isLeaving
                  ? { y: 0 }
                  : { y: [0, -3, 0] }
              }
              transition={
                prefersReducedMotion || isLeaving
                  ? undefined
                  : {
                      delay: 1.3,
                      duration: 5,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
            >
              <MeridianLogo
                sizeClassName="w-24 h-24"
                roundedClassName="rounded-[24px]"
              />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Wordmark & Tagline container slides down subtly on exit */}
        <motion.div
          initial={false}
          animate={
            isLeaving && !prefersReducedMotion
              ? { y: 10, opacity: 0 }
              : { y: 0, opacity: 1 }
          }
          transition={{ duration: 0.36, ease: EASE_OUT }}
          className="flex flex-col items-center"
        >
          {/* Masked Wordmark Reveal (overflow-hidden, y: 100% -> 0%) */}
          <div className="overflow-hidden py-0.5">
            <motion.h1
              initial={prefersReducedMotion ? false : { y: '100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                delay: prefersReducedMotion ? 0 : 1.05,
                duration: prefersReducedMotion ? 0.15 : 0.62,
                ease: EASE_OUT,
              }}
              className="font-display text-[32px] font-semibold leading-tight tracking-[-0.03em] text-[#1B1E23] dark:text-[#F2F0EC] sm:text-[36px]"
            >
              Meridian
            </motion.h1>
          </div>

          {/* Two-Line Tagline: word-by-word blur(4px)->blur(0px) + y: 8->0 stagger */}
          <p
            aria-label="Watch together, synced with your people"
            className="mt-3 text-[17px] font-normal leading-[1.45] tracking-[-0.01em] text-[#6B6860] dark:text-[#B6B0A4] sm:text-[18px]"
          >
            <span className="block">
              {TAGLINE_LINE_1.map((word, idx) => (
                <React.Fragment key={`line1-${word}`}>
                  <motion.span
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 8, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      delay: prefersReducedMotion ? 0 : 1.65 + idx * 0.18,
                      duration: prefersReducedMotion ? 0.12 : 0.45,
                      ease: EASE_OUT,
                    }}
                    className="inline-block"
                  >
                    {word}
                  </motion.span>
                  {idx < TAGLINE_LINE_1.length - 1 ? ' ' : null}
                </React.Fragment>
              ))}
            </span>
            <span className="block">
              {TAGLINE_LINE_2.map((word, idx) => (
                <React.Fragment key={`line2-${word}`}>
                  <motion.span
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 8, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      delay: prefersReducedMotion
                        ? 0
                        : 1.65 + (TAGLINE_LINE_1.length + idx) * 0.18,
                      duration: prefersReducedMotion ? 0.12 : 0.45,
                      ease: EASE_OUT,
                    }}
                    className="inline-block"
                  >
                    {word}
                  </motion.span>
                  {idx < TAGLINE_LINE_2.length - 1 ? ' ' : null}
                </React.Fragment>
              ))}
            </span>
          </p>
        </motion.div>
      </div>

      {/* Bottom Action Area: Masked slide-up entrance slightly after wordmark */}
      <motion.div
        initial={false}
        animate={
          isLeaving && !prefersReducedMotion
            ? { y: 10, opacity: 0 }
            : { y: 0, opacity: 1 }
        }
        transition={{ duration: 0.34, ease: EASE_OUT }}
        className="relative z-10 mx-auto flex w-full max-w-[340px] flex-col items-center"
      >
        <div className="w-full overflow-hidden py-1">
          <motion.div
            initial={prefersReducedMotion ? false : { y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              delay: prefersReducedMotion ? 0 : 1.32,
              duration: prefersReducedMotion ? 0.15 : 0.58,
              ease: EASE_OUT,
            }}
          >
            <button
              type="button"
              onClick={handleContinue}
              disabled={isLeaving}
              className="group relative inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full bg-[#1B1E23] px-7 text-[15px] font-semibold tracking-[-0.01em] text-[#F2F0EC] transition-[transform,background-color] duration-200 ease-out hover:-translate-y-[1px] hover:bg-[#2B343B] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1E23]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-[#E7E4DE] dark:focus-visible:ring-[#F2F0EC]/60 dark:focus-visible:ring-offset-[#1B1E23] disabled:pointer-events-none"
            >
              {/* Single smooth hover light sweep */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-18deg] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[130%]"
              />
              <span className="relative z-10">Continue to App</span>
              <ArrowRight
                className="relative z-10 h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </button>
          </motion.div>
        </div>

        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: prefersReducedMotion ? 0 : 1.48,
            duration: prefersReducedMotion ? 0.15 : 0.48,
            ease: EASE_OUT,
          }}
          className="mt-3.5 max-w-[280px] text-center text-xs leading-relaxed text-[#6B6860] dark:text-[#B6B0A4]"
        >
          By continuing, you agree to our Privacy Policy and Terms of Use.
        </motion.p>
      </motion.div>
    </motion.main>
  );
}

export default MeridianFirstLook;
