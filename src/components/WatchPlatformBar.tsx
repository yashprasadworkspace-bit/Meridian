'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';

export type OttPlatform = 'netflix' | 'prime' | 'hotstar';
export type WatchPlatform = 'youtube' | OttPlatform;

export interface WatchPlatformBarProps {
  activePlatform?: WatchPlatform;
  onSelectYouTube: () => void;
  onLaunchOtt: (platform: OttPlatform, targetUrl: string, title: string) => void;
  className?: string;
}

interface OttPlatformItem {
  id: OttPlatform;
  label: string;
  title: string;
  targetUrl: string;
  badge: 'App Redirect';
  hoverGlowClass: string;
  renderIcon: () => React.ReactNode;
}

export function YouTubeAppIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="h-full w-full">
      <rect width="40" height="40" rx="11" fill="#FFFFFF" />
      <path
        d="M32.6 14.3C32.3 13.1 31.4 12.2 30.2 11.9C28.1 11.3 20 11.3 20 11.3C20 11.3 11.9 11.3 9.8 11.9C8.6 12.2 7.7 13.1 7.4 14.3C6.8 16.4 6.8 20 6.8 20C6.8 20 6.8 23.6 7.4 25.7C7.7 26.9 8.6 27.8 9.8 28.1C11.9 28.7 20 28.7 20 28.7C20 28.7 28.1 28.7 30.2 28.1C31.4 27.8 32.3 26.9 32.6 25.7C33.2 23.6 33.2 20 33.2 20C33.2 20 33.2 16.4 32.6 14.3Z"
        fill="#FF0000"
      />
      <path d="M17.4 23.8L24.2 20L17.4 16.2V23.8Z" fill="#FFFFFF" />
    </svg>
  );
}

export function NetflixAppIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="h-full w-full">
      <rect width="40" height="40" rx="11" fill="#08080A" />
      <defs>
        <linearGradient id="mrdn-nf-left" x1="12" y1="8" x2="17" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B20710" />
          <stop offset="100%" stopColor="#8E050B" />
        </linearGradient>
        <linearGradient id="mrdn-nf-right" x1="23" y1="8" x2="28" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B20710" />
          <stop offset="100%" stopColor="#8E050B" />
        </linearGradient>
        <linearGradient id="mrdn-nf-ribbon" x1="12" y1="8" x2="28" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F40612" />
          <stop offset="100%" stopColor="#D60711" />
        </linearGradient>
      </defs>
      <path d="M12.2 8.2H16.8V31.3C15.2 31.4 13.7 31.6 12.2 31.8V8.2Z" fill="url(#mrdn-nf-left)" />
      <path d="M23.2 8.2H27.8V31.8C26.3 31.6 24.8 31.4 23.2 31.3V8.2Z" fill="url(#mrdn-nf-right)" />
      <path
        d="M12.2 8.2H17.1L27.8 31.8C26.1 31.5 24.4 31.3 22.8 31.2L12.2 8.2Z"
        fill="url(#mrdn-nf-ribbon)"
      />
    </svg>
  );
}

export function PrimeVideoAppIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="h-full w-full">
      <rect width="40" height="40" rx="11" fill="#00A8E1" />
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
  );
}

export function JioHotstarAppIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="h-full w-full">
      <defs>
        <linearGradient id="mrdn-jiohotstar-bg" x1="3" y1="3" x2="37" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0969FA" />
          <stop offset="48%" stopColor="#6F23B5" />
          <stop offset="100%" stopColor="#EC007E" />
        </linearGradient>
        <linearGradient id="mrdn-jiohotstar-gold" x1="8" y1="9" x2="32" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="50%" stopColor="#D4A63A" />
          <stop offset="100%" stopColor="#F5C451" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#mrdn-jiohotstar-bg)" />
      {/* Subtle centered drop shadow behind upright 7-point star */}
      <path
        d="M20 7.8L22.1 15.6L29.5 12.4L24.8 18.9L31.9 22.7L23.8 23.1L25.3 31L20 24.9L14.7 31L16.2 23.1L8.1 22.7L15.2 18.9L10.5 12.4L17.9 15.6Z"
        fill="rgba(0,0,0,0.24)"
        transform="translate(0 0.8)"
      />
      {/* Upright centered 7-point white + gold star */}
      <path
        d="M20 7.8L22.1 15.6L29.5 12.4L24.8 18.9L31.9 22.7L23.8 23.1L25.3 31L20 24.9L14.7 31L16.2 23.1L8.1 22.7L15.2 18.9L10.5 12.4L17.9 15.6Z"
        fill="#FFFFFF"
        stroke="url(#mrdn-jiohotstar-gold)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const OTT_PLATFORMS: OttPlatformItem[] = [
  {
    id: 'netflix',
    label: 'Netflix',
    title: 'Netflix',
    targetUrl: 'https://www.netflix.com',
    badge: 'App Redirect',
    hoverGlowClass:
      'hover:border-[#E50914]/45 hover:shadow-[0_0_22px_-6px_rgba(229,9,20,0.45)] dark:hover:border-[#E50914]/50',
    renderIcon: () => <NetflixAppIcon />,
  },
  {
    id: 'prime',
    label: 'Prime Video',
    title: 'Prime Video',
    targetUrl: 'https://www.primevideo.com',
    badge: 'App Redirect',
    hoverGlowClass:
      'hover:border-[#00A8E1]/50 hover:shadow-[0_0_22px_-6px_rgba(0,168,225,0.45)] dark:hover:border-[#00A8E1]/55',
    renderIcon: () => <PrimeVideoAppIcon />,
  },
  {
    id: 'hotstar',
    label: 'JioHotstar',
    title: 'JioHotstar',
    targetUrl: 'https://www.hotstar.com',
    badge: 'App Redirect',
    hoverGlowClass:
      'hover:border-[#EC007E]/50 hover:shadow-[0_0_22px_-6px_rgba(236,0,126,0.42)] dark:hover:border-[#EC007E]/55',
    renderIcon: () => <JioHotstarAppIcon />,
  },
];

export function WatchPlatformBar({
  activePlatform = 'youtube',
  onSelectYouTube,
  onLaunchOtt,
  className = '',
}: WatchPlatformBarProps) {
  const youtubeSelected = activePlatform === 'youtube';

  return (
    <div
      role="group"
      aria-label="Watch Together platforms"
      className={`rounded-2xl border border-[#161E2F]/10 bg-white/75 p-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#1B1E23] ${className}`}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {/* YouTube — In-App Sync */}
        <button
          type="button"
          onClick={onSelectYouTube}
          aria-pressed={youtubeSelected}
          className={`group flex min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-[transform,opacity] duration-150 active:scale-95 ${
            youtubeSelected
              ? 'border-[#FF0000]/45 bg-white text-[#161E2F] shadow-[0_0_20px_-6px_rgba(255,0,0,0.35)] dark:border-[#FF0000]/50 dark:bg-[#2B343B]/90 dark:text-[#F2F0EC] dark:shadow-[0_0_22px_-6px_rgba(255,0,0,0.45)]'
              : 'border-[#161E2F]/10 bg-white/85 text-[#161E2F] hover:border-[#FF0000]/35 hover:shadow-[0_0_18px_-6px_rgba(255,0,0,0.3)] dark:border-white/10 dark:bg-[#2B343B]/90 dark:text-[#F2F0EC] dark:hover:border-[#FF0000]/45'
          }`}
        >
          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl shadow-sm transition-transform duration-150 group-hover:scale-105">
            <YouTubeAppIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-semibold leading-tight">
              YouTube
            </span>
            <span className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] font-medium text-[#059669] dark:text-[#10B981]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669] dark:bg-[#10B981]" />
              <span className="truncate">In-App Sync</span>
            </span>
          </span>
        </button>

        {/* OTT Platforms — In-App Launcher & Sync */}
        {OTT_PLATFORMS.map((item) => {
          const isSelected = activePlatform === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onLaunchOtt(item.id, item.targetUrl, item.title)}
              className={`group flex min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-[transform,opacity] duration-150 active:scale-95 ${
                isSelected
                  ? 'border-[#161E2F]/35 bg-white text-[#161E2F] shadow-md dark:border-[#B6B0A4]/50 dark:bg-[#2B343B]/95 dark:text-[#F2F0EC]'
                  : 'border-[#161E2F]/10 bg-white/85 text-[#161E2F] dark:border-white/10 dark:bg-[#2B343B]/90 dark:text-[#F2F0EC]'
              } ${item.hoverGlowClass}`}
            >
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl shadow-sm transition-transform duration-150 group-hover:scale-105">
                {item.renderIcon()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold leading-tight">
                  {item.label}
                </span>
                <span className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] font-medium text-[#384358] dark:text-[#B6B0A4]">
                  <span className="truncate">{item.badge}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
export default WatchPlatformBar;
