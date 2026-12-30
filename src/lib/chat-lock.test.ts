import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOCKED_CHATS_STORAGE_KEY,
  clearPasscode,
  hasStoredPasscode,
  hashPasscode,
  isValidFourDigitPin,
  persistLockedChatIds,
  readLockedChatIds,
  savePasscode,
  verifyPasscode,
} from './chat-lock';

test('isValidFourDigitPin validates strictly 4 numeric digits', () => {
  assert.equal(isValidFourDigitPin('1234'), true);
  assert.equal(isValidFourDigitPin('0007'), true);
  assert.equal(isValidFourDigitPin('123'), false);
  assert.equal(isValidFourDigitPin('12345'), false);
  assert.equal(isValidFourDigitPin('12a4'), false);
});

test('savePasscode, verifyPasscode, and clearPasscode round-trip hashed PIN safely', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };

  try {
    assert.equal(hasStoredPasscode(), false);
    assert.equal(savePasscode('4829'), true);
    assert.equal(hasStoredPasscode(), true);
    assert.equal(verifyPasscode('4829'), true);
    assert.equal(verifyPasscode('0000'), false);
    assert.notEqual(hashPasscode('4829'), '4829');

    clearPasscode();
    assert.equal(hasStoredPasscode(), false);
    assert.equal(verifyPasscode('4829'), false);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('persistLockedChatIds and readLockedChatIds persist locked conversation IDs', () => {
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
    persistLockedChatIds(['conv-main-room', 'conv-alex']);
    assert.ok(store.get(LOCKED_CHATS_STORAGE_KEY)?.includes('conv-alex'));
    assert.deepEqual(readLockedChatIds(), ['conv-main-room', 'conv-alex']);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
