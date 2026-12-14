// Canonical JSON and its sha256, the base of every approval hash (spec 004's CV items, spec 006's
// home text). Lifted from src/sections/cv/domain/hashes.ts (spec 006 T005), unchanged, so the home
// page can hash its text without importing a section's internals.
//
// Canonical JSON: object keys sorted at every level by UTF-16 code unit, no whitespace, every string
// (keys included) normalised to Unicode NFC; an undefined member is left out, never written as null.
// sha256Hex hashes a string as UTF-8.
//
// Not exported from ./index.ts: node:crypto has no place in a browser bundle.
import { createHash } from 'node:crypto';

/** JSON with keys sorted at every level, no whitespace, strings in NFC. Undefined members are left out. */
export function canonicalJson(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value.normalize('NFC'));
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k.normalize('NFC'), v] as const);
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** The lower-case hex sha256 of a string (as UTF-8) or of bytes. */
export const sha256Hex = (data: string | Uint8Array): string => createHash('sha256').update(data).digest('hex');
