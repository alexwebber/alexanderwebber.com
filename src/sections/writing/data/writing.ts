// Writing's page loader (spec 005 T032; contracts/routes.md): reads data/writing/ through WritingStore
// once and shapes it for the components: the section and the strand, the followed sources grouped by
// kind (FR-007), the briefs newest first each with its previous and next (FR-015), the list's entries
// (every piece newest first with its date, title, summary and kind: FR-001; slice 4 adds posts), and the
// latest brief's date (Principle V: a missed week shows as an older date, never an error). Undefined
// when there's no Writing. Pure apart from the store; memoised per store.
import { neighbours } from '../domain/weeks.ts';
import type { WritingBrief, WritingCitedSource, WritingFollowedSource, WritingSection, WritingStore, WritingStrand } from './store/index.ts';

export type SourceKind = WritingFollowedSource['kind'];

/** The kinds in the order the intro lists them, with each group's heading. */
export const SOURCE_KINDS: readonly { kind: SourceKind; heading: string }[] = [
  { kind: 'lab-or-tool', heading: 'Labs and tool makers' },
  { kind: 'writer', heading: 'Writers' },
  { kind: 'other', heading: 'Other sources' },
];

export interface SourceGroup {
  kind: SourceKind;
  heading: string;
  /** In the file's order (the projection sorts them by kind, then name). */
  sources: WritingFollowedSource[];
}

export interface BriefView {
  brief: WritingBrief;
  /** The brief before this one in date order, if any. */
  previous: WritingBrief | undefined;
  /** The brief after it, if any. */
  next: WritingBrief | undefined;
  /** The manifest by id, for each item's sources and quotes. */
  cited: ReadonlyMap<string, WritingCitedSource>;
}

/** One line of `/writing/`: a piece of any kind. */
export interface ListEntry {
  kind: 'Brief';
  /** The brief's id (its date). */
  id: string;
  date: string;
  title: string;
  summary: string;
}

export interface WritingView {
  section: WritingSection;
  strand: WritingStrand;
  /** Only the kinds that have sources, in SOURCE_KINDS's order. */
  sourceGroups: SourceGroup[];
  /** Newest first. */
  briefs: BriefView[];
  /** Newest first. */
  entries: ListEntry[];
  /** The latest brief's date, or undefined while there is none. */
  latest: string | undefined;
}

const views = new WeakMap<WritingStore, { view: WritingView | undefined }>();

/** Writing shaped for its pages, or undefined when there's no Writing. Throws what WritingStore throws. */
export function loadWriting(store: WritingStore): WritingView | undefined {
  const memo = views.get(store);
  if (memo) return memo.view;
  const view = shape(store);
  views.set(store, { view });
  return view;
}

function shape(store: WritingStore): WritingView | undefined {
  const data = store.load();
  if (!data) return undefined;
  const oldestFirst = data.briefs;
  const briefs = [...oldestFirst].reverse().map((brief) => ({ brief, ...neighbours(oldestFirst, brief.id), cited: new Map(brief.sources.map((s) => [s.id, s])) }));
  const sourceGroups = SOURCE_KINDS.map(({ kind, heading }) => ({ kind, heading, sources: data.sources.sources.filter((s) => s.kind === kind) })).filter((g) => g.sources.length > 0);
  const entries: ListEntry[] = briefs.map(({ brief }) => ({ kind: 'Brief', id: brief.id, date: brief.id, title: brief.title, summary: brief.summary }));
  return { section: data.section, strand: data.strand, sourceGroups, briefs, entries, latest: briefs[0]?.brief.id };
}

/** A brief's view by id, or undefined. */
export function briefView(view: WritingView, id: string): BriefView | undefined {
  return view.briefs.find((b) => b.brief.id === id);
}
