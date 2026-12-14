// The private-terms list (specs/006-home-page/contracts/guards.md; FR-016; owner, 13 Dec 2026): names,
// places and details that must never be published. The list is itself private: never committed,
// printed, quoted in a message or put in an artifact. One reader for its three users (pr-ready, the
// home page's build guard and scan-privacy), so they read it alike:
//
// - in CI, the PRIVATE_TERMS variable (the PRIVATE_TERMS Actions secret, one term per line), passed by
//   the gate action to the build and scan-privacy steps only;
// - on the laptop, the file named by PRIVATE_TERMS_FILE (default C:\temp\private-terms.txt);
// - neither: undefined. A build that will be deployed (PRIVATE_TERMS_REQUIRED=1, set by the gate
//   action from its live-freshness input) then fails with NO_LIST; any other build warns.
//
// A match is reported by position and the term's number in the list, never by the term.
import { existsSync, readFileSync } from 'node:fs';

export const DEFAULT_TERMS_FILE = 'C:\\temp\\private-terms.txt';
export const NO_LIST = `private terms: no list (PRIVATE_TERMS or ${DEFAULT_TERMS_FILE}): a deploy build needs one`;
export const NO_LIST_WARNING = `private terms: no list (PRIVATE_TERMS or ${DEFAULT_TERMS_FILE}): not checked (a deploy build would fail)`;

export interface PrivateTerms {
  terms: string[];
  /** Where the list came from: the variable, or the file (named, never its contents). */
  source: { kind: 'variable' } | { kind: 'file'; file: string };
}

type Env = Readonly<Record<string, string | undefined>>;

/** One term per line; blank lines and lines starting with # are left out; each line trimmed. */
export function parsePrivateTerms(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

/** The file the list is read from when the variable is absent. */
export const privateTermsFile = (env: Env = process.env): string => env.PRIVATE_TERMS_FILE || DEFAULT_TERMS_FILE;

/** The list from PRIVATE_TERMS, else from the file, else undefined. A variable holding no term counts as absent. */
export function readPrivateTerms(env: Env = process.env): PrivateTerms | undefined {
  const variable = parsePrivateTerms(env.PRIVATE_TERMS ?? '');
  if (variable.length > 0) return { terms: variable, source: { kind: 'variable' } };
  const file = privateTermsFile(env);
  if (!existsSync(file)) return undefined;
  return { terms: parsePrivateTerms(readFileSync(file, 'utf8')), source: { kind: 'file', file } };
}

/** True when this build will be deployed, so a missing list must fail it (the gate action sets it). */
export const privateTermsRequired = (env: Env = process.env): boolean => env.PRIVATE_TERMS_REQUIRED === '1' || env.PRIVATE_TERMS_REQUIRED === 'true';

/** A compiled matcher per term: case-insensitive, and not inside a longer word ("Ann" misses "Annual"). */
export function termMatchers(terms: readonly string[]): RegExp[] {
  return terms.map((term) => new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu'));
}

export interface TermHit {
  /** The term's place in the list, from 0. */
  term: number;
  /** Where it starts and ends in the text (UTF-16 offsets). */
  start: number;
  end: number;
}

/** Every place a term occurs in `text`, in order: positions and the term's number, never the term. */
export function findPrivateTerms(text: string, terms: readonly string[]): TermHit[] {
  const hits: TermHit[] = [];
  termMatchers(terms).forEach((re, term) => {
    for (const match of text.matchAll(re)) hits.push({ term, start: match.index, end: match.index + match[0].length });
  });
  return hits.sort((a, b) => a.start - b.start || a.term - b.term);
}
