import type { CSSProperties } from 'react';

export type AccentId = 'default' | 'emerald' | 'sky' | 'amber';
export type WallpaperId = 'twilight' | 'matte' | 'gradient';
export type BubbleDensity = 'compact' | 'comfortable';
export type FontSizeOption = 'small' | 'default' | 'large';

export const TWILIGHT_MOON_WALLPAPER_URL = '/chat-wallpaper.png';

export interface PersonalizationPrefs {
  accent: AccentId;
  wallpaper: WallpaperId;
  density: BubbleDensity;
  fontSize: FontSizeOption;
  quickReactions: string[];
}

export const PERSONALIZATION_STORAGE_KEY = 'meridian-personalization-v1';
export const PROFILE_AVATAR_STORAGE_KEY = 'meridian-profile-avatar-v1';

export const DEFAULT_QUICK_REACTIONS = ['🔥', '❤️', '😂', '👍'];

export const DEFAULT_PERSONALIZATION: PersonalizationPrefs = {
  accent: 'default',
  wallpaper: 'twilight',
  density: 'comfortable',
  fontSize: 'default',
  quickReactions: DEFAULT_QUICK_REACTIONS,
};

export interface AccentMeta {
  id: AccentId;
  label: string;
  swatchLight: string;
  swatchDark: string;
  mentionClass: string;
  outgoingMentionClass: string;
  timestampClass: string;
  ringClass: string;
  focusRingClass: string;
}

export const ACCENT_OPTIONS: AccentMeta[] = [
  {
    id: 'default',
    label: 'Default',
    swatchLight: '#541A2E',
    swatchDark: '#B6B0A4',
    mentionClass: 'text-[#541a2e] dark:text-[#B6B0A4]',
    outgoingMentionClass: 'text-[#FFA586] dark:text-[#F2F0EC] underline decoration-[#FFA586]/60 dark:decoration-[#B6B0A4]/60',
    timestampClass: 'text-[#384358] dark:text-[#B6B0A4]/80',
    ringClass: 'ring-[#541a2e]/45 dark:ring-[#B6B0A4]/50',
    focusRingClass: 'focus-within:ring-[#541a2e]/45 dark:focus-within:ring-[#B6B0A4]/50',
  },
];

export const WALLPAPER_OPTIONS: {
  id: WallpaperId;
  label: string;
  previewDark: string;
  previewLight: string;
  previewImageUrl?: string;
}[] = [
  {
    id: 'twilight',
    label: 'Twilight Moon',
    previewDark: 'bg-[#2B343B]',
    previewLight: 'bg-white/80',
    previewImageUrl: TWILIGHT_MOON_WALLPAPER_URL,
  },
  {
    id: 'matte',
    label: 'Matte Solid',
    previewDark: 'bg-[#1B1E23]',
    previewLight: 'bg-[#F4F1EA]',
  },
  {
    id: 'gradient',
    label: 'Subtle Gradient',
    previewDark: 'bg-gradient-to-br from-[#2B343B] via-[#232A30] to-[#1B1E23]',
    previewLight: 'bg-gradient-to-br from-white/80 via-[#F9EFE9] to-[#E6EBF2]',
  },
];

export function getAccentMeta(id: AccentId): AccentMeta {
  return ACCENT_OPTIONS.find((a) => a.id === id) ?? ACCENT_OPTIONS[0];
}

export function getWallpaperStyle(
  id: WallpaperId,
  isDark: boolean
): CSSProperties | undefined {
  if (id === 'gradient') {
    return {
      backgroundImage: isDark
        ? 'linear-gradient(155deg, rgba(43,52,59,0.98) 0%, rgba(27,30,35,0.98) 55%, rgba(36,42,48,0.98) 100%)'
        : 'linear-gradient(155deg, rgba(255,255,255,0.72) 0%, rgba(255,165,134,0.14) 55%, rgba(56,67,88,0.12) 100%)',
    };
  }
  if (id === 'matte') {
    return {
      backgroundColor: isDark ? '#1B1E23' : '#F3F0E9',
    };
  }
  return undefined;
}

function normalizeWallpaperId(raw: unknown): WallpaperId {
  if (raw === 'matte' || raw === 'gradient' || raw === 'twilight') {
    return raw;
  }
  return 'twilight';
}

export function readPersonalization(): PersonalizationPrefs {
  try {
    if (typeof window === 'undefined') return DEFAULT_PERSONALIZATION;
    const raw = window.localStorage.getItem(PERSONALIZATION_STORAGE_KEY);
    if (!raw) return DEFAULT_PERSONALIZATION;
    const parsed = JSON.parse(raw) as Partial<PersonalizationPrefs>;
    return {
      ...DEFAULT_PERSONALIZATION,
      ...parsed,
      wallpaper: normalizeWallpaperId(parsed.wallpaper),
      quickReactions:
        Array.isArray(parsed.quickReactions) && parsed.quickReactions.length === 4
          ? parsed.quickReactions
          : DEFAULT_QUICK_REACTIONS,
    };
  } catch {
    return DEFAULT_PERSONALIZATION;
  }
}

export function persistPersonalization(prefs: PersonalizationPrefs): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(PERSONALIZATION_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / iframe restrictions
  }
}

export function readProfileAvatar(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(PROFILE_AVATAR_STORAGE_KEY);
    return raw && raw.startsWith('data:image/') ? raw : null;
  } catch {
    return null;
  }
}

export function persistProfileAvatar(dataUrl: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (!dataUrl) {
      window.localStorage.removeItem(PROFILE_AVATAR_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PROFILE_AVATAR_STORAGE_KEY, dataUrl);
    }
  } catch {
    // Ignore storage quota / iframe restrictions
  }
}
