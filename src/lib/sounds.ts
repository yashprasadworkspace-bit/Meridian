'use client';

export const SOUND_PREF_STORAGE_KEY = 'meridian_sound_enabled';
export const INTRO_PLAYED_STORAGE_KEY = 'meridian_intro_played';
export const SIGNED_IN_STORAGE_KEY = 'meridian_signed_in';

export function isSoundEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const val = window.localStorage.getItem(SOUND_PREF_STORAGE_KEY);
    if (val === null) return true;
    return val !== 'false' && val !== '0';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SOUND_PREF_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage restrictions
  }
}

export function readSoundsEnabled(): boolean {
  return isSoundEnabled();
}

export function persistSoundsEnabled(enabled: boolean): void {
  setSoundEnabled(enabled);
}

export function playIntroOnce(): void {
  try {
    if (typeof window === 'undefined') return;
    const played = window.localStorage.getItem(INTRO_PLAYED_STORAGE_KEY);
    if (played === 'true') return;
    window.localStorage.setItem(INTRO_PLAYED_STORAGE_KEY, 'true');

    if (!isSoundEnabled()) return;
    const audio = new Audio('./sounds/intro.mp3');
    audio.volume = 0.75;
    void audio.play().catch(() => {});
  } catch {
    // Autoplay policy or unsupported format
  }
}

export function playIntroSound(_force = false): void {
  playIntroOnce();
}

export function playNotificationSound(_force = false): void {
  try {
    if (!isSoundEnabled()) return;
    if (typeof window === 'undefined') return;
    const audio = new Audio('./sounds/notification.mp3');
    audio.volume = 0.7;
    void audio.play().catch(() => {});
  } catch {
    // Autoplay policy or unsupported format
  }
}

export function playCountdownTickSound(_isGo = false, _force = false): void {
  try {
    if (!isSoundEnabled()) return;
    if (typeof window === 'undefined') return;
    const audio = new Audio('./sounds/notification.mp3');
    audio.volume = 0.5;
    void audio.play().catch(() => {});
  } catch {
    // Autoplay policy or unsupported format
  }
}
