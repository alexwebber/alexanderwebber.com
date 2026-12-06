// The rules across a brief's fields (specs/005-writing/contracts/gate.md; quickstart.md §2), run by
// validate.ts (so validate-data, the build's first hook and WritingStore) on every schema-valid brief,
// and by writing-sources' check-draft.ts on a draft before its PR opens, with `allowAgentTake`.
//
// - The take (FR-012): `take.by: agent`, or empty text.
// - Sources cited (FR-009): an item that cites nothing or cites an id the manifest lacks, a manifest
//   entry no item cites, an id used twice in the manifest or the items.
// - No outside links (FR-010) and no undeclared quote over 12 words (FR-011) in any of the brief's
//   text: the prose fields (each item's happened and matters, the take, trying, each correction) and
//   its one-line fields (the title, the summary, each headline). Not the manifest: it is the sources'
//   own public metadata (FR-025).
// - Quotes (FR-011): more than 30 words from one source across the brief; a quote naming a source the
//   manifest lacks.
// - Items (FR-008): fewer than three is a warning; none is an error (the schema says so too).
// - The week (FR-008): weeks.ts.
//
// Every issue names the file, the entry (`item <id>`, `source <id>`, or none for the brief itself),
// the field and the rule, never the text (contracts/content-files.md *Messages*). An id is printed
// only when it has an id's form (lower-case letters, digits and hyphens); otherwise its position is.
//
// It imports only ./prose.ts, ./quotes.ts and ./weeks.ts, with their .ts extensions, uses erasable
// syntax only and imports no package, so writing-sources can import it straight from a site checkout
// under Node's type stripping (DECISIONS.md 2026-12-05). The issue's shape is the shared DataIssue's,
// declared here rather than imported.
import { PROSE_RULE_TEXT, proseIssues, QUOTED_SPAN_LIMIT, quotedSpans } from './prose.ts';
import { QUOTE_LIMIT, quoteTotals, unknownQuoteSources } from './quotes.ts';
import { weekIssues } from './weeks.ts';

export interface BriefIssue {
  /** Repo-relative path. */
  file: string;
  /** `item <id>`, `source <id>`, or empty for the brief as a whole. */
  entry: string;
  /** Dotted field path inside the entry, e.g. `take.by`; empty for the entry as a whole. */
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

/** The parts of a brief the rules read: the schema's WritingBrief has this shape. */
export interface BriefInput {
  id: string;
  week: { from: string; to: string };
  title: string;
  summary: string;
  items: readonly {
    id: string;
    headline: string;
    happened: string;
    matters: string;
    cites: readonly string[];
    quotes?: readonly { source: string; text: string }[];
  }[];
  take: { by: string; text: string };
  trying?: string;
  sources: readonly { id: string }[];
  corrections?: readonly { date: string; text: string }[];
}

export interface CheckBriefOptions {
  /** writing-sources' draft check: a take still `by: agent` is expected there (the owner confirms it in the PR). */
  allowAgentTake?: boolean;
}

/** The messages, in quickstart.md §2's words (formatIssue puts the file, entry and field before them). */
export const MESSAGES = {
  takeByAgent: "is the agent's (FR-012): rewrite or confirm it and set by: owner",
  takeEmpty: "is empty (FR-012): the take is the owner's own view",
  citesNothing: 'cites nothing (FR-009)',
  citesUnknown: (id: string) => `cites ${id}, not in sources (FR-009)`,
  notCited: 'is not cited (FR-009)',
  itemIdTwice: 'is used by another item',
  sourceIdTwice: 'is used by another source in the manifest',
  outsideLink: (what: string, line: number, column: number) => `links outside the site (FR-010): ${what} at line ${line}, column ${column}`,
  quotedSpan: (words: number, line: number, column: number) =>
    `has a ${words}-word quoted span at line ${line}, column ${column}: declare it as a quote (FR-011: at most ${QUOTED_SPAN_LIMIT} words undeclared)`,
  quotesOver: (id: string, words: number) => `quotes from ${id} total ${words} words (limit ${QUOTE_LIMIT}; FR-011)`,
  quoteUnknown: (id: string) => `names ${id}, not in sources (FR-011)`,
  noItems: 'has no items (FR-008)',
  fewItems: (count: number) => `has ${count} item${count === 1 ? '' : 's'} (FR-008: three to five normally; fewer only in a short week)`,
  weekNotId: "is not the brief's id (FR-008): a brief's week ends on the Friday it was drafted for",
  weekSpan: (days: number) => `is ${days} day${Math.abs(days) === 1 ? '' : 's'} before week.to (FR-008): expected 6, or 13 for a brief covering two weeks`,
  notADate: 'is not a date (expected YYYY-MM-DD)',
} as const;

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** An id as messages show it: itself when it has an id's form, else `at <position>` (it could be any text). */
export function shownId(id: unknown, index: number): string {
  return typeof id === 'string' && ID.test(id) ? id : `at position ${index + 1}`;
}

/** Outside links and long undeclared quotes in one text field, as issues (validate.ts uses it for section.yaml and strand.yaml too). */
export function textIssues(file: string, entry: string, field: string, text: string): BriefIssue[] {
  const issues: BriefIssue[] = [];
  const add = (message: string) => issues.push({ file, entry, field, message, severity: 'error' });
  for (const issue of proseIssues(text)) add(MESSAGES.outsideLink(PROSE_RULE_TEXT[issue.rule], issue.line, issue.column));
  for (const span of quotedSpans(text)) if (span.words > QUOTED_SPAN_LIMIT) add(MESSAGES.quotedSpan(span.words, span.line, span.column));
  return issues;
}

/** Every slice-1 rule of contracts/gate.md over one brief. `file` is its repo-relative path, for messages. */
export function checkBrief(brief: BriefInput, file: string, options: CheckBriefOptions = {}): BriefIssue[] {
  const issues: BriefIssue[] = [];
  const add = (entry: string, field: string, message: string, severity: BriefIssue['severity'] = 'error') =>
    issues.push({ file, entry, field, message, severity });
  const itemEntry = (index: number) => `item ${shownId(brief.items[index]?.id, index)}`;
  const sourceEntry = (index: number) => `source ${shownId(brief.sources[index]?.id, index)}`;

  // The take.
  if (brief.take.by === 'agent' && !options.allowAgentTake) add('', 'take.by', MESSAGES.takeByAgent);
  if (brief.take.text.trim() === '') add('', 'take.text', MESSAGES.takeEmpty);

  // Items: how many, and their ids.
  if (brief.items.length === 0) add('', 'items', MESSAGES.noItems);
  else if (brief.items.length < 3) add('', 'items', MESSAGES.fewItems(brief.items.length), 'warning');
  const itemIds = new Set<string>();
  brief.items.forEach((item, index) => {
    if (itemIds.has(item.id)) add(itemEntry(index), 'id', MESSAGES.itemIdTwice);
    itemIds.add(item.id);
  });

  // Sources cited: the manifest's ids, every cite resolving, every entry cited.
  const manifest = brief.sources.map((source) => source.id);
  const manifestIds = new Set<string>();
  brief.sources.forEach((source, index) => {
    if (manifestIds.has(source.id)) add(sourceEntry(index), 'id', MESSAGES.sourceIdTwice);
    manifestIds.add(source.id);
  });
  const cited = new Set<string>();
  brief.items.forEach((item, index) => {
    if (item.cites.length === 0) add(itemEntry(index), 'cites', MESSAGES.citesNothing);
    item.cites.forEach((id, c) => {
      cited.add(id);
      if (!manifestIds.has(id)) add(itemEntry(index), `cites[${c}]`, MESSAGES.citesUnknown(shownId(id, c)));
    });
  });
  const reported = new Set<string>();
  brief.sources.forEach((source, index) => {
    if (cited.has(source.id) || reported.has(source.id)) return;
    reported.add(source.id);
    add(sourceEntry(index), '', MESSAGES.notCited);
  });

  // Quotes: words per source across the brief, and sources the manifest lacks.
  for (const total of quoteTotals(brief.items)) {
    if (total.over !== undefined && manifestIds.has(total.source)) add(itemEntry(total.over), 'quotes', MESSAGES.quotesOver(shownId(total.source, 0), total.words));
  }
  for (const unknown of unknownQuoteSources(brief.items, manifest)) {
    add(itemEntry(unknown.item), `quotes[${unknown.quote}].source`, MESSAGES.quoteUnknown(shownId(unknown.source, unknown.quote)));
  }

  // The brief's text: outside links and undeclared quotes.
  const text = (entry: string, field: string, value: string | undefined) => {
    if (value !== undefined) issues.push(...textIssues(file, entry, field, value));
  };
  text('', 'title', brief.title);
  text('', 'summary', brief.summary);
  brief.items.forEach((item, index) => {
    text(itemEntry(index), 'headline', item.headline);
    text(itemEntry(index), 'happened', item.happened);
    text(itemEntry(index), 'matters', item.matters);
  });
  text('', 'take.text', brief.take.text);
  text('', 'trying', brief.trying);
  (brief.corrections ?? []).forEach((correction, index) => text('', `corrections[${index}].text`, correction.text));

  // The week.
  for (const issue of weekIssues(brief.id, brief.week)) {
    const message = issue.rule === 'not-id' ? MESSAGES.weekNotId : issue.rule === 'span' ? MESSAGES.weekSpan(issue.days!) : MESSAGES.notADate;
    add('', issue.field, message);
  }

  return issues;
}
