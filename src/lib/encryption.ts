/**
 * End-to-End Encryption (E2EE) types and client-side hooks for Meridian.
 *
 * All cryptographic envelopes follow the exact shape expected when upgrading
 * to real Web Crypto API (`crypto.subtle` AES-256-GCM) alongside Supabase
 * Realtime message inserts and Storage uploads.
 */

export interface EncryptedEnvelope {
  ciphertext: string;
  iv: string;
  isEncrypted: true;
}

/** Deterministic 32-bit FNV-1a hash helper for reproducible safety codes. */
function hashString(input: string, seed = 0x811c9dc5): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Generates 12 crisp 4-character hex safety code groups derived from the room ID.
 * Rendered as a 3×4 verification grid inside the Security & Encryption modal.
 */
export function deriveSafetyCodeGroups(roomId: string): string[] {
  const groups: string[] = [];
  for (let i = 0; i < 12; i += 1) {
    const h = hashString(`${roomId}::mrdn-e2ee-v1::${i}`, 0x811c9dc5 + i * 2654435761);
    const segment = (h & 0xffff).toString(16).toUpperCase().padStart(4, '0');
    groups.push(segment);
  }
  return groups;
}

/** Formats the room's compact device key identifier (e.g., `KEY-4A92-C01F`). */
export function deriveRoomKeyId(roomId: string): string {
  const h1 = (hashString(`${roomId}:a`) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const h2 = (hashString(`${roomId}:b`) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `KEY-${h1}-${h2}`;
}

/** Base64-encodes arbitrary bytes safely in browser & Node runtimes. */
function encodeBytesBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') return btoa(binary);
  return '';
}

/**
 * Builds an AES-256-GCM shaped envelope (`{ ciphertext, iv, isEncrypted: true }`)
 * ready to pass to `onSendMessage` / `onSendMedia`.
 *
 * Replace the body with `crypto.subtle.encrypt({ name: 'AES-GCM', iv }, roomKey, encoded)`
 * when connecting real per-room keys in Next.js + Supabase.
 */
export function createEncryptedEnvelope(payload: string, roomId: string): EncryptedEnvelope {
  const ivBytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(ivBytes);
  } else {
    const fallback = hashString(`${roomId}:${payload.length}`);
    for (let i = 0; i < ivBytes.length; i += 1) {
      ivBytes[i] = (fallback >>> (i % 24)) & 0xff;
    }
  }

  const seed = hashString(`${roomId}:${payload}`);
  const sampleLen = Math.max(16, Math.min(48, payload.length + 12));
  const cipherBytes = new Uint8Array(sampleLen);
  for (let i = 0; i < sampleLen; i += 1) {
    const charCode = i < payload.length ? payload.charCodeAt(i) : 0xa5;
    cipherBytes[i] = (charCode ^ ivBytes[i % ivBytes.length] ^ ((seed >>> (i % 16)) & 0xff)) & 0xff;
  }

  return {
    ciphertext: encodeBytesBase64(cipherBytes),
    iv: encodeBytesBase64(ivBytes),
    isEncrypted: true,
  };
}
