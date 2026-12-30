import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  persistTheme,
  readStoredTheme,
  resolveThemeMode,
  toggleThemeMode,
} from './theme';

test('resolveThemeMode defaults unknown values to light', () => {
  assert.equal(resolveThemeMode('light'), 'light');
  assert.equal(resolveThemeMode('dark'), 'dark');
  assert.equal(resolveThemeMode(null), 'light');
  assert.equal(resolveThemeMode('sepia'), 'light');
});

test('toggleThemeMode switches between dark and light', () => {
  assert.equal(toggleThemeMode('dark'), 'light');
  assert.equal(toggleThemeMode('light'), 'dark');
});

test('readStoredTheme and persistTheme round-trip using storage key', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };

  assert.equal(readStoredTheme(mockStorage), 'light');
  persistTheme('dark', mockStorage);
  assert.equal(map.get(THEME_STORAGE_KEY), 'dark');
  assert.equal(readStoredTheme(mockStorage), 'dark');
});

test('readStoredTheme ignores and clears legacy dark keys on first load', () => {
  const map = new Map<string, string>([
    ['meridian-theme', 'dark'],
    ['theme', 'dark'],
  ]);
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
  };

  assert.equal(THEME_STORAGE_KEY, 'meridian_theme_v2');
  assert.equal(readStoredTheme(mockStorage), 'light');
  assert.equal(map.has('meridian-theme'), false);
  assert.equal(map.has('theme'), false);
});

test('storage helpers safely swallow errors', () => {
  const brokenStorage = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
  };

  assert.equal(readStoredTheme(brokenStorage), 'light');
  assert.doesNotThrow(() => persistTheme('light', brokenStorage));
});
