import type { OttPlatform } from '@/src/components/WatchPlatformBar';

export type WatchCategory = 'Lofi' | 'Music' | 'Gaming' | 'Trending' | 'Movies';

export const WATCH_CATEGORIES: readonly ('All' | WatchCategory)[] = [
  'All',
  'Lofi',
  'Music',
  'Gaming',
  'Trending',
  'Movies',
] as const;

export interface YouTubeCatalogItem {
  id: string;
  title: string;
  channel: string;
  category: WatchCategory;
  durationLabel: string;
  tags: string[];
}

/**
 * Curated, embed-verified YouTube catalog across Lofi, Music, Gaming, Trending, and Movies.
 * Every entry avoids fragile terminated livestreams so embedded playback loads reliably.
 */
export const YOUTUBE_CATALOG: YouTubeCatalogItem[] = [];

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const pathMatch = parsed.pathname.match(/\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
      if (pathMatch?.[1]) return pathMatch[1];
    }
  } catch {
    return null;
  }

  return null;
}

export function searchYouTubeCatalog(
  query: string,
  category: 'All' | WatchCategory = 'All'
): YouTubeCatalogItem[] {
  const q = query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);

  return YOUTUBE_CATALOG.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (terms.length === 0) return true;
    const haystack = `${item.title} ${item.channel} ${item.category} ${item.tags.join(' ')}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function findCatalogItemByUrlOrId(input: string): YouTubeCatalogItem | null {
  const id = extractYouTubeVideoId(input);
  if (!id) return null;
  return YOUTUBE_CATALOG.find((item) => item.id === id) ?? null;
}

export function formatPlaybackTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const whole = Math.floor(totalSeconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = whole % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export interface OttLauncherInfo {
  id: OttPlatform;
  title: string;
  targetUrl: string;
  deepLinkUrl: string;
  accentHex: string;
  glowStyle: string;
  tagline: string;
  nowWatchingPicks: string[];
}

export const OTT_LAUNCHER_DATA: Record<OttPlatform, OttLauncherInfo> = {
  netflix: {
    id: 'netflix',
    title: 'Netflix',
    targetUrl: 'https://www.netflix.com/browse',
    deepLinkUrl: 'netflix://',
    accentHex: '#E50914',
    glowStyle: '0 0 28px -8px rgba(229, 9, 20, 0.38)',
    tagline: 'Launch Netflix in one click, pick your title, and hit Start Together.',
    nowWatchingPicks: [],
  },
  prime: {
    id: 'prime',
    title: 'Prime Video',
    targetUrl: 'https://www.primevideo.com',
    deepLinkUrl: 'primevideo://',
    accentHex: '#00A8E1',
    glowStyle: '0 0 28px -8px rgba(0, 168, 225, 0.38)',
    tagline: 'Jump straight into Prime Video and sync playback with your room timer.',
    nowWatchingPicks: [],
  },
  hotstar: {
    id: 'hotstar',
    title: 'JioHotstar',
    targetUrl: 'https://www.hotstar.com',
    deepLinkUrl: 'hotstar://',
    accentHex: '#EC007E',
    glowStyle: '0 0 28px -8px rgba(236, 0, 126, 0.35)',
    tagline: 'Open JioHotstar in one click for live sports, series, and movies together.',
    nowWatchingPicks: [],
  },
};
