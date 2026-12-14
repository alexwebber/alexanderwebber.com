// The home page never says the owner is looking for work (FR-018; owner, 12 Dec 2026: no "open to
// work" wording on the public page). The phrase list isn't private, so it's committed and tested here;
// the private terms (FR-016) come from src/shared/privacy/private-terms.ts. Both are checked over every
// field of data/home/page.yaml at build start and in validate-data, and over the built page by
// scripts/scan-privacy.ts. Hits are reported by file, entry and field, never by the text or the term
// (contracts/guards.md).
import { findPrivateTerms } from '../../shared/privacy/private-terms.ts';
import type { DataIssue } from '../../shared/storage/index.ts';
import { homeTextFields, PAGE_FILE, type HomeText } from '../text.ts';

/**
 * The phrases and their close forms, each a run of words; between words any spacing or a hyphen.
 * Matched case-insensitively, not inside a longer word.
 */
export const JOB_SEEKING_PHRASES: readonly string[] = [
  'open to work',
  'open for work',
  'open to new opportunities',
  'open to opportunities',
  'open to new roles',
  'opentowork',
  'looking for work',
  'looking for a job',
  'looking for a new job',
  'looking for a role',
  'looking for a new role',
  'looking for new opportunities',
  'looking for opportunities',
  'available for work',
  'available for hire',
  'available to hire',
  'available for new opportunities',
  'available for a new role',
  'seeking work',
  'seeking a role',
  'seeking a new role',
  'seeking new roles',
  'seeking new opportunities',
  'seeking opportunities',
  'seeking employment',
  'job hunting',
  'job seeking',
  'job searching',
  'hire me',
];

const MATCHERS = JOB_SEEKING_PHRASES.map(
  (phrase) => new RegExp(`(?<![\\p{L}\\p{N}])${phrase.split(' ').map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\-]+')}(?![\\p{L}\\p{N}])`, 'iu'),
);

/** True when the text says the owner is looking for work. */
export function saysLookingForWork(text: string): boolean {
  return MATCHERS.some((re) => re.test(text));
}

/** The first place the text says it, as a position and length (for scan-privacy), or undefined. */
export function findLookingForWork(text: string): { index: number; length: number } | undefined {
  let first: { index: number; length: number } | undefined;
  for (const re of MATCHERS) {
    const match = re.exec(text);
    if (match && (!first || match.index < first.index)) first = { index: match.index, length: match[0].length };
  }
  return first;
}

export const LOOKING_FOR_WORK = 'says the owner is looking for work (FR-018)';
export const HOLDS_PRIVATE_TERM = 'holds a private term (FR-016)';

/**
 * Every field of the home text that says the owner is looking for work, or holds a private term
 * (when a list is given). One issue per field and rule; never the text or the term.
 */
export function checkHomeText(text: HomeText, terms?: readonly string[]): DataIssue[] {
  const issues: DataIssue[] = [];
  for (const { entry, field, value } of homeTextFields(text)) {
    if (saysLookingForWork(value)) issues.push({ file: PAGE_FILE, entry, field, message: LOOKING_FOR_WORK, severity: 'error' });
    if (terms && findPrivateTerms(value, terms).length > 0) issues.push({ file: PAGE_FILE, entry, field, message: HOLDS_PRIVATE_TERM, severity: 'error' });
  }
  return issues;
}
