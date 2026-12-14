// The shared canonical JSON and sha256 (spec 006 T005), lifted from the CV's hashes.ts; the CV's own
// hash tests (cv-hashes.test.ts) still run against the CV's re-export.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { canonicalJson, sha256Hex } from '../../src/shared/format/canonical-json.ts';
import * as cvHashes from '../../src/sections/cv/domain/hashes.ts';

describe('canonicalJson', () => {
  it('sorts keys at every level and adds no whitespace', () => {
    expect(canonicalJson({ b: [{ d: 1, c: 2 }], a: 'x' })).toBe('{"a":"x","b":[{"c":2,"d":1}]}');
  });
  it('sorts by UTF-16 code unit, not locale', () => {
    expect(canonicalJson({ b: 1, B: 2, a: 3 })).toBe('{"B":2,"a":3,"b":1}');
  });
  it('writes NFC and NFD forms of the same text alike, keys included', () => {
    const nfd = 'Café';
    expect(canonicalJson({ [nfd]: nfd })).toBe(canonicalJson({ 'Café': 'Café' }));
  });
  it('leaves out an undefined member rather than writing null, and keeps a real null', () => {
    expect(canonicalJson({ a: 1, b: undefined })).toBe('{"a":1}');
    expect(canonicalJson({ a: 1, b: null })).toBe('{"a":1,"b":null}');
  });
  it('writes numbers, booleans and nested arrays as JSON does', () => {
    expect(canonicalJson([1, true, 'x', [2.5, false]])).toBe('[1,true,"x",[2.5,false]]');
  });
});

describe('sha256Hex', () => {
  it('hashes strings as UTF-8 and bytes as they are', () => {
    expect(sha256Hex('é')).toBe(createHash('sha256').update(Buffer.from('é', 'utf8')).digest('hex'));
    expect(sha256Hex(new Uint8Array([1, 2, 3]))).toBe(createHash('sha256').update(Buffer.from([1, 2, 3])).digest('hex'));
    expect(sha256Hex('')).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('the CV re-exports the shared functions', () => {
  it('is the same function, so every stored CV hash still matches', () => {
    expect(cvHashes.canonicalJson).toBe(canonicalJson);
    expect(cvHashes.sha256Hex).toBe(sha256Hex);
  });
});
