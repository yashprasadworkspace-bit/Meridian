'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Sun,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PresenceStatus } from '@/src/lib/meridian-data';
import type { ThemePreference } from '@/src/lib/theme';
import {
  WALLPAPER_OPTIONS,
  type FontSizeOption,
  type PersonalizationPrefs,
} from '@/src/lib/personalization';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { SpotifyConnectCard } from '@/src/components/SpotifyConnectCard';
import type { SpotifyConnectionState } from '@/src/lib/spotify';

const PRESENCE_PILLS: {
  id: Exclude<PresenceStatus, 'offline'>;
  label: string;
  activeClass: string;
}[] = [
  {
    id: 'online',
    label: 'Active now',
    activeClass: 'border-[#23A55A]/55 bg-[#23A55A]/15 text-[#15803D] dark:text-[#23A55A]',
  },
  {
    id: 'idle',
    label: 'Idle',
    activeClass: 'border-[#F0B232]/55 bg-[#F0B232]/15 text-[#B45309] dark:text-[#F0B232]',
  },
  {
    id: 'dnd',
    label: 'Do Not Disturb',
    activeClass: 'border-[#F23F43]/55 bg-[#F23F43]/15 text-[#B51A2B] dark:text-[#F23F43]',
  },
  {
    id: 'invisible',
    label: 'Invisible',
    activeClass: 'border-[#80848E]/55 bg-[#80848E]/15 text-[#384358] dark:text-[#B6B0A4]',
  },
];

interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

function ToggleSwitch({ checked, onChange, label }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
        checked ? 'bg-[#059669] dark:bg-[#10B981]' : 'bg-black/15 dark:bg-white/20'
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export interface PersonalizationSettingsProps {
  isDark: boolean;
  themePreference: ThemePreference;
  onChangeTheme?: (pref: ThemePreference) => void;
  prefs: PersonalizationPrefs;
  onUpdatePrefs: (patch: Partial<PersonalizationPrefs>) => void;
  presenceStatus: Exclude<PresenceStatus, 'offline'>;
  onChangePresence: (status: Exclude<PresenceStatus, 'offline'>) => void;
  notificationPref: 'all' | 'mentions' | 'muted';
  onChangeNotification: (pref: 'all' | 'mentions' | 'muted') => void;
  lockChatEnabled: boolean;
  onToggleLockChat: () => void;
  onChangePasscode?: () => void;
  soundsEnabled: boolean;
  onToggleSounds: () => void;
  onSignOut?: () => void;
  onNotify: (msg: string) => void;
  spotifyConnection?: SpotifyConnectionState | null;
  onConnectSpotify?: () => void | Promise<void>;
  onDisconnectSpotify?: () => void | Promise<void>;
  onToggleSpotifyShare?: (share: boolean) => void;
}

export function PersonalizationSettings({
  isDark,
  themePreference,
  onChangeTheme,
  prefs,
  onUpdatePrefs,
  presenceStatus,
  onChangePresence,
  notificationPref,
  onChangeNotification,
  lockChatEnabled,
  onToggleLockChat,
  onChangePasscode,
  soundsEnabled,
  onToggleSounds,
  onSignOut,
  onNotify,
  spotifyConnection,
  onConnectSpotify,
  onDisconnectSpotify,
  onToggleSpotifyShare,
}: PersonalizationSettingsProps) {
  const [appearanceOpen, setAppearanceOpen] = useState(true);

  const themeOptions = [
    { id: 'light' as const, label: 'Light', icon: Sun },
    { id: 'dark' as const, label: 'Dark', icon: Moon },
    { id: 'system' as const, label: 'System', icon: Monitor },
  ];
  const activeThemeIdx = Math.max(
    0,
    themeOptions.findIndex((t) => t.id === themePreference)
  );

  return (
    <div className="space-y-3.5 pb-10">
      {/* Online Status Selector */}
      <div className="rounded-2xl border border-white/70 bg-white/85 p-3.5 backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/90">
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
          Online Status
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESENCE_PILLS.map((pill) => {
            const active = presenceStatus === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onChangePresence(pill.id)}
                className={`flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11.5px] font-medium transition-colors ${
                  active
                    ? pill.activeClass
                    : 'border-[#161e2f]/[0.08] bg-[#161e2f]/[0.04] text-[#384358] hover:bg-[#161e2f]/[0.08] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:bg-[#525E66]/45'
                }`}
              >
                <StatusIndicator status={pill.id} size="sm" />
                <span className="min-w-0 flex-1 truncate">{pill.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spotify Connection Card (Strictly Authenticated Only) */}
      <SpotifyConnectCard
        connection={spotifyConnection}
        onConnect={onConnectSpotify}
        onDisconnect={onDisconnectSpotify}
        onToggleShare={onToggleSpotifyShare}
      />

      {/* Collapsible Appearance & Personalization Card */}
      <div className="overflow-hidden rounded-2xl border border-white/70 bg-white/85 backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/90">
        <button
          type="button"
          onClick={() => setAppearanceOpen((prev) => !prev)}
          aria-expanded={appearanceOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
        >
          <span className="flex min-w-0 flex-1 items-center gap-2.5">
            <Palette className="h-4 w-4 shrink-0 text-[#541a2e] dark:text-[#B6B0A4]" />
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              Appearance &amp; Personalization
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#384358] transition-transform duration-200 dark:text-[#B6B0A4] ${
              appearanceOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {appearanceOpen && (
          <div className="space-y-4 border-t border-[#161e2f]/[0.06] px-4 pb-4 pt-3.5 dark:border-white/[0.08]">
            {/* Theme Switcher: Smooth sliding 3-way pill (Light | Dark | System) */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
                Theme
              </p>
              <div
                role="radiogroup"
                aria-label="Theme"
                className="relative grid grid-cols-3 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-1 dark:border-white/[0.10] dark:bg-[#1B1E23]"
              >
                <span
                  aria-hidden="true"
                  style={{ transform: `translate3d(${activeThemeIdx * 100}%, 0, 0)` }}
                  className="mrdn-slide-pill pointer-events-none absolute bottom-1 left-1 top-1 z-0 w-[calc((100%-8px)/3)] rounded-full bg-[#161e2f] shadow-sm dark:bg-[#B6B0A4]"
                />
                {themeOptions.map((opt) => {
                  const OptIcon = opt.icon;
                  const active = themePreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        onChangeTheme?.(opt.id);
                        onNotify(`Theme: ${opt.label}`);
                      }}
                      className={`relative z-10 inline-flex h-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full text-[11.5px] font-semibold transition-colors ${
                        active
                          ? 'text-white dark:text-[#1B1E23]'
                          : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
                      }`}
                    >
                      <OptIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chat Wallpaper Picker (Twilight Moon, Matte Solid, Subtle Gradient) */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#384358] dark:text-[#B6B0A4]">
                Chat Wallpaper
              </p>
              <div className="space-y-1.5">
                {WALLPAPER_OPTIONS.map((opt) => {
                  const active = prefs.wallpaper === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdatePrefs({ wallpaper: opt.id });
                        onNotify(`Wallpaper: ${opt.label}`);
                      }}
                      aria-pressed={active}
                      className={`flex w-full min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[12px] font-medium transition-colors ${
                        active
                          ? 'border-[#161e2f]/40 bg-[#161e2f]/[0.08] text-[#161e2f] dark:border-[#B6B0A4]/55 dark:bg-[#525E66]/55 dark:text-[#F2F0EC]'
                          : 'border-[#161e2f]/[0.08] bg-transparent text-[#384358] hover:bg-[#161e2f]/[0.05] dark:border-white/[0.08] dark:text-[#B6B0A4] dark:hover:bg-[#1B1E23]'
                      }`}
                    >
                      <span
                        style={
                          opt.previewImageUrl
                            ? { backgroundImage: `url('${opt.previewImageUrl}')` }
                            : undefined
                        }
                        className={`h-6 w-6 shrink-0 rounded-lg border border-black/10 bg-cover bg-center bg-no-repeat dark:border-white/15 ${
                          isDark ? opt.previewDark : opt.previewLight
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                      {active && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#10B981]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Size */}
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[12px] font-medium text-[#161e2f] dark:text-[#F2F0EC]">
                <Type className="h-3.5 w-3.5 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
                <span className="truncate">Font Size</span>
              </span>
              <div className="inline-flex shrink-0 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-0.5 dark:border-white/[0.10] dark:bg-[#1B1E23]">
                {(['small', 'default', 'large'] as FontSizeOption[]).map((f) => {
                  const active = prefs.fontSize === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        onUpdatePrefs({ fontSize: f });
                        onNotify(`Font size: ${f}`);
                      }}
                      className={`h-7 whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold capitalize transition-colors ${
                        active
                          ? 'bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                          : 'text-[#384358] dark:text-[#B6B0A4]'
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Room & Privacy Controls */}
      <div className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-white/70 bg-white/85 backdrop-blur-xl dark:divide-white/[0.08] dark:border-white/[0.10] dark:bg-[#2B343B]/90">
        {/* Notifications: All | @Mentions | Muted */}
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[13px] text-[#161e2f] dark:text-[#F2F0EC]">
            <Bell className="h-4 w-4 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
            <span className="min-w-0 flex-1 truncate">Notifications</span>
          </span>
          <div className="inline-flex shrink-0 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-0.5 dark:border-white/[0.10] dark:bg-[#1B1E23]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'mentions', label: '@Mentions' },
                { id: 'muted', label: 'Muted' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeNotification(opt.id)}
                className={`h-6 whitespace-nowrap rounded-full px-2 text-[10.5px] font-semibold transition-colors ${
                  notificationPref === opt.id
                    ? 'bg-[#161e2f] text-white dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                    : 'text-[#384358] dark:text-[#B6B0A4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* App Sounds On/Off */}
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[13px] text-[#161e2f] dark:text-[#F2F0EC]">
            {soundsEnabled ? (
              <Volume2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#10B981]" />
            ) : (
              <VolumeX className="h-4 w-4 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
            )}
            <span className="min-w-0 flex-1 truncate">App Sounds</span>
          </span>
          <ToggleSwitch
            checked={soundsEnabled}
            onChange={onToggleSounds}
            label="App Sounds"
          />
        </div>

        {/* Lock Chat */}
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[13px] text-[#161e2f] dark:text-[#F2F0EC]">
            <Lock className="h-4 w-4 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
            <span className="min-w-0 flex-1 truncate">Lock Chat</span>
          </span>
          <ToggleSwitch
            checked={lockChatEnabled}
            onChange={onToggleLockChat}
            label="Lock Chat"
          />
        </div>

        {/* Change Passcode (shown when Lock Chat is enabled) */}
        {lockChatEnabled && onChangePasscode && (
          <button
            type="button"
            onClick={onChangePasscode}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] text-[#161e2f] transition-colors hover:bg-black/[0.03] dark:text-[#F2F0EC] dark:hover:bg-white/[0.05]"
          >
            <span className="flex min-w-0 flex-1 items-center gap-2.5">
              <KeyRound className="h-4 w-4 shrink-0 text-[#541a2e] dark:text-[#B6B0A4]" />
              <span className="min-w-0 flex-1 truncate">Change Passcode</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#384358] dark:text-[#B6B0A4]" />
          </button>
        )}
      </div>

      {/* Account Actions Card */}
      <div className="overflow-hidden rounded-2xl border border-white/70 bg-white/85 backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#2B343B]/90">
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] font-semibold text-[#b51a2b] transition-colors hover:bg-black/[0.03] dark:text-[#F43F5E] dark:hover:bg-white/[0.05]"
        >
          <span className="flex min-w-0 flex-1 items-center gap-2.5">
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Sign Out</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#b51a2b]/70 dark:text-[#F43F5E]/70" />
        </button>
      </div>
    </div>
  );
}
