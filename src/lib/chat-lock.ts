/**
 * 4-digit passcode hashing and persistence helpers for Meridian Lock Chat.
 */

export const LOCK_PIN_STORAGE_KEY = 'meridian_chat_lock_pin_v1';
export const LOCKED_CHATS_STORAGE_KEY = 'meridian_locked_chats_v1';

export function isValidFourDigitPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

/** Deterministic salted FNV-1a hash so the raw PIN isn't stored in plaintext. */
export function hashPasscode(pin: string): string {
  const input = `meridian-pin-v1:${pin}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `mrdn1:${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function readStoredPinHash(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(LOCK_PIN_STORAGE_KEY);
    return raw && raw.startsWith('mrdn1:') ? raw : null;
  } catch {
    return null;
  }
}

export function hasStoredPasscode(): boolean {
  return readStoredPinHash() !== null;
}

export function savePasscode(pin: string): boolean {
  if (!isValidFourDigitPin(pin)) return false;
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(LOCK_PIN_STORAGE_KEY, hashPasscode(pin));
    return true;
  } catch {
    return false;
  }
}

export function verifyPasscode(pin: string): boolean {
  if (!isValidFourDigitPin(pin)) return false;
  const stored = readStoredPinHash();
  if (!stored) return false;
  return stored === hashPasscode(pin);
}

export function clearPasscode(): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(LOCK_PIN_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function readLockedChatIds(): string[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(LOCKED_CHATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)
      : [];
  } catch {
    return [];
  }
}

export function persistLockedChatIds(ids: string[]): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCKED_CHATS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage restrictions
  }
}
