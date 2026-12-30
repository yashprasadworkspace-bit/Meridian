import type { PresenceStatus } from './meridian-data';

export type PresenceIconKind = 'dot' | 'moon' | 'minus-circle' | 'circle-dashed';

export interface PresenceMeta {
  status: PresenceStatus;
  label: string;
  icon: PresenceIconKind;
  colorHex: string;
  badgeClassName?: string;
}

export const SELECTABLE_PRESENCE_STATUSES: readonly Exclude<PresenceStatus, 'offline'>[] = [
  'online',
  'idle',
  'dnd',
  'invisible',
];

const PRESENCE_META_MAP: Record<PresenceStatus, PresenceMeta> = {
  online: {
    status: 'online',
    label: 'Online',
    icon: 'dot',
    colorHex: '#10b981',
    badgeClassName: 'shadow-[0_0_8px_rgba(16,185,129,0.7)]',
  },
  idle: {
    status: 'idle',
    label: 'Idle',
    icon: 'moon',
    colorHex: '#f59e0b',
  },
  dnd: {
    status: 'dnd',
    label: 'Do Not Disturb',
    icon: 'minus-circle',
    colorHex: '#f43f5e',
  },
  invisible: {
    status: 'invisible',
    label: 'Invisible',
    icon: 'circle-dashed',
    colorHex: '#64748b',
  },
  offline: {
    status: 'offline',
    label: 'Offline',
    icon: 'circle-dashed',
    colorHex: '#64748b',
  },
};

export function getPresenceMeta(status: PresenceStatus): PresenceMeta {
  return PRESENCE_META_MAP[status];
}
