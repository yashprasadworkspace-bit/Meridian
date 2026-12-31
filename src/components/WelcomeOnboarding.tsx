'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Clapperboard,
  Film,
  KeyRound,
  Moon,
  PlusCircle,
  Radio,
  RotateCcw,
  Sun,
  Terminal,
  Tv,
  Users,
  Volume2,
} from 'lucide-react';
import {
  applyThemeToDocument,
  persistTheme,
  readStoredThemePreference,
  resolveEffectiveTheme,
  type ThemeMode,
  type ThemePreference,
} from '@/src/lib/theme';
import { MeridianLogo } from '@/src/components/MeridianLogo';
import { SpotifyConnectCard } from '@/src/components/SpotifyConnectCard';
import type { SpotifyConnectionState } from '@/src/lib/spotify';

export const ONBOARDING_STORAGE_KEY = 'meridian_onboarding_v4_completed';
export const MERIDIAN_PROFILE_STORAGE_KEY = 'meridian_profile';
export const ONBOARDING_PROFILE_STORAGE_KEY = MERIDIAN_PROFILE_STORAGE_KEY;

export type MeridianAccentGlow =
  | 'violet-cyan'
  | 'cinema-gold'
  | 'emerald-sync'
  | 'crimson-premiere';
export type GlassIntensity = 'subtle' | 'frosted';
export type MotionTaste = 'smooth' | 'reduced';
export type WatchVibePreset = 'cozy-chill' | 'hype-squad' | 'focus-cinema';
export type WatchPlatformId = 'youtube' | 'netflix' | 'prime' | 'hotstar';
export type OnboardingSlideNumber = 1 | 2 | 3;

export interface MeridianProfileState {
  userName: string;
  handle: string;
  status: string;
  avatar: string;
  accentGlow: MeridianAccentGlow;
  glassIntensity: GlassIntensity;
  motionTaste: MotionTaste;
  platforms: WatchPlatformId[];
  watchVibe: WatchVibePreset;
  invitesEnabled: boolean;
  countdownSounds: boolean;
  roomMode: 'create' | 'join';
  roomId: string;
}

export type WelcomeOnboardingResult = MeridianProfileState;

export interface WelcomeOnboardingProps {
  onComplete: (data: MeridianProfileState) => void | Promise<void>;
  initialUserName?: string;
  initialSlide?: OnboardingSlideNumber;
  initialProfile?: Partial<MeridianProfileState> | null;
  themePreference?: ThemePreference;
  onChangeTheme?: (pref: ThemePreference) => void;
  spotifyConnection?: SpotifyConnectionState | null;
  onConnectSpotify?: () => void | Promise<void>;
  onDisconnectSpotify?: () => void | Promise<void>;
  onToggleSpotifyShare?: (share: boolean) => void;
}

interface AvatarPreset {
  id: string;
  label: string;
  renderBadge: (initials: string) => React.ReactNode;
}

interface PlatformOption {
  id: WatchPlatformId;
  name: string;
  modeLabel: string;
  renderIcon: () => React.ReactNode;
}

export const DEFAULT_MERIDIAN_PROFILE: MeridianProfileState = {
  userName: '',
  handle: '',
  status: '',
  avatar: 'initials',
  accentGlow: 'violet-cyan',
  glassIntensity: 'subtle',
  motionTaste: 'smooth',
  platforms: ['youtube', 'netflix'],
  watchVibe: 'cozy-chill',
  invitesEnabled: true,
  countdownSounds: true,
  roomMode: 'create',
  roomId: '',
};

export function applyMeridianProfilePreferences(
  profile: Partial<MeridianProfileState> | null | undefined
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.glassIntensity = profile?.glassIntensity === 'frosted' ? 'frosted' : 'subtle';
  root.dataset.reducedMotion = profile?.motionTaste === 'reduced' ? 'true' : 'false';
}

export function readStoredMeridianProfile(): MeridianProfileState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MERIDIAN_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MeridianProfileState>;
    const validPlatforms: WatchPlatformId[] = Array.isArray(parsed.platforms)
      ? parsed.platforms.filter(
          (p): p is WatchPlatformId =>
            p === 'youtube' || p === 'netflix' || p === 'prime' || p === 'hotstar'
        )
      : [];
    return {
      ...DEFAULT_MERIDIAN_PROFILE,
      ...parsed,
      userName:
        typeof parsed.userName === 'string' && parsed.userName.trim()
          ? parsed.userName.trim()
          : DEFAULT_MERIDIAN_PROFILE.userName,
      handle: typeof parsed.handle === 'string' ? parsed.handle.trim().replace(/^@+/, '') : '',
      status:
        typeof parsed.status === 'string' ? parsed.status : DEFAULT_MERIDIAN_PROFILE.status,
      roomId: typeof parsed.roomId === 'string' ? parsed.roomId : DEFAULT_MERIDIAN_PROFILE.roomId,
      platforms:
        validPlatforms.length > 0 ? validPlatforms : DEFAULT_MERIDIAN_PROFILE.platforms,
    };
  } catch {
    return null;
  }
}

const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'initials',
    label: 'Monogram',
    renderBadge: (initials) => (
      <span className="font-mono text-[13px] font-semibold tracking-wider text-[#1B1E23] dark:text-[#F2F0EC]">
        {initials}
      </span>
    ),
  },
  {
    id: 'night-owl',
    label: 'Night',
    renderBadge: () => (
      <Moon className="h-[18px] w-[18px] text-[#1B1E23] dark:text-[#F2F0EC]" strokeWidth={1.65} />
    ),
  },
  {
    id: 'cinephile',
    label: 'Cinema',
    renderBadge: () => (
      <Film className="h-[18px] w-[18px] text-[#1B1E23] dark:text-[#F2F0EC]" strokeWidth={1.65} />
    ),
  },
  {
    id: 'stream-surfer',
    label: 'Live',
    renderBadge: () => (
      <Radio className="h-[18px] w-[18px] text-[#1B1E23] dark:text-[#F2F0EC]" strokeWidth={1.65} />
    ),
  },
  {
    id: 'techie',
    label: 'Studio',
    renderBadge: () => (
      <Terminal className="h-[18px] w-[18px] text-[#1B1E23] dark:text-[#F2F0EC]" strokeWidth={1.65} />
    ),
  },
  {
    id: 'director',
    label: 'Director',
    renderBadge: () => (
      <Clapperboard className="h-[18px] w-[18px] text-[#1B1E23] dark:text-[#F2F0EC]" strokeWidth={1.65} />
    ),
  },
];

const STREAMING_PLATFORMS: PlatformOption[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    modeLabel: 'In-App Sync',
    renderIcon: () => (
      <svg viewBox="0 0 40 40" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-xl">
        <rect width="40" height="40" rx="10" fill="#FFFFFF" />
        <path
          d="M32.6 14.3C32.3 13.1 31.4 12.2 30.2 11.9C28.1 11.3 20 11.3 20 11.3C20 11.3 11.9 11.3 9.8 11.9C8.6 12.2 7.7 13.1 7.4 14.3C6.8 16.4 6.8 20 6.8 20C6.8 20 6.8 23.6 7.4 25.7C7.7 26.9 8.6 27.8 9.8 28.1C11.9 28.7 20 28.7 20 28.7C20 28.7 28.1 28.7 30.2 28.1C31.4 27.8 32.3 26.9 32.6 25.7C33.2 23.6 33.2 20 33.2 20C33.2 20 33.2 16.4 32.6 14.3Z"
          fill="#FF0000"
        />
        <path d="M17.4 23.8L24.2 20L17.4 16.2V23.8Z" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: 'netflix',
    name: 'Netflix',
    modeLabel: 'App Redirect',
    renderIcon: () => (
      <svg viewBox="0 0 40 40" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-xl">
        <rect width="40" height="40" rx="10" fill="#08080A" />
        <defs>
          <linearGradient
            id="mrdn-onb-nf-l"
            x1="12"
            y1="8"
            x2="17"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#B20710" />
            <stop offset="100%" stopColor="#8E050B" />
          </linearGradient>
          <linearGradient
            id="mrdn-onb-nf-r"
            x1="23"
            y1="8"
            x2="28"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#B20710" />
            <stop offset="100%" stopColor="#8E050B" />
          </linearGradient>
          <linearGradient
            id="mrdn-onb-nf-c"
            x1="12"
            y1="8"
            x2="28"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F40612" />
            <stop offset="100%" stopColor="#D60711" />
          </linearGradient>
        </defs>
        <path
          d="M12.2 8.2H16.8V31.3C15.2 31.4 13.7 31.6 12.2 31.8V8.2Z"
          fill="url(#mrdn-onb-nf-l)"
        />
        <path
          d="M23.2 8.2H27.8V31.8C26.3 31.6 24.8 31.4 23.2 31.3V8.2Z"
          fill="url(#mrdn-onb-nf-r)"
        />
        <path
          d="M12.2 8.2H17.1L27.8 31.8C26.1 31.5 24.4 31.3 22.8 31.2L12.2 8.2Z"
          fill="url(#mrdn-onb-nf-c)"
        />
      </svg>
    ),
  },
  {
    id: 'prime',
    name: 'Prime Video',
    modeLabel: 'App Redirect',
    renderIcon: () => (
      <svg viewBox="0 0 40 40" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-xl">
        <rect width="40" height="40" rx="10" fill="#00A8E1" />
        <text
          x="20"
          y="16.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10.2"
          fontWeight="700"
          fontFamily="system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
          letterSpacing="-0.2"
        >
          prime
        </text>
        <text
          x="20"
          y="25.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10.2"
          fontWeight="700"
          fontFamily="system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
          letterSpacing="-0.2"
        >
          video
        </text>
        <path
          d="M9.6 29.2C15.8 33.1 23.6 33.1 29.6 29.2"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M27.4 28.4L30.5 28.7L29.7 31.7"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    ),
  },
  {
    id: 'hotstar',
    name: 'JioHotstar',
    modeLabel: 'App Redirect',
    renderIcon: () => (
      <svg viewBox="0 0 40 40" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-xl">
        <defs>
          <linearGradient
            id="mrdn-onb-jio"
            x1="3"
            y1="3"
            x2="37"
            y2="37"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0969FA" />
            <stop offset="48%" stopColor="#6F23B5" />
            <stop offset="100%" stopColor="#EC007E" />
          </linearGradient>
          <linearGradient
            id="mrdn-onb-jio-gold"
            x1="8"
            y1="9"
            x2="32"
            y2="31"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFE082" />
            <stop offset="50%" stopColor="#D4A63A" />
            <stop offset="100%" stopColor="#F5C451" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#mrdn-onb-jio)" />
        <path
          d="M20 7.8L22.1 15.6L29.5 12.4L24.8 18.9L31.9 22.7L23.8 23.1L25.3 31L20 24.9L14.7 31L16.2 23.1L8.1 22.7L15.2 18.9L10.5 12.4L17.9 15.6Z"
          fill="rgba(0,0,0,0.24)"
          transform="translate(0 0.8)"
        />
        <path
          d="M20 7.8L22.1 15.6L29.5 12.4L24.8 18.9L31.9 22.7L23.8 23.1L25.3 31L20 24.9L14.7 31L16.2 23.1L8.1 22.7L15.2 18.9L10.5 12.4L17.9 15.6Z"
          fill="#FFFFFF"
          stroke="url(#mrdn-onb-jio-gold)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

const SLIDE_NUMBERS: OnboardingSlideNumber[] = [1, 2, 3];

function getDisplayInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  return 'Good evening.';
}

export function WelcomeOnboarding({
  onComplete,
  initialUserName = '',
  initialSlide = 1,
  initialProfile,
  themePreference,
  onChangeTheme,
  spotifyConnection,
  onConnectSpotify,
  onDisconnectSpotify,
  onToggleSpotifyShare,
}: WelcomeOnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState<OnboardingSlideNumber>(initialSlide);
  const [slideDirection, setSlideDirection] = useState<'forward' | 'backward'>('forward');
  const [hasNavigated, setHasNavigated] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);

  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>(() =>
    resolveEffectiveTheme(themePreference ?? readStoredThemePreference())
  );

  useEffect(() => {
    if (themePreference) {
      setSelectedTheme(resolveEffectiveTheme(themePreference));
    }
  }, [themePreference]);

  const handleSelectTheme = (mode: ThemeMode) => {
    setSelectedTheme(mode);
    persistTheme(mode);
    applyThemeToDocument(mode);
    onChangeTheme?.(mode);
  };

  const [profile, setProfile] = useState<MeridianProfileState>(() => ({
    ...DEFAULT_MERIDIAN_PROFILE,
    ...(initialProfile ?? {}),
    userName:
      initialProfile?.userName?.trim() ||
      initialUserName.trim() ||
      DEFAULT_MERIDIAN_PROFILE.userName,
    handle: initialProfile?.handle?.trim().replace(/^@+/, '') || DEFAULT_MERIDIAN_PROFILE.handle,
  }));
  const [invitePreviewReply, setInvitePreviewReply] = useState<'accepted' | 'declined' | null>(
    null
  );

  const initials = useMemo(() => getDisplayInitials(profile.userName), [profile.userName]);
  const activeAvatarMeta = useMemo(
    () => AVATAR_PRESETS.find((a) => a.id === profile.avatar) ?? AVATAR_PRESETS[0],
    [profile.avatar]
  );
  const primarySelectedPlatform = useMemo(
    () =>
      STREAMING_PLATFORMS.find((p) => p.id === profile.platforms[0]) ?? STREAMING_PLATFORMS[0],
    [profile.platforms]
  );

  const greetingName = profile.userName.trim() || 'Guest';
  const resolvedRoomLabel = profile.roomId.trim()
    ? profile.roomMode === 'join'
      ? `Code: ${profile.roomId.trim()}`
      : `Room: ${profile.roomId.trim()}`
    : 'Main Watch Room';
  const timeGreeting = useMemo(() => getTimeGreeting(), []);

  const slideTransitionClass = !hasNavigated
    ? 'mrdn-room-enter'
    : slideDirection === 'forward'
      ? 'mrdn-slide-forward'
      : 'mrdn-slide-backward';

  useEffect(() => {
    applyMeridianProfilePreferences(profile);
  }, [profile]);

  const goToSlide = (target: OnboardingSlideNumber) => {
    if (target === currentSlide) return;
    setHasNavigated(true);
    setSlideDirection(target >= currentSlide ? 'forward' : 'backward');
    setCurrentSlide(target);
  };

  const handleTogglePlatform = (id: WatchPlatformId) => {
    setProfile((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(id)
        ? prev.platforms.length > 1
          ? prev.platforms.filter((p) => p !== id)
          : prev.platforms
        : [...prev.platforms, id],
    }));
  };

  const handleReset = () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
        window.localStorage.removeItem(MERIDIAN_PROFILE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
    setProfile({
      ...DEFAULT_MERIDIAN_PROFILE,
      userName: initialUserName.trim() || DEFAULT_MERIDIAN_PROFILE.userName,
      handle: '',
    });
    setInvitePreviewReply(null);
    setHasNavigated(true);
    setSlideDirection('backward');
    setCurrentSlide(1);
  };

  const handleFinish = async () => {
    if (currentSlide !== 3 || isLeaving) return;
    if (!profile.userName.trim()) {
      setCompletionError('Enter a display name to finish setting up your profile.');
      return;
    }
    const finalPayload: MeridianProfileState = {
      ...profile,
      userName: profile.userName.trim(),
      handle: profile.handle.trim().replace(/^@+/, ''),
      status: profile.status.trim() || DEFAULT_MERIDIAN_PROFILE.status,
      roomId: profile.roomId.trim(),
    };

    applyMeridianProfilePreferences(finalPayload);
    setIsLeaving(true);
    setCompletionError(null);
    try {
      await onComplete(finalPayload);
    } catch (error) {
      setIsLeaving(false);
      setCompletionError(
        error instanceof Error ? error.message : 'Could not save your profile. Please try again.'
      );
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-y-auto bg-gradient-to-b from-[#EAE6DE] to-[#F2F0EC] text-[#1B1E23] antialiased transition-[background-color,color,opacity,transform] duration-300 ease-out dark:from-[#2B343B] dark:to-[#1B1E23] dark:text-[#F2F0EC] ${
        isLeaving ? 'pointer-events-none scale-[1.01] opacity-0' : 'opacity-100'
      }`}
    >
      <div className="mx-auto flex min-h-full w-full max-w-[780px] flex-col justify-between px-4 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-7">
        {/* Persistent Top Chrome */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <MeridianLogo sizeClassName="w-8 h-8" />
            <div className="min-w-0">
              <span
                style={{ fontFamily: 'var(--font-display)' }}
                className="block whitespace-nowrap text-[13.5px] font-bold tracking-[0.2em] text-[#1B1E23] dark:text-[#F2F0EC]"
              >
                MERIDIAN
              </span>
              <span className="block truncate text-[11px] font-medium text-[#6B6860] dark:text-[#B6B0A4]">
                Onboarding Setup
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Clickable Top Progress Dots / Pills for Slides 1, 2, 3 */}
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Onboarding slides">
              {SLIDE_NUMBERS.map((slideNum) => {
                const active = currentSlide === slideNum;
                const completed = currentSlide > slideNum;
                return (
                  <button
                    key={slideNum}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Slide ${slideNum} of 3`}
                    onClick={() => goToSlide(slideNum)}
                    className={`h-2 cursor-pointer rounded-full transition-opacity duration-200 ${
                      active
                        ? 'w-7 bg-[#1B1E23] dark:bg-[#F2F0EC]'
                        : completed
                          ? 'w-4 bg-[#6B6860] hover:bg-[#1B1E23] dark:bg-[#B6B0A4] dark:hover:bg-[#F2F0EC]'
                          : 'w-4 bg-[#1B1E23]/20 hover:bg-[#1B1E23]/40 dark:bg-white/25 dark:hover:bg-white/45'
                    }`}
                  />
                );
              })}
              <span className="ml-1.5 font-mono text-[11px] font-medium tabular-nums text-[#6B6860] dark:text-[#B6B0A4]">
                0{currentSlide}/03
              </span>
            </div>

            {currentSlide > 1 && profile.userName.trim() ? (
              <div
                aria-label={`Signed in as ${profile.userName.trim()}`}
                className="hidden items-center gap-2 rounded-full border border-[#1B1E23]/[0.08] bg-[#FFFFFF] py-1 pl-1 pr-2.5 dark:border-white/[0.08] dark:bg-[#2B343B] sm:inline-flex"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#1B1E23]/[0.08] bg-[#F2F0EC] dark:border-white/[0.08] dark:bg-[#1B1E23]">
                  <span className="flex scale-[0.72] items-center justify-center">
                    {activeAvatarMeta.renderBadge(initials)}
                  </span>
                </span>
                <span className="max-w-[96px] truncate text-[11.5px] font-semibold text-[#1B1E23] dark:text-[#F2F0EC]">
                  {profile.userName.trim()}
                </span>
              </div>
            ) : null}
          </div>
        </header>

        {/* Main Matte Card Container */}
        <main className="my-4 flex flex-1 items-center justify-center sm:my-6">
          <div className="w-full rounded-[28px] border border-[#1B1E23]/[0.08] bg-[#FFFFFF] p-5 transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#2B343B] sm:p-8">
            {/* SLIDE 1 — WELCOME GREETING */}
            {currentSlide === 1 && (
              <section
                key="onboarding-slide-1"
                className={`${slideTransitionClass} flex flex-col items-center py-6 text-center sm:py-10`}
              >
                <div className="mb-6 flex items-center justify-center">
                  <MeridianLogo sizeClassName="w-16 h-16" roundedClassName="rounded-2xl" />
                </div>

                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6860] dark:text-[#B6B0A4]">
                  Slide 1 of 3 · Welcome
                </p>

                <h1
                  style={{ fontFamily: 'var(--font-display)' }}
                  className="mx-auto max-w-lg text-balance text-2xl font-bold tracking-[-0.025em] text-[#1B1E23] dark:text-[#F2F0EC] sm:text-4xl"
                >
                  <span className="block">
                    {profile.userName.trim()
                      ? `${timeGreeting.replace('.', '')}, ${profile.userName.trim()}.`
                      : timeGreeting}
                  </span>
                  <span className="block">Welcome to Meridian.</span>
                </h1>

                <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-[#6B6860] dark:text-[#B6B0A4] sm:text-[15px]">
                  Let&apos;s set up your appearance, profile, streaming apps, and invite preferences before entering your chats.
                </p>

                <div className="mt-8 flex w-full justify-center sm:w-auto">
                  <button
                    type="button"
                    onClick={() => goToSlide(2)}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1B1E23] px-8 text-[14px] font-semibold text-[#F2F0EC] transition-[transform,background-color] duration-150 hover:bg-[#2B343B] active:scale-[0.98] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-[#B6B0A4] sm:w-auto"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.65} />
                  </button>
                </div>
              </section>
            )}

            {/* SLIDE 2 — PERSONALIZE */}
            {currentSlide === 2 && (
              <section key="onboarding-slide-2" className={`${slideTransitionClass} space-y-5`}>
                <div className="flex flex-col items-center text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1B1E23]/[0.08] bg-[#F2F0EC] dark:border-white/[0.08] dark:bg-[#1B1E23]">
                    {activeAvatarMeta.renderBadge(initials)}
                  </div>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6860] dark:text-[#B6B0A4]">
                    Slide 2 of 3 · Personalize
                  </p>
                  <h2
                    style={{ fontFamily: 'var(--font-display)' }}
                    className="text-2xl font-bold tracking-[-0.025em] text-[#1B1E23] dark:text-[#F2F0EC] sm:text-3xl"
                  >
                    Personalize Your Lounge
                  </h2>
                  <p className="mt-1 text-[13px] text-[#6B6860] dark:text-[#B6B0A4]">
                    Choose your theme, display name, avatar badge, and an optional room code.
                  </p>
                </div>

                {/* First Option: Native Appearance / Theme Selector (Dark vs Light) */}
                <div className="rounded-2xl border border-[#1B1E23]/[0.08] bg-[#F2F0EC] p-4 dark:border-white/[0.08] dark:bg-[#1B1E23]">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6860] dark:text-[#B6B0A4]">
                      Appearance
                    </span>
                    <span className="text-[11.5px] font-medium text-[#6B6860] dark:text-[#B6B0A4]">
                      {selectedTheme === 'dark' ? 'Dark Slate' : 'Warm Light'}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Appearance theme"
                    className="grid grid-cols-2 gap-2"
                  >
                    {(
                      [
                        {
                          id: 'dark' as const,
                          label: 'Dark',
                          sublabel: 'Matte slate',
                          Icon: Moon,
                        },
                        {
                          id: 'light' as const,
                          label: 'Light',
                          sublabel: 'Warm off-white',
                          Icon: Sun,
                        },
                      ] as const
                    ).map(({ id, label, sublabel, Icon }) => {
                      const active = selectedTheme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleSelectTheme(id)}
                          className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.98] ${
                            active
                              ? 'border-[#1B1E23] bg-[#1B1E23] text-[#F2F0EC] dark:border-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                              : 'border-[#1B1E23]/[0.08] bg-[#FFFFFF] text-[#1B1E23] hover:border-[#1B1E23]/25 dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:border-white/25'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.65} />
                            <div className="min-w-0">
                              <span className="block truncate text-[13px] font-semibold">
                                {label}
                              </span>
                              <span
                                className={`block truncate text-[10.5px] ${
                                  active
                                    ? 'text-[#B6B0A4] dark:text-[#6B6860]'
                                    : 'text-[#6B6860] dark:text-[#B6B0A4]'
                                }`}
                              >
                                {sublabel}
                              </span>
                            </div>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Display Name, Handle & Initials */}
                <div className="space-y-3 rounded-2xl border border-[#1B1E23]/[0.08] bg-[#F2F0EC] p-4 dark:border-white/[0.08] dark:bg-[#1B1E23]">
                  <div>
                    <label
                      htmlFor="meridian-onboarding-name"
                      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#6B6860] dark:text-[#B6B0A4]"
                    >
                      Display Name
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        id="meridian-onboarding-name"
                        type="text"
                        value={profile.userName}
                        onChange={(e) =>
                          setProfile((prev) => ({ ...prev, userName: e.target.value }))
                        }
                        maxLength={32}
                        placeholder="Enter your name..."
                        className="min-w-0 flex-1 rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] font-medium text-[#1B1E23] outline-none placeholder:text-[#6B6860]/60 focus:border-[#1B1E23]/30 dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/50 dark:focus:border-white/25"
                      />
                      <span
                        aria-label={`Initials ${initials}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] font-mono text-[12px] font-bold text-[#1B1E23] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC]"
                      >
                        {initials}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="meridian-onboarding-handle"
                      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#6B6860] dark:text-[#B6B0A4]"
                    >
                      Handle
                    </label>
                    <input
                      id="meridian-onboarding-handle"
                      type="text"
                      value={profile.handle}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, handle: e.target.value }))
                      }
                      maxLength={32}
                      placeholder="@yourhandle"
                      className="w-full rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] font-medium text-[#1B1E23] outline-none placeholder:text-[#6B6860]/60 focus:border-[#1B1E23]/30 dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/50 dark:focus:border-white/25"
                    />
                  </div>
                </div>

                {/* Initials / Avatar Picker */}
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B6860] dark:text-[#B6B0A4]">
                    Initials &amp; Avatar Badge
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {AVATAR_PRESETS.map((preset) => {
                      const active = profile.avatar === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setProfile((prev) => ({ ...prev, avatar: preset.id }))}
                          aria-pressed={active}
                          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-colors active:scale-[0.98] ${
                            active
                              ? 'border-[#1B1E23]/45 bg-[#F2F0EC] dark:border-[#F2F0EC]/45 dark:bg-[#1B1E23]'
                              : 'border-[#1B1E23]/[0.08] bg-[#F2F0EC]/60 hover:border-[#1B1E23]/20 hover:bg-[#F2F0EC] dark:border-white/[0.08] dark:bg-[#1B1E23]/60 dark:hover:border-white/20 dark:hover:bg-[#1B1E23]'
                          }`}
                        >
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] dark:border-white/[0.08] dark:bg-[#2B343B]">
                            {preset.renderBadge(initials)}
                          </span>
                          <span className="w-full truncate text-[11px] font-semibold text-[#1B1E23] dark:text-[#F2F0EC]">
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Room Code / Room Name */}
                <div className="rounded-2xl border border-[#1B1E23]/[0.08] bg-[#F2F0EC] p-4 dark:border-white/[0.08] dark:bg-[#1B1E23]">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6860] dark:text-[#B6B0A4]">
                      Room Code (Optional)
                    </span>
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] p-1 dark:border-white/[0.08] dark:bg-[#2B343B]">
                      <button
                        type="button"
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            roomMode: 'create',
                          }))
                        }
                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                          profile.roomMode === 'create'
                            ? 'bg-[#1B1E23] text-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                            : 'text-[#6B6860] hover:text-[#1B1E23] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                        }`}
                      >
                        <PlusCircle className="h-3 w-3" strokeWidth={1.65} />
                        <span>New Room</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            roomMode: 'join',
                          }))
                        }
                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                          profile.roomMode === 'join'
                            ? 'bg-[#1B1E23] text-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                            : 'text-[#6B6860] hover:text-[#1B1E23] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                        }`}
                      >
                        <KeyRound className="h-3 w-3" strokeWidth={1.65} />
                        <span>Join Code</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-[#2B343B]">
                    <Tv className="h-4 w-4 shrink-0 text-[#6B6860] dark:text-[#B6B0A4]" strokeWidth={1.65} />
                    <input
                      type="text"
                      value={profile.roomId}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, roomId: e.target.value }))
                      }
                      maxLength={36}
                      placeholder={
                        profile.roomMode === 'create'
                          ? 'Optional room name (e.g. Midnight Screening)'
                          : 'Optional invite code (e.g. MRDN-4092)'
                      }
                      aria-label="Optional room name or invite code"
                      className="min-w-0 flex-1 bg-transparent text-[13.5px] font-medium text-[#1B1E23] outline-none placeholder:text-[#6B6860]/60 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/50"
                    />
                  </div>
                </div>

                {/* Slide 2 Navigation */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => goToSlide(1)}
                    className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[#1B1E23]/[0.08] bg-[#F2F0EC] px-5 text-[13px] font-medium text-[#6B6860] transition-colors hover:text-[#1B1E23] active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.65} />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToSlide(3)}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#1B1E23] px-6 text-[13.5px] font-semibold text-[#F2F0EC] transition-colors hover:bg-[#2B343B] active:scale-[0.98] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-[#B6B0A4]"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.65} />
                  </button>
                </div>
              </section>
            )}

            {/* SLIDE 3 — PLATFORMS & PREFERENCES */}
            {currentSlide === 3 && (
              <section key="onboarding-slide-3" className={`${slideTransitionClass} space-y-5`}>
                <div className="text-center">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6860] dark:text-[#B6B0A4]">
                    Slide 3 of 3 · Platforms &amp; Preferences
                  </p>
                  <h2
                    style={{ fontFamily: 'var(--font-display)' }}
                    className="text-2xl font-bold tracking-[-0.025em] text-[#1B1E23] dark:text-[#F2F0EC] sm:text-3xl"
                  >
                    Platforms &amp; Preferences
                  </h2>
                  <p className="mt-1 text-[13px] text-[#6B6860] dark:text-[#B6B0A4]">
                    Select your streaming apps and invite preferences for Watch Together.
                  </p>
                </div>

                {/* 4 Streaming Platforms */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {STREAMING_PLATFORMS.map((platform) => {
                    const checked = profile.platforms.includes(platform.id);
                    return (
                      <button
                        key={platform.id}
                        type="button"
                        onClick={() => handleTogglePlatform(platform.id)}
                        aria-pressed={checked}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors active:scale-[0.98] ${
                          checked
                            ? 'border-[#1B1E23]/45 bg-[#F2F0EC] dark:border-[#F2F0EC]/45 dark:bg-[#1B1E23]'
                            : 'border-[#1B1E23]/[0.08] bg-[#F2F0EC]/60 hover:border-[#1B1E23]/20 hover:bg-[#F2F0EC] dark:border-white/[0.08] dark:bg-[#1B1E23]/60 dark:hover:border-white/20 dark:hover:bg-[#1B1E23]'
                        }`}
                      >
                        {platform.renderIcon()}
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-[#1B1E23] dark:text-[#F2F0EC]">
                            {platform.name}
                          </span>
                          <span className="block truncate text-[10px] text-[#6B6860] dark:text-[#B6B0A4]">
                            {platform.modeLabel}
                          </span>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            checked
                              ? 'border-transparent bg-[#1B1E23] text-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                              : 'border-[#1B1E23]/20 bg-[#FFFFFF] text-transparent dark:border-white/20 dark:bg-[#2B343B]'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.4} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Invite & Sync Countdown Toggles */}
                <div className="space-y-2.5 rounded-2xl border border-[#1B1E23]/[0.08] bg-[#F2F0EC] p-4 dark:border-white/[0.08] dark:bg-[#1B1E23]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] text-[#6B6860] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4]">
                        <Bell className="h-4 w-4" strokeWidth={1.65} />
                      </span>
                      <span className="text-[13px] font-medium text-[#1B1E23] dark:text-[#F2F0EC]">
                        Allow real-time watch invitations from friends
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={profile.invitesEnabled}
                      aria-label="Allow real-time watch invitations from friends"
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          invitesEnabled: !prev.invitesEnabled,
                        }))
                      }
                      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-[#1B1E23]/[0.08] transition-colors duration-200 dark:border-white/[0.08] ${
                        profile.invitesEnabled
                          ? 'bg-[#1B1E23] dark:bg-[#F2F0EC]'
                          : 'bg-[#FFFFFF] dark:bg-[#2B343B]'
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full transition-transform duration-200 ${
                          profile.invitesEnabled
                            ? 'translate-x-5 bg-[#F2F0EC] dark:bg-[#1B1E23]'
                            : 'translate-x-0 bg-[#6B6860] dark:bg-[#B6B0A4]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#1B1E23]/[0.08] pt-2.5 dark:border-white/[0.08]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] text-[#6B6860] dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#B6B0A4]">
                        <Volume2 className="h-4 w-4" strokeWidth={1.65} />
                      </span>
                      <span className="text-[13px] font-medium text-[#1B1E23] dark:text-[#F2F0EC]">
                        Sound effects on 3-2-1 sync countdown
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={profile.countdownSounds}
                      aria-label="Sound effects on 3-2-1 sync countdown"
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          countdownSounds: !prev.countdownSounds,
                        }))
                      }
                      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-[#1B1E23]/[0.08] transition-colors duration-200 dark:border-white/[0.08] ${
                        profile.countdownSounds
                          ? 'bg-[#1B1E23] dark:bg-[#F2F0EC]'
                          : 'bg-[#FFFFFF] dark:bg-[#2B343B]'
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full transition-transform duration-200 ${
                          profile.countdownSounds
                            ? 'translate-x-5 bg-[#F2F0EC] dark:bg-[#1B1E23]'
                            : 'translate-x-0 bg-[#6B6860] dark:bg-[#B6B0A4]'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Optional Spotify Connection Card */}
                <SpotifyConnectCard
                  variant="nested"
                  badgeLabel="Optional"
                  connection={spotifyConnection}
                  onConnect={onConnectSpotify}
                  onDisconnect={onDisconnectSpotify}
                  onToggleShare={onToggleSpotifyShare}
                />

                {/* Live Invite Preview Card */}
                <div
                  className={`rounded-2xl border border-[#1B1E23]/[0.08] bg-[#F2F0EC] p-3.5 transition-opacity duration-200 dark:border-white/[0.08] dark:bg-[#1B1E23] ${
                    profile.invitesEnabled ? 'opacity-100' : 'opacity-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B1E23]/[0.08] bg-[#FFFFFF] dark:border-white/[0.08] dark:bg-[#2B343B]">
                        {activeAvatarMeta.renderBadge(initials)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#1B1E23] dark:text-[#F2F0EC]">
                          <span className="font-semibold">{greetingName}</span> invited you to watch{' '}
                          <span className="font-semibold">{primarySelectedPlatform.name}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#6B6860] dark:text-[#B6B0A4]">
                          {resolvedRoomLabel}
                          {invitePreviewReply === 'accepted'
                            ? ' · Synced to queue'
                            : invitePreviewReply === 'declined'
                              ? ' · Muted for this session'
                              : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInvitePreviewReply('accepted')}
                        className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                          invitePreviewReply === 'accepted'
                            ? 'bg-[#1B1E23] text-[#F2F0EC] dark:bg-[#F2F0EC] dark:text-[#1B1E23]'
                            : 'bg-[#1B1E23]/15 text-[#1B1E23] hover:bg-[#1B1E23] hover:text-[#F2F0EC] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#F2F0EC]'
                        }`}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvitePreviewReply('declined')}
                        className={`cursor-pointer rounded-full border border-[#1B1E23]/[0.08] px-3 py-1 text-[11.5px] font-semibold transition-colors dark:border-white/[0.08] ${
                          invitePreviewReply === 'declined'
                            ? 'bg-[#FFFFFF] text-[#1B1E23] dark:bg-[#2B343B] dark:text-[#F2F0EC]'
                            : 'bg-[#FFFFFF]/70 text-[#6B6860] hover:text-[#1B1E23] dark:bg-[#2B343B]/70 dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                        }`}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                </div>

                {/* Final Slide Navigation */}
                <div className="flex flex-col-reverse items-center justify-between gap-3 pt-1 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => goToSlide(2)}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#1B1E23]/[0.08] bg-[#F2F0EC] px-5 text-[13px] font-medium text-[#6B6860] transition-colors hover:text-[#1B1E23] active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC] sm:w-auto"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.65} />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleFinish()}
                    disabled={isLeaving}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1B1E23] px-7 text-[14px] font-semibold text-[#F2F0EC] transition-colors hover:bg-[#2B343B] active:scale-[0.98] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-[#B6B0A4] sm:w-auto"
                  >
                    <span>Finish</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.65} />
                  </button>
                </div>
                {completionError && (
                  <p role="alert" className="text-center text-[12.5px] font-medium text-red-600 dark:text-red-300">
                    {completionError}
                  </p>
                )}
              </section>
            )}
          </div>
        </main>

        {/* Quiet Footer with Reset/Replay Helper */}
        <footer className="flex flex-wrap items-center justify-center gap-3 text-center text-[11.5px] text-[#6B6860] dark:text-[#B6B0A4]">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span>Private Watch Rooms</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>{profile.platforms.length} Platforms Selected</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1 text-[#6B6860] underline decoration-[#1B1E23]/20 underline-offset-4 transition-colors hover:text-[#1B1E23] dark:text-[#B6B0A4] dark:decoration-white/20 dark:hover:text-[#F2F0EC]"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.65} />
            <span>Reset</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

export default WelcomeOnboarding;
