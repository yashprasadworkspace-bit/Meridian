'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Mic,
  Moon,
  Palette,
  Sun,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { PresenceBadge } from '@/src/components/PresenceBadge';
import {
  ACCENT_THEMES,
  AVATAR_RING_PRESETS,
  type AccentTheme,
  type FontSizeScale,
  type GlassBlur,
  type MessageAttachment,
  type MessageDensity,
  type UserProfileState,
  type WorkspacePreferences,
} from '@/src/lib/meridian-data';
import type { ThemeMode } from '@/src/lib/theme';

import { MERIDIAN_CHANGELOG, MERIDIAN_VERSION } from '@/src/lib/quick-jump';

const GLASS_MODAL_CLASS =
  'mrdn-modal-in mrdn-gpu relative overflow-hidden rounded-[22px] border border-white/[0.07] border-t-white/[0.12] bg-[#0a0a0f]/95 shadow-[0_32px_96px_-16px_rgba(0,0,0,0.92)] backdrop-blur-xl';

interface CreateRoomModalProps {
  onClose: () => void;
  onCreate: (name: string) => void;
}

export function CreateRoomModal({ onClose, onCreate }: CreateRoomModalProps) {
  const [name, setName] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const trimmedName = name.trim().slice(0, 28);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmedName) return;
    onCreate(trimmedName);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-room-title"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/62 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in mrdn-gpu relative max-h-[90dvh] w-full max-w-[400px] overflow-y-auto rounded-t-2xl rounded-b-none border border-white/[0.07] border-t-white/[0.12] bg-[#0a0a0f]/95 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-[0_32px_96px_-16px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:overflow-hidden sm:rounded-[22px] sm:pb-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-indigo-200/45 to-transparent"
        />

        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="create-room-title" className="text-[16px] font-semibold tracking-tight text-white">
              Create Room
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Start a private room for chat, games, and calls.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/[0.1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-room-name" className="mb-2 block text-xs font-medium text-zinc-300">
              Room name
            </label>
            <input
              id="new-room-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Friday Hangout"
              className="h-11 w-full rounded-xl border border-white/[0.11] bg-black/45 px-3.5 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-indigo-400/55 focus:shadow-[0_0_0_3px_rgba(99,102,241,0.16)] md:text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.09] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!trimmedName}
              className="h-9 rounded-lg bg-white px-4 text-xs font-semibold text-[#050508] transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Create Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4-Tab Account Customization & Settings Modal                               */
/* -------------------------------------------------------------------------- */

type SettingsTab = 'profile' | 'appearance' | 'privacy' | 'voice';

interface SettingsModalProps {
  profile: UserProfileState;
  preferences: WorkspacePreferences;
  themeMode: ThemeMode;
  onLiveThemeChange: (mode: ThemeMode) => void;
  onLiveAccentChange: (accent: AccentTheme) => void;
  onLiveStatusChange: (status: UserProfileState['status']) => void;
  onSave: (
    nextProfile: UserProfileState,
    nextPreferences: WorkspacePreferences,
    nextTheme: ThemeMode
  ) => void;
  onClose: () => void;
}

export function WhatsNewModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-[60] flex items-end justify-center bg-black/72 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in mrdn-gpu relative flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-2xl rounded-b-none border border-white/[0.07] border-t-white/[0.12] bg-[#0a0a0f]/95 shadow-[0_32px_96px_-16px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:max-h-[82vh] sm:rounded-[22px]"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.07] px-5">
          <div>
            <h2
              id="whats-new-title"
              className="text-[14.5px] font-semibold tracking-tight text-white/95"
            >
              What&rsquo;s New
            </h2>
            <p className="font-mono text-[10px] tabular-nums text-white/40">
              Meridian {MERIDIAN_VERSION}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="hidden rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-white/40 sm:inline-block">
              Esc
            </kbd>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close changelog"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/60 transition hover:bg-white/[0.08] hover:text-white/95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="meridian-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {MERIDIAN_CHANGELOG.map((release, idx) => (
            <section
              key={release.version}
              className={idx > 0 ? 'border-t border-white/[0.07] pt-4' : ''}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold tracking-tight text-white/95">
                    {release.version}
                  </span>
                  {idx === 0 && (
                    <span className="rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-2 py-0.5 font-mono text-[9.5px] text-emerald-300">
                      {release.tag}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] tabular-nums text-white/40">
                  {release.date}
                </span>
              </div>
              <ul className="space-y-1.5">
                {release.notes.map((note) => (
                  <li
                    key={note}
                    className="flex items-start gap-2 text-[12.5px] leading-relaxed text-white/60"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/30"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-white/[0.07] px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg border border-white/[0.09] border-t-white/[0.14] bg-white/[0.06] px-3.5 text-xs font-medium text-white/95 transition hover:bg-white/[0.1]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  swatchClass,
  isSilver,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  swatchClass: string;
  isSilver: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-[12.5px] font-medium text-zinc-100">{label}</p>
        <p className="text-[11px] text-zinc-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? swatchClass : 'bg-white/[0.12]'
        }`}
      >
        <span
          className={`block h-4 w-4 rounded-full shadow transition-transform duration-200 ${
            checked && isSilver ? 'bg-[#050508]' : 'bg-white'
          } ${checked ? 'translate-x-6' : 'translate-x-1'}`}
        />
      </button>
    </div>
  );
}

const PRESENCE_OPTIONS: {
  id: UserProfileState['status'];
  label: string;
  activeClass: string;
  checkClass: string;
}[] = [
  {
    id: 'online',
    label: 'Online',
    activeClass: 'border-emerald-400/45 bg-emerald-500/[0.09] text-white shadow-[inset_0_1px_0_rgba(16,185,129,0.16)]',
    checkClass: 'text-[#10b981]',
  },
  {
    id: 'idle',
    label: 'Idle',
    activeClass: 'border-amber-400/45 bg-amber-500/[0.09] text-white shadow-[inset_0_1px_0_rgba(245,158,11,0.16)]',
    checkClass: 'text-[#f59e0b]',
  },
  {
    id: 'dnd',
    label: 'Do Not Disturb',
    activeClass: 'border-rose-400/45 bg-rose-500/[0.09] text-white shadow-[inset_0_1px_0_rgba(244,63,94,0.16)]',
    checkClass: 'text-[#f43f5e]',
  },
  {
    id: 'invisible',
    label: 'Invisible',
    activeClass: 'border-slate-400/40 bg-slate-500/[0.1] text-white shadow-[inset_0_1px_0_rgba(148,163,184,0.14)]',
    checkClass: 'text-[#64748b]',
  },
];

export function SettingsModal({
  profile,
  preferences,
  themeMode,
  onLiveThemeChange,
  onLiveAccentChange,
  onLiveStatusChange,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [draftProfile, setDraftProfile] = useState<UserProfileState>(profile);
  const [draftPrefs, setDraftPrefs] = useState<WorkspacePreferences>(preferences);
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(themeMode);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const initialAccentRef = useRef<AccentTheme>(preferences.accentTheme);
  const initialStatusRef = useRef<UserProfileState['status']>(profile.status);
  const initialThemeRef = useRef<ThemeMode>(themeMode);

  const handleCancel = () => {
    onLiveAccentChange(initialAccentRef.current);
    onLiveStatusChange(initialStatusRef.current);
    onLiveThemeChange(initialThemeRef.current);
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !whatsNewOpen) {
        onLiveAccentChange(initialAccentRef.current);
        onLiveStatusChange(initialStatusRef.current);
        onLiveThemeChange(initialThemeRef.current);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onLiveAccentChange, onLiveStatusChange, onLiveThemeChange, whatsNewOpen]);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    // TODO: upload avatar image to Supabase Storage `avatars` bucket
    const url = URL.createObjectURL(file);
    setDraftProfile((prev) => ({ ...prev, avatarUrl: url }));
    e.target.value = '';
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = draftProfile.displayName.trim() || 'User';
    const cleanHandle = draftProfile.handle.trim() || '@user';
    // TODO: persist profile & preferences to Supabase `profiles` table
    onSave(
      { ...draftProfile, displayName: cleanName, handle: cleanHandle },
      draftPrefs,
      draftTheme
    );
    onClose();
  };

  const activeTheme = ACCENT_THEMES[draftPrefs.accentTheme];
  const isSilver = draftPrefs.accentTheme === 'silver';
  const activeRing =
    AVATAR_RING_PRESETS.find((r) => r.id === draftProfile.ringId) ?? AVATAR_RING_PRESETS[0];

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'privacy', label: 'Privacy & Alerts', icon: Lock },
    { id: 'voice', label: 'Voice & Video', icon: Mic },
  ];

  const initials = (draftProfile.displayName.trim().slice(0, 1) || 'U').toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={handleCancel}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/72 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in mrdn-gpu relative flex max-h-[90dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-2xl rounded-b-none border border-white/[0.07] border-t-white/[0.12] bg-[#0a0a0f]/95 shadow-[0_32px_96px_-16px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:h-full sm:max-h-[620px] sm:rounded-[22px]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/[0.07] px-5 sm:px-6">
          <div>
            <h2 id="settings-title" className="text-[15.5px] font-semibold tracking-tight text-white">
              Account &amp; Settings
            </h2>
            <p className="text-[11px] text-zinc-400">
              Customize your Meridian profile, glass surface, alerts, and devices.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/[0.1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Split: Left Nav + Right Panel */}
        <div className="flex flex-1 flex-col overflow-hidden sm:flex-row">
          <nav
            aria-label="Settings sections"
            className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-white/[0.07] bg-black/20 p-3 sm:w-[196px] sm:flex-col sm:border-b-0 sm:border-r"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex h-9 shrink-0 items-center gap-2.5 rounded-xl px-3 text-left text-[12.5px] font-medium whitespace-nowrap transition ${
                    active
                      ? 'bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="meridian-scroll flex-1 overflow-y-auto p-5 sm:p-6">
            {activeTab === 'profile' && (
              <div className="mrdn-room-enter space-y-4">
                <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="relative shrink-0">
                    <div className={`rounded-full bg-gradient-to-br p-[2.5px] ${activeRing.ringClass}`}>
                      {draftProfile.avatarUrl ? (
                        <img
                          src={draftProfile.avatarUrl}
                          alt={draftProfile.displayName}
                          className="h-14 w-14 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0c0c14] font-mono text-lg font-semibold text-white">
                          {initials}
                        </div>
                      )}
                    </div>
                    <PresenceBadge
                      status={draftProfile.status}
                      size="md"
                      className="absolute -bottom-0.5 -right-0.5"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.07] px-3 text-[11.5px] font-medium text-white transition hover:bg-white/[0.13]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload Avatar
                      </button>
                      {draftProfile.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setDraftProfile((p) => ({ ...p, avatarUrl: null }))}
                          className="h-8 rounded-lg px-2.5 text-[11px] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-500">
                        Ring
                      </span>
                      {AVATAR_RING_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setDraftProfile((p) => ({ ...p, ringId: preset.id }))}
                          aria-label={`${preset.label} ring`}
                          className={`h-4 w-4 rounded-full bg-gradient-to-br transition ${preset.ringClass} ${
                            draftProfile.ringId === preset.id
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0b0b12]'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[11.5px] font-medium text-zinc-300">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={draftProfile.displayName}
                      onChange={(e) =>
                        setDraftProfile((p) => ({ ...p, displayName: e.target.value }))
                      }
                      className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/45 px-3 text-base text-white outline-none focus:border-white/[0.3] md:h-9 md:text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11.5px] font-medium text-zinc-300">
                      Handle
                    </label>
                    <input
                      type="text"
                      value={draftProfile.handle}
                      onChange={(e) =>
                        setDraftProfile((p) => ({ ...p, handle: e.target.value }))
                      }
                      className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/45 px-3 font-mono text-base text-white outline-none focus:border-white/[0.3] md:h-9 md:text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11.5px] font-medium text-zinc-300">
                    Bio
                  </label>
                  <textarea
                    rows={2}
                    value={draftProfile.bio}
                    onChange={(e) => setDraftProfile((p) => ({ ...p, bio: e.target.value }))}
                    className="w-full resize-none rounded-xl border border-white/[0.1] bg-black/45 px-3 py-2 text-base text-white outline-none focus:border-white/[0.3] md:text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11.5px] font-medium text-zinc-300">
                    Custom Status
                  </label>
                  <input
                    type="text"
                    value={draftProfile.customStatus}
                    onChange={(e) =>
                      setDraftProfile((p) => ({ ...p, customStatus: e.target.value }))
                    }
                    placeholder="What are you working on?"
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-black/45 px-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-white/[0.3] md:h-9 md:text-xs"
                  />
                </div>

                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-zinc-300">Presence</p>
                  <div className="grid grid-cols-2 gap-2">
                    {PRESENCE_OPTIONS.map((opt) => {
                      const active = draftProfile.status === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setDraftProfile((p) => ({ ...p, status: opt.id }));
                            onLiveStatusChange(opt.id);
                          }}
                          className={`flex h-9 items-center justify-between rounded-xl border px-3 text-xs font-medium transition-colors duration-200 ${
                            active
                              ? opt.activeClass
                              : 'border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <PresenceBadge status={opt.id} size="sm" />
                            <span>{opt.label}</span>
                          </span>
                          {active && <Check className={`h-3.5 w-3.5 ${opt.checkClass}`} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="mrdn-room-enter space-y-4">
                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-zinc-300">Theme</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTheme('dark');
                        onLiveThemeChange('dark');
                      }}
                      aria-pressed={draftTheme === 'dark'}
                      className={`flex h-10 items-center justify-between rounded-xl border px-3 text-xs font-medium transition-[background-color,border-color,color] duration-150 ${
                        draftTheme === 'dark'
                          ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Moon className="h-3.5 w-3.5" />
                        <span>Obsidian Dark</span>
                      </span>
                      {draftTheme === 'dark' && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDraftTheme('light');
                        onLiveThemeChange('light');
                      }}
                      aria-pressed={draftTheme === 'light'}
                      className={`flex h-10 items-center justify-between rounded-xl border px-3 text-xs font-medium transition-[background-color,border-color,color] duration-150 ${
                        draftTheme === 'light'
                          ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Sun className="h-3.5 w-3.5" />
                        <span>Studio Light</span>
                      </span>
                      {draftTheme === 'light' && <Check className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-zinc-300">Accent Color</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {(['indigo', 'cyan', 'emerald', 'violet', 'silver'] as AccentTheme[]).map((key) => {
                      const t = ACCENT_THEMES[key];
                      const active = draftPrefs.accentTheme === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setDraftPrefs((p) => ({ ...p, accentTheme: key }));
                            onLiveAccentChange(key);
                          }}
                          className={`flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition ${
                            active
                              ? 'border-white/[0.28] bg-white/[0.1] text-white'
                              : 'border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                          }`}
                        >
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${t.swatch}`} />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ToggleRow
                  label="Ambient Orbs"
                  description="Soft drifting light orbs behind smoked glass panes."
                  checked={draftPrefs.showOrbs}
                  swatchClass={activeTheme.swatch}
                  isSilver={isSilver}
                  onToggle={() => setDraftPrefs((p) => ({ ...p, showOrbs: !p.showOrbs }))}
                />

                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-zinc-300">Message Density</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['spatial', 'compact'] as MessageDensity[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setDraftPrefs((p) => ({ ...p, density: mode }))}
                        className={`h-9 rounded-xl border text-xs font-medium capitalize transition ${
                          draftPrefs.density === mode
                            ? 'border-white/[0.26] bg-white/[0.1] text-white'
                            : 'border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:bg-white/[0.06]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-zinc-300">Glass Blur</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['crisp', 'frosted', 'solid'] as GlassBlur[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setDraftPrefs((p) => ({ ...p, glassBlur: mode }))}
                        className={`h-9 rounded-xl border text-xs font-medium capitalize transition ${
                          draftPrefs.glassBlur === mode
                            ? 'border-white/[0.26] bg-white/[0.1] text-white'
                            : 'border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:bg-white/[0.06]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-zinc-300">Font Size</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['small', 'default', 'large'] as FontSizeScale[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setDraftPrefs((p) => ({ ...p, fontSize: size }))}
                        className={`h-9 rounded-xl border text-xs font-medium capitalize transition ${
                          draftPrefs.fontSize === size
                            ? 'border-white/[0.26] bg-white/[0.1] text-white'
                            : 'border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:bg-white/[0.06]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="mrdn-room-enter space-y-2.5">
                <ToggleRow
                  label="Read Receipts"
                  description="Show CheckCheck indicators on sent messages."
                  checked={draftPrefs.showReadReceipts}
                  swatchClass={activeTheme.swatch}
                  isSilver={isSilver}
                  onToggle={() =>
                    setDraftPrefs((p) => ({ ...p, showReadReceipts: !p.showReadReceipts }))
                  }
                />
                <ToggleRow
                  label="Typing Indicator"
                  description="Display animated typing pills in rooms and DMs."
                  checked={draftPrefs.showTypingIndicator}
                  swatchClass={activeTheme.swatch}
                  isSilver={isSilver}
                  onToggle={() =>
                    setDraftPrefs((p) => ({
                      ...p,
                      showTypingIndicator: !p.showTypingIndicator,
                    }))
                  }
                />
                <ToggleRow
                  label="Desktop Notifications"
                  description="Show alerts when new messages arrive."
                  checked={draftPrefs.desktopNotifications}
                  swatchClass={activeTheme.swatch}
                  isSilver={isSilver}
                  onToggle={() =>
                    setDraftPrefs((p) => ({
                      ...p,
                      desktopNotifications: !p.desktopNotifications,
                    }))
                  }
                />
                <ToggleRow
                  label="Message Sound Effects"
                  description="Play subtle chimes for incoming chat events."
                  checked={draftPrefs.soundEnabled}
                  swatchClass={activeTheme.swatch}
                  isSilver={isSilver}
                  onToggle={() =>
                    setDraftPrefs((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
                  }
                />

                <div className="pt-2">
                  <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
                    Connected OAuth Accounts
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] px-3.5 py-2.5">
                      <span className="text-xs font-medium text-white">Google</span>
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                        Google · Connected
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5">
                      <span className="text-xs font-medium text-zinc-200">Discord</span>
                      {/* TODO: wire Supabase Auth linkIdentity({ provider: 'discord' }) */}
                      <button
                        type="button"
                        className="rounded-full border border-white/[0.14] bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-zinc-200 transition hover:bg-white/[0.12]"
                      >
                        Discord · Link
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'voice' && (
              <div className="mrdn-room-enter space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-medium text-zinc-300">
                    Microphone
                  </label>
                  <select
                    value={draftPrefs.micDevice}
                    onChange={(e) => setDraftPrefs((p) => ({ ...p, micDevice: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#09090f] px-3 text-base text-white outline-none focus:border-white/[0.3] md:text-xs"
                  >
                    <option>Default Microphone</option>
                    <option>Built-in Array Mic</option>
                    <option>USB Studio Condenser</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11.5px] font-medium text-zinc-300">
                    Speaker
                  </label>
                  <select
                    value={draftPrefs.speakerDevice}
                    onChange={(e) =>
                      setDraftPrefs((p) => ({ ...p, speakerDevice: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#09090f] px-3 text-base text-white outline-none focus:border-white/[0.3] md:text-xs"
                  >
                    <option>Default Speakers</option>
                    <option>Studio Headphones</option>
                    <option>External Display Audio</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-300">
                    <Camera className="h-3.5 w-3.5 text-zinc-400" />
                    Camera
                  </label>
                  <select
                    value={draftPrefs.cameraDevice}
                    onChange={(e) =>
                      setDraftPrefs((p) => ({ ...p, cameraDevice: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#09090f] px-3 text-base text-white outline-none focus:border-white/[0.3] md:text-xs"
                  >
                    <option>Integrated HD Camera</option>
                    <option>External 4K Webcam</option>
                    <option>Virtual Camera</option>
                  </select>
                </div>

                <div className="space-y-2.5 pt-1">
                  <ToggleRow
                    label="Noise Suppression"
                    description="Reduce background noise during LiveKit voice calls."
                    checked={draftPrefs.noiseSuppression}
                    swatchClass={activeTheme.swatch}
                    isSilver={isSilver}
                    onToggle={() =>
                      setDraftPrefs((p) => ({
                        ...p,
                        noiseSuppression: !p.noiseSuppression,
                      }))
                    }
                  />
                  <ToggleRow
                    label="Reduced Motion"
                    description="Minimize pane, orb, and message animations."
                    checked={draftPrefs.reducedMotion}
                    swatchClass={activeTheme.swatch}
                    isSilver={isSilver}
                    onToggle={() =>
                      setDraftPrefs((p) => ({ ...p, reducedMotion: !p.reducedMotion }))
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.07] px-5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] pt-3.5 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={() => setWhatsNewOpen(true)}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 font-mono text-[10.5px] tabular-nums text-white/40 transition hover:border-white/[0.14] hover:bg-white/[0.06] hover:text-white/80"
          >
            Meridian {MERIDIAN_VERSION}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-3.5 text-xs font-medium text-white/60 transition hover:bg-white/[0.07] hover:text-white/95"
            >
              <span>Cancel</span>
              <kbd className="hidden rounded border border-white/[0.08] bg-white/[0.04] px-1 py-0.5 font-mono text-[9px] text-white/40 sm:inline-block">
                Esc
              </kbd>
            </button>
            <button
              type="submit"
              className="h-8 rounded-lg bg-white px-4 text-xs font-semibold text-[#050508] transition hover:bg-zinc-200 active:scale-[0.98]"
            >
              Save Changes
            </button>
          </div>
        </div>
      </form>
      {whatsNewOpen && <WhatsNewModal onClose={() => setWhatsNewOpen(false)} />}
    </div>
  );
}

interface ImageLightboxProps {
  attachment: MessageAttachment;
  gallery?: MessageAttachment[];
  initialIndex?: number;
  authorName: string;
  timestamp: string;
  onClose: () => void;
}

export function ImageLightbox({
  attachment,
  gallery,
  initialIndex = 0,
  authorName,
  timestamp,
  onClose,
}: ImageLightboxProps) {
  const items = gallery && gallery.length > 0 ? gallery : [attachment];
  const [index, setIndex] = useState(
    Math.max(0, Math.min(items.length - 1, initialIndex))
  );
  const active = items[index] ?? attachment;
  const hasMultiple = items.length > 1;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (hasMultiple && event.key === 'ArrowLeft') {
        setIndex((prev) => (prev - 1 + items.length) % items.length);
      }
      if (hasMultiple && event.key === 'ArrowRight') {
        setIndex((prev) => (prev + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, hasMultiple, items.length]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={active.name}
      data-keep-dark="true"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-xl sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${GLASS_MODAL_CLASS} flex max-h-[88vh] w-full max-w-[1000px] flex-col`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.02] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium text-white">{active.name}</p>
              {hasMultiple && (
                <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-white/60">
                  {index + 1} / {items.length}
                </span>
              )}
            </div>
            <p className="font-mono text-[11px] tabular-nums text-zinc-400">
              {authorName} · {timestamp} · {active.size}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={active.url}
              download={active.name}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.06] px-3 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.12]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/[0.12] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black/45 p-4">
          {hasMultiple && (
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
              aria-label="Previous image"
              className="absolute left-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] bg-black/60 text-white/85 backdrop-blur-md transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-black/80 active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <img
            key={active.id}
            src={active.url}
            alt={active.name}
            referrerPolicy="no-referrer"
            className="mrdn-preview-in max-h-[72vh] w-auto rounded-xl object-contain"
          />
          {hasMultiple && (
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % items.length)}
              aria-label="Next image"
              className="absolute right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] bg-black/60 text-white/85 backdrop-blur-md transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-black/80 active:scale-95"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
