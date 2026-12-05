// Made-up Writing files for tests (spec 005, T022): every word from a fixed seed over lorem-style words
// (lorem from journey.ts), titles like "A made-up release note", addresses on example.com and
// example.org. Never real text, and nothing from any real source (tasks.md *Privacy*).
//
// - section(), strand(), sources(), brief(overrides), item(id, overrides), cited(id, overrides): one
//   valid made-up value each; the default brief has three items, each citing its own source, and a
//   take by the owner, so it passes every rule.
// - writingFiles(): a full valid set (section, strand, sources and one brief), which a test edits to
//   plant one problem.
// - writeWriting(root, files): writes data/writing/ under `root` as YAML (a file left undefined isn't
//   written), and the raw text of any `extra` files as given.
// - withSentinel(files, word): the same set with `word` planted in every one of Writing's text fields
//   (every prose and one-line field, the quotes, and the manifest's and followed sources' names), for
//   the sentinel test: no message may contain it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { lorem } from './journey.ts';

export { lorem };

type Value = Record<string, any>;

export const SECTION = 'data/writing/section.yaml';
export const STRAND = 'data/writing/agentic-perspectives/strand.yaml';
export const SOURCES = 'data/writing/agentic-perspectives/sources.yaml';
export const briefPath = (id: string) => `data/writing/agentic-perspectives/briefs/${id}.yaml`;
export const BRIEF_ID = '2026-12-11';
export const BRIEF = briefPath(BRIEF_ID);

export function section(overrides: Value = {}): Value {
  return { title: 'Writing', description: 'A made-up description of the writing section.', intro: `${lorem(101, 14)}, see [the strand](/writing/agentic-perspectives/).`, ...overrides };
}

export function strand(overrides: Value = {}): Value {
  return {
    title: 'Agentic Perspectives',
    description: 'A made-up line on a weekly brief.',
    intro: `${lorem(111, 12)}.\n\n${lorem(112, 9)}.`,
    how_made: `${lorem(113, 15)}, *${lorem(114, 2)}*.`,
    note: 'Made-up words: drafted by an agent from the listed sources; edited and approved by the owner.',
    ...overrides,
  };
}

export function followed(id: string, overrides: Value = {}): Value {
  return { id, name: `${lorem(id.length + 120, 2)} news`, kind: 'lab-or-tool', homepage: `https://example.com/${id}/`, read: 'feed', checked: '2026-12-08', ...overrides };
}

export function sources(overrides: Value = {}): Value {
  return { generated: '2026-12-10', sources: [followed('example-labs'), followed('a-writer', { name: 'A. Writer', kind: 'writer', homepage: 'https://example.org/' })], ...overrides };
}

export function cited(id: string, overrides: Value = {}): Value {
  return { id, title: 'A made-up release note', url: `https://example.com/news/${id}`, author: 'Example Labs', date: '2026-12-08', from: 'example-labs', ...overrides };
}

/** A fixed seed from an id, so an item's words don't depend on what else a test builds. */
const seedOf = (id: string) => [...id].reduce((sum, c, i) => sum + c.charCodeAt(0) * (i + 1), 200);

export function item(id: string, overrides: Value = {}): Value {
  const s = seedOf(id);
  return { id, headline: `A made-up headline ${lorem(s, 3).toLowerCase()}`, happened: `${lorem(s + 1, 20)}.`, matters: `${lorem(s + 2, 18)}.`, cites: ['s1'], ...overrides };
}

export function brief(overrides: Value = {}): Value {
  return {
    id: BRIEF_ID,
    week: { from: '2026-12-05', to: BRIEF_ID },
    title: 'Agentic Perspectives: the week to 11 December 2026',
    summary: 'A made-up line saying what this week adds up to.',
    items: [item('review-loops', { cites: ['s1'] }), item('evals-in-ci', { cites: ['s2'] }), item('sandboxes', { cites: ['s3'] })],
    take: { by: 'owner', text: `${lorem(150, 25)}.` },
    sources: [cited('s1'), cited('s2', { title: 'A made-up changelog entry', url: 'https://example.com/changelog/1-2' }), cited('s3', { title: 'A made-up essay', url: 'https://example.org/evals', author: 'A. Writer', from: 'hand-in' })],
    ...overrides,
  };
}

export interface WritingFiles {
  section?: Value;
  strand?: Value;
  sources?: Value;
  briefs: Value[];
  /** Other files, repo-relative path to raw text. */
  extra?: Record<string, string>;
}

export function writingFiles(): WritingFiles {
  return { section: section(), strand: strand(), sources: sources(), briefs: [brief()] };
}

export const yaml = (value: unknown) => stringify(value, { lineWidth: 0 });

export function writeWriting(root: string, files: WritingFiles): void {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  if (files.section) write(SECTION, yaml(files.section));
  if (files.strand) write(STRAND, yaml(files.strand));
  if (files.sources) write(SOURCES, yaml(files.sources));
  for (const b of files.briefs) write(briefPath(String(b.id)), yaml(b));
  for (const [path, text] of Object.entries(files.extra ?? {})) write(path, text);
}

/** Every text field of Writing's files: [object, key] pairs whose value is Writing's words (not an id, date, address or enum). */
function textSlots(files: WritingFiles): [Value, string][] {
  const slots: [Value, string][] = [];
  const add = (obj: Value | undefined, ...keys: string[]) => {
    if (!obj) return;
    for (const key of keys) if (typeof obj[key] === 'string') slots.push([obj, key]);
  };
  add(files.section, 'title', 'description', 'intro');
  add(files.strand, 'title', 'description', 'intro', 'how_made', 'note');
  for (const source of files.sources?.sources ?? []) add(source, 'name');
  for (const b of files.briefs) {
    add(b, 'title', 'summary', 'trying');
    add(b.take, 'text');
    for (const i of b.items ?? []) {
      add(i, 'headline', 'happened', 'matters');
      for (const q of i.quotes ?? []) add(q, 'text');
    }
    for (const s of b.sources ?? []) add(s, 'title', 'author');
    for (const c of b.corrections ?? []) add(c, 'text');
  }
  return slots;
}

/** A copy of `files` with `word` added to every text field (at the start of prose, so a column points at it). */
export function withSentinel(files: WritingFiles, word: string): WritingFiles {
  const copy = structuredClone(files);
  for (const [obj, key] of textSlots(copy)) obj[key] = `${word} ${obj[key]}`;
  return copy;
}
