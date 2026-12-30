export interface QuickJumpItem {
  id: string;
  group: 'Rooms' | 'Direct Messages' | 'Arcade' | 'Actions';
  label: string;
  subtitle?: string;
}

export function filterQuickJumpItems(
  items: readonly QuickJumpItem[],
  query: string
): QuickJumpItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...items];

  return items.filter((item) => {
    const labelMatch = item.label.toLowerCase().includes(normalized);
    const subtitleMatch = item.subtitle?.toLowerCase().includes(normalized) ?? false;
    const groupMatch = item.group.toLowerCase().includes(normalized);
    return labelMatch || subtitleMatch || groupMatch;
  });
}

export const MERIDIAN_VERSION = 'v0.9.4 · Beta';

export interface ChangelogRelease {
  version: string;
  date: string;
  tag: string;
  notes: readonly string[];
}

export const MERIDIAN_CHANGELOG: readonly ChangelogRelease[] = [
  {
    version: 'v0.9.4 · Beta',
    date: '2026-12-29',
    tag: 'Latest',
    notes: [
      'Unified obsidian glass lighting with matte hairline borders and top-edge highlights.',
      'Reusable presence badges across the profile pill, DM list, chat header, drawer, and Settings.',
      'Added Ctrl+K quick switcher and inline copy confirmation morphs.',
    ],
  },
  {
    version: 'v0.9.3',
    date: '2026-12-18',
    tag: 'Update',
    notes: [
      'Live presence previews when toggling Online, Idle, Do Not Disturb, or Invisible in Settings.',
      'Refined tabular numeral alignment on timestamps, unread badges, call timers, and poll results.',
    ],
  },
  {
    version: 'v0.9.2',
    date: '2026-12-04',
    tag: 'Update',
    notes: [
      'Introduced 24-hour Meriarc stories and ephemeral Merishot pills.',
      'Added side-by-side Arcade support for Tic-Tac-Toe and Memory Match.',
    ],
  },
];
