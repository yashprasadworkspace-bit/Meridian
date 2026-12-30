import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SOUND_PREF_STORAGE_KEY,
  persistSoundsEnabled,
  playIntroSound,
  playNotificationSound,
  readSoundsEnabled,
} from './sounds';

test('readSoundsEnabled defaults to true and tolerates missing window', () => {
  assert.equal(readSoundsEnabled(), true);
});

test('persistSoundsEnabled and readSoundsEnabled round-trip via localStorage', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };

  try {
    assert.equal(readSoundsEnabled(), true);
    persistSoundsEnabled(false);
    assert.equal(store.get(SOUND_PREF_STORAGE_KEY), 'false');
    assert.equal(readSoundsEnabled(), false);

    persistSoundsEnabled(true);
    assert.equal(store.get(SOUND_PREF_STORAGE_KEY), 'true');
    assert.equal(readSoundsEnabled(), true);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('playIntroSound and playNotificationSound never throw when AudioContext is unavailable', () => {
  assert.doesNotThrow(() => playIntroSound(true));
  assert.doesNotThrow(() => playNotificationSound(true));
});
