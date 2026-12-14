// The private-terms reader (spec 006 T010; contracts/guards.md). Made-up terms only; a sentinel checks
// that nothing the reader returns or throws carries a term.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_TERMS_FILE, findPrivateTerms, NO_LIST, parsePrivateTerms, privateTermsRequired, readPrivateTerms } from '../../src/shared/privacy/private-terms.ts';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
function termsFile(text: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'aw-terms-'));
  dirs.push(dir);
  const file = join(dir, 'terms.txt');
  writeFileSync(file, text);
  return file;
}
const MISSING = join(tmpdir(), 'aw-no-such-terms-file.txt');

describe('parsePrivateTerms', () => {
  it('takes one term per line, trimmed, without blanks or # lines, from LF or CRLF', () => {
    expect(parsePrivateTerms('# names\nZorvath\n\n  Two Words  \r\nQuell\r\n')).toEqual(['Zorvath', 'Two Words', 'Quell']);
  });
});

describe('readPrivateTerms', () => {
  it('reads the PRIVATE_TERMS variable first', () => {
    const file = termsFile('Filonym\n');
    expect(readPrivateTerms({ PRIVATE_TERMS: 'Varonym\nOther One\n', PRIVATE_TERMS_FILE: file })).toEqual({ terms: ['Varonym', 'Other One'], source: { kind: 'variable' } });
  });
  it('reads the file named by PRIVATE_TERMS_FILE when the variable is absent or holds no term', () => {
    const file = termsFile('Filonym\n');
    expect(readPrivateTerms({ PRIVATE_TERMS_FILE: file })).toEqual({ terms: ['Filonym'], source: { kind: 'file', file } });
    expect(readPrivateTerms({ PRIVATE_TERMS: ' \n# only a comment\n', PRIVATE_TERMS_FILE: file })?.source).toEqual({ kind: 'file', file });
  });
  it('is undefined with neither', () => {
    expect(readPrivateTerms({ PRIVATE_TERMS_FILE: MISSING })).toBeUndefined();
  });
  it('defaults to the laptop file', () => {
    expect(DEFAULT_TERMS_FILE).toBe('C:\\temp\\private-terms.txt');
    expect(NO_LIST).toBe('private terms: no list (PRIVATE_TERMS or C:\\temp\\private-terms.txt): a deploy build needs one');
  });
});

describe('privateTermsRequired', () => {
  it('is true only when the gate marks a deploy build', () => {
    expect(privateTermsRequired({ PRIVATE_TERMS_REQUIRED: '1' })).toBe(true);
    expect(privateTermsRequired({ PRIVATE_TERMS_REQUIRED: 'true' })).toBe(true);
    expect(privateTermsRequired({ PRIVATE_TERMS_REQUIRED: 'false' })).toBe(false);
    expect(privateTermsRequired({})).toBe(false);
  });
});

describe('findPrivateTerms', () => {
  const terms = ['Zorvath', 'two words', 'a.b'];
  it('finds every place, case-insensitively, on word boundaries, by position and number', () => {
    const text = 'zorvath met Two Words; ZORVATHS no; aXb no; a.b yes; Zorvath.';
    expect(findPrivateTerms(text, terms)).toEqual([
      { term: 0, start: 0, end: 7 },
      { term: 1, start: 12, end: 21 },
      { term: 2, start: 44, end: 47 },
      { term: 0, start: 53, end: 60 },
    ]);
  });
  it('matches letters beyond ASCII as part of a word', () => {
    expect(findPrivateTerms('Zorvathé', terms)).toEqual([]);
    expect(findPrivateTerms('é Zorvath', terms)).toEqual([{ term: 0, start: 2, end: 9 }]);
  });
  it('gives nothing back that carries a term (the sentinel)', () => {
    const hits = findPrivateTerms('Zorvath and two words', terms);
    expect(JSON.stringify(hits)).not.toMatch(/zorvath|two words/i);
    const read = readPrivateTerms({ PRIVATE_TERMS_FILE: MISSING });
    expect(JSON.stringify(read ?? {})).not.toMatch(/zorvath/i);
  });
  it('is the same matcher twice in a row (no global state left in a RegExp)', () => {
    expect(findPrivateTerms('Zorvath', terms)).toEqual(findPrivateTerms('Zorvath', terms));
  });
});
