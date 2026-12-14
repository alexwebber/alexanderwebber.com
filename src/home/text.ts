// The home page's own words (specs/006-home-page/contracts/home-text.md, data-model.md *Home text*):
// reads data/home/page.yaml through the shared SchemaSet, then the rules across fields, then the
// owner's approval. Used by the home integration's build hook (a refusal stops a listed build before
// dist/ is emptied) and by scripts/validate-data.ts (so text waiting for go-live is proven on every PR
// while the stub is served).
//
// - No data/home/page.yaml: no text (a listed build stops, since the new page can't render without
//   its words; an unlisted one is unaffected).
// - Any file in data/home/ but page.yaml and the photo it names is refused, naming the file.
// - A list item's id is unique within its list; an `until` date is a real day.
// - The approval: approved.sha256 must equal homeSha256 of the file as parsed, with the photo's bytes
//   when there's a photo, or the text is refused until the owner approves it again.
//
// Messages name the file, the entry (`building.<id>`) and the field; they never quote a value from
// the file (FR-016's sentinel test in tests/unit/home/text.test.ts plants a word in every field).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalJson, sha256Hex } from '../shared/format/canonical-json.ts';
import { DataValidationError, fieldPath, listDataFiles, parseDataFile, SchemaSet, type DataIssue, type SchemaIssue } from '../shared/storage/index.ts';
import type { HomeList, HomeListItem, HomePage } from './generated/index.ts';
import { HOME_SCHEMAS, type HomeSchema } from './schemas.ts';

export type { HomeList, HomeListItem, HomePage };
/** The home page's text as approved: data/home/page.yaml, parsed and checked. */
export type HomeText = HomePage;

export const DATA_DIR = 'data/home';
export const PAGE_FILE = `${DATA_DIR}/page.yaml`;
/** The two lists, in page order; refusals name an item as `<list>.<id>`. */
export const LISTS = ['building', 'coming'] as const;
export type ListName = (typeof LISTS)[number];

export const UNEXPECTED_FILE = 'is not a home page file (data/home/ holds page.yaml and the photo it names only)';
export const MISSING_PHOTO = 'names a photo that is not in data/home/';
export const DUPLICATE_ID = 'is used by an earlier item in this list (each id is unique within its list)';
export const NOT_A_DAY = 'is not a real day (expected YYYY-MM-DD)';
export const NO_APPROVAL = 'has no approval: the owner must approve the text, then approve-story --home writes date and sha256';
export const changedSinceApproval = (date: string): string =>
  `the text has changed since the owner approved it on ${date}: the owner must approve it again`;

/**
 * What the approval covers (data-model.md *The approval hash*): the sha256 of the canonical JSON of
 * every field but `approved`, as YAML 1.2 parsed them; with a photo, `photo.bytes` (the sha256 of the
 * file's bytes) is added, so a photo swapped under the same name needs a fresh approval. A field
 * absent is absent from the JSON, never null. Line endings and comments in the file don't count.
 */
export function homeHashedFields(text: Omit<HomePage, 'approved'> & { approved?: unknown }, photoBytes?: Uint8Array): Record<string, unknown> {
  const { approved: _approved, ...hashed } = text as Record<string, unknown>;
  if (text.photo) {
    if (!photoBytes) throw new Error('the home text is hashed with its photo bytes');
    hashed.photo = { ...text.photo, bytes: sha256Hex(photoBytes) };
  }
  return hashed;
}

/** The sha256 the text's `approved.sha256` must equal. A text with a photo needs the photo's bytes. */
export function homeSha256(text: Omit<HomePage, 'approved'> & { approved?: unknown }, photoBytes?: Uint8Array): string {
  return sha256Hex(canonicalJson(homeHashedFields(text, photoBytes)));
}

const schemaSets = new Map<string, SchemaSet<HomeSchema>>();
function homeSchemas(schemaRoot: string): SchemaSet<HomeSchema> {
  let set = schemaSets.get(schemaRoot);
  if (!set) {
    set = new SchemaSet(join(schemaRoot, 'schemas'), HOME_SCHEMAS);
    schemaSets.set(schemaRoot, set);
  }
  return set;
}

export interface HomeTextResult {
  /** Undefined when there's no page.yaml, or while any error stands. */
  text: HomeText | undefined;
  issues: DataIssue[];
}

/** True when the home page's text exists: data/home/page.yaml is there. */
export function homeTextExists(root: string = process.cwd()): boolean {
  return existsSync(join(root, PAGE_FILE));
}

/**
 * Reads and checks data/home/ under `root`, against the schemas under `schemaRoot` (a preview's or a
 * drill's folder holds only data/). Every problem is reported at once; `text` is set only when there
 * are none. Guards over the words (job-seeking phrases, private terms, links) are src/home/guards/'s.
 */
export function readHomeText(root: string = process.cwd(), schemaRoot: string = root): HomeTextResult {
  const issues: DataIssue[] = [];
  const add = (file: string, entry: string, field: string, message: string) => issues.push({ file, entry, field, message, severity: 'error' });

  const files = listDataFiles(root, DATA_DIR);
  if (!files.includes(PAGE_FILE)) {
    for (const file of files) add(file, '', '', UNEXPECTED_FILE);
    return { text: undefined, issues };
  }

  const parsed = parseDataFile(PAGE_FILE, readFileSync(join(root, PAGE_FILE), 'utf8'));
  if ('error' in parsed) {
    add(PAGE_FILE, '', '', parsed.error);
    for (const file of files) if (file !== PAGE_FILE) add(file, '', '', UNEXPECTED_FILE);
    return { text: undefined, issues };
  }
  const value = parsed.value;

  // The photo it names is the only other file allowed; read the name only from a string, so a
  // schema-invalid photo block doesn't make a stray file look expected.
  const photoName = at(at(value, 'photo'), 'file');
  const photoFile = typeof photoName === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/.test(photoName) ? `${DATA_DIR}/${photoName}` : undefined;
  for (const file of files) if (file !== PAGE_FILE && file !== photoFile) add(file, '', '', UNEXPECTED_FILE);

  for (const problem of homeSchemas(schemaRoot).validate('home/page', value)) {
    const { entry, field } = locate(value, problem.path);
    add(PAGE_FILE, entry, field, schemaMessage(value, problem));
  }
  if (issues.length > 0) return { text: undefined, issues };

  const text = value as HomePage;
  for (const list of LISTS) {
    const seen = new Set<string>();
    text[list].items.forEach((item, index) => {
      if (seen.has(item.id)) add(PAGE_FILE, `${list}.items[${index}]`, 'id', DUPLICATE_ID);
      seen.add(item.id);
      if (item.until !== undefined && item.until !== 'writing-live' && !isRealDay(item.until)) add(PAGE_FILE, itemEntry(list, item.id), 'until', NOT_A_DAY);
    });
  }
  let photoBytes: Uint8Array | undefined;
  if (text.photo) {
    if (!photoFile || !files.includes(photoFile)) add(PAGE_FILE, '', 'photo.file', MISSING_PHOTO);
    else photoBytes = readFileSync(join(root, photoFile));
  }
  if (issues.length > 0) return { text: undefined, issues };

  if (homeSha256(text, photoBytes) !== text.approved.sha256) add(PAGE_FILE, '', '', changedSinceApproval(text.approved.date));
  return issues.length > 0 ? { text: undefined, issues } : { text, issues };
}

/**
 * The home page's text, or undefined when there's no data/home/page.yaml. Throws a
 * DataValidationError naming every problem otherwise, so nothing unapproved reaches a page.
 */
export function loadHomeText(root: string = process.cwd(), schemaRoot: string = root): HomeText | undefined {
  const { text, issues } = readHomeText(root, schemaRoot);
  if (issues.length > 0) throw new DataValidationError(issues);
  return text;
}

/** A list item's entry in a message: `building.<id>`. */
export const itemEntry = (list: ListName, id: string): string => `${list}.${id}`;

/** Splits a JSON path in page.yaml into the message's entry and field. */
function locate(value: unknown, path: (string | number)[]): { entry: string; field: string } {
  const [list, items, index, ...rest] = path;
  if ((list === 'building' || list === 'coming') && items === 'items' && typeof index === 'number') {
    const id = at(at(at(at(value, list), 'items'), index), 'id');
    const named = typeof id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
    return { entry: named ? itemEntry(list, id) : `${list}.items[${index}]`, field: fieldPath(rest) };
  }
  return { entry: '', field: fieldPath(path) };
}

/**
 * The shared schema messages start with the offending value in quotes (no escaping): it's dropped,
 * and a text over its budget gets its length instead (as Writing's schemaMessage does). A missing
 * approval says what to do.
 */
function schemaMessage(value: unknown, problem: SchemaIssue): string {
  if (problem.message === 'is required' && fieldPath(problem.path) === 'approved') return NO_APPROVAL;
  const offending = problem.path.reduce<unknown>((v, k) => at(v, k), value);
  if (offending === null || offending === undefined) return problem.message;
  if (typeof offending === 'object') return stripLeadingQuote(problem.message);
  const shown = typeof offending === 'string' ? `"${offending}" ` : `${String(offending)} `;
  const message = problem.message.startsWith(shown) ? problem.message.slice(shown.length) : stripLeadingQuote(problem.message);
  return typeof offending === 'string' && / characters/.test(message) ? `has ${[...offending].length} characters: ${message}` : message;
}

/** A message starting with a quoted value it shouldn't carry (an object rule's x-error after describe()). */
function stripLeadingQuote(message: string): string {
  return message.startsWith('"') || message.startsWith('{') || message.startsWith('[') ? 'is not the expected shape (see contracts/home-text.md)' : message;
}

function isRealDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function at(value: unknown, key: string | number): unknown {
  return value !== null && typeof value === 'object' ? (value as Record<string | number, unknown>)[key] : undefined;
}

/** One text field of the home page's words, located as a refusal names it. */
export interface HomeTextField {
  entry: string;
  field: string;
  value: string;
}

/**
 * Every field a visitor reads, in file order: the page's title, description and share text, the
 * hero's labels, the doors' words, each list's title and items' text, the photo's alt. Ids, links,
 * `until` and the approval aren't words (the link guard reads links).
 */
export function homeTextFields(text: HomeText): HomeTextField[] {
  const fields: HomeTextField[] = [
    { entry: '', field: 'title', value: text.title },
    { entry: '', field: 'description', value: text.description },
    { entry: '', field: 'share_alt', value: text.share_alt },
    { entry: '', field: 'hero.cv_label', value: text.hero.cv_label },
    { entry: '', field: 'hero.linkedin_label', value: text.hero.linkedin_label },
    { entry: '', field: 'running.heading', value: text.running.heading },
    { entry: '', field: 'running.link_label', value: text.running.link_label },
    { entry: '', field: 'writing.heading', value: text.writing.heading },
    { entry: '', field: 'writing.link_label', value: text.writing.link_label },
  ];
  for (const list of LISTS) {
    fields.push({ entry: '', field: `${list}.title`, value: text[list].title });
    for (const item of text[list].items) fields.push({ entry: itemEntry(list, item.id), field: 'text', value: item.text });
  }
  if (text.photo) fields.push({ entry: '', field: 'photo.alt', value: text.photo.alt });
  return fields;
}
