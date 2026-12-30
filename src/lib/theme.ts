export type ThemeMode = 'dark' | 'light';
export type ThemePreference = 'dark' | 'light' | 'system';

export const THEME_STORAGE_KEY = 'meridian_theme_v2';
export const MERIDIAN_THEME_KEY = 'meridian_theme';
const LEGACY_THEME_KEYS = ['meridian-theme', 'theme'] as const;

function clearLegacyThemeKeys(storage?: Partial<Pick<Storage, 'removeItem'>> | null): void {
  try {
    if (!storage || typeof storage.removeItem !== 'function') return;
    for (const key of LEGACY_THEME_KEYS) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage removal errors
  }
}

export function resolveThemeMode(value: unknown): ThemeMode {
  return value === 'dark' ? 'dark' : 'light';
}

export function resolveThemePreference(value: unknown): ThemePreference {
  if (value === 'light' || value === 'dark' || value === 'system') return value;
  return 'dark';
}

export function resolveEffectiveTheme(pref: ThemePreference): ThemeMode {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

export function cycleThemePreference(current: ThemePreference): ThemePreference {
  if (current === 'light') return 'dark';
  if (current === 'dark') return 'system';
  return 'light';
}

export function toggleThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function readStoredTheme(
  storage?: Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'removeItem'>> | null
): ThemeMode {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return 'light';
    const raw = store.getItem(THEME_STORAGE_KEY);
    if (!raw) {
      clearLegacyThemeKeys(store);
      return 'light';
    }
    return resolveThemeMode(raw);
  } catch {
    return 'light';
  }
}

export function readStoredThemePreference(
  storage?: Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'removeItem'>> | null
): ThemePreference {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return 'dark';
    const primary = store.getItem(MERIDIAN_THEME_KEY);
    if (primary === 'light' || primary === 'dark' || primary === 'system') {
      return primary;
    }
    const raw = store.getItem(THEME_STORAGE_KEY);
    if (!raw) {
      clearLegacyThemeKeys(store);
      return 'dark';
    }
    return resolveThemePreference(raw);
  } catch {
    return 'dark';
  }
}

export function persistTheme(
  mode: ThemeMode | ThemePreference,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return;
    store.setItem(THEME_STORAGE_KEY, mode);
    store.setItem(MERIDIAN_THEME_KEY, mode);
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

export function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
}
