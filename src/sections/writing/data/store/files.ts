// Writing's file map (specs/005-writing/contracts/content-files.md): reads and schema-validates
// data/writing/section.yaml, agentic-perspectives/strand.yaml, agentic-perspectives/sources.yaml and
// agentic-perspectives/briefs/<YYYY-MM-DD>.yaml. Shared by WritingStore, which refuses to return
// anything while any error stands, and ../../validate.ts, which adds the rules across fields and
// reports everything at once.
//
// - No section.yaml means no Writing, whatever else is there (research.md R1).
// - With it, strand.yaml and sources.yaml are required too; each missing one is an error naming it.
// - Any other file under data/writing/ is an error (slices 3 and 4 add the living page and posts).
// - A brief's id must equal its file's name.
//
// Messages name the file, the entry (`item <id>`, `source <id>`) and the field and rule; they never
// quote a value from the files (contracts/content-files.md *Messages*): the shared schema messages'
// leading value is dropped (schemaMessage).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fieldPath, listDataFiles, parseDataFile, SchemaSet, type DataIssue, type SchemaIssue } from '../../../../shared/storage/index.ts';
import { shownId } from '../../domain/check-brief.ts';
import type { WritingBrief, WritingCitedSource, WritingItem, WritingSection, WritingSources, WritingStrand } from './generated/index.ts';
import { WRITING_SCHEMAS, type WritingSchema } from './schemas.ts';

export const DATA_DIR = 'data/writing';
export const SECTION_FILE = `${DATA_DIR}/section.yaml`;
export const STRAND_DIR = `${DATA_DIR}/agentic-perspectives`;
export const STRAND_FILE = `${STRAND_DIR}/strand.yaml`;
export const SOURCES_FILE = `${STRAND_DIR}/sources.yaml`;
export const BRIEFS_DIR = `${STRAND_DIR}/briefs`;

/** A brief's file, from its id (its date). */
export const briefFile = (id: string): string => `${BRIEFS_DIR}/${id}.yaml`;

const BRIEF_FILE = /^data\/writing\/agentic-perspectives\/briefs\/([^/]+)\.yaml$/;

export type WritingFollowedSource = WritingSources['sources'][number];
export type { WritingBrief, WritingCitedSource, WritingItem, WritingSection, WritingSources, WritingStrand };

export interface WritingData {
  section: WritingSection;
  strand: WritingStrand;
  sources: WritingSources;
  /** Every schema-valid brief, oldest first (ids sort as dates). */
  briefs: WritingBrief[];
}

export interface WritingLoadResult {
  /** Undefined when there is no data/writing/section.yaml (no Writing), or a required file doesn't load. */
  data: WritingData | undefined;
  issues: DataIssue[];
}

export const MISSING_STRAND = "is missing: Writing needs it beside section.yaml (FR-013: every brief shows the strand's note)";
export const MISSING_SOURCES = 'is missing: Writing needs it beside section.yaml (the private repository projects it from the allowlist)';
export const UNEXPECTED_FILE = 'is not an expected Writing file (contracts/content-files.md lists them)';
export const ID_NOT_FILE = "is not the file's name (a brief's file is named for its id, its date)";

/** True when Writing exists: data/writing/section.yaml is there. Checked from files without loading them (research.md R1). */
export function writingExists(root: string = process.cwd()): boolean {
  return existsSync(join(root, SECTION_FILE));
}

/** The schema a file under data/writing/ is validated against, or undefined if it isn't an expected file. */
export function schemaForFile(file: string): WritingSchema | undefined {
  if (file === SECTION_FILE) return 'writing/section';
  if (file === STRAND_FILE) return 'writing/strand';
  if (file === SOURCES_FILE) return 'writing/sources';
  if (BRIEF_FILE.test(file)) return 'writing/brief';
  return undefined;
}

/** Splits a JSON path in one of Writing's files into the message's entry and field. */
export function locate(file: string, value: unknown, path: (string | number)[]): { entry: string; field: string } {
  const [list, index, ...rest] = path;
  if (typeof index === 'number' && typeof list === 'string') {
    const element = at(at(value, list), index);
    if (BRIEF_FILE.test(file) && list === 'items') return { entry: `item ${shownId(at(element, 'id'), index)}`, field: fieldPath(rest) };
    if (BRIEF_FILE.test(file) && list === 'sources') return { entry: `source ${shownId(at(element, 'id'), index)}`, field: fieldPath(rest) };
    if (file === SOURCES_FILE && list === 'sources') return { entry: `source ${shownId(at(element, 'id'), index)}`, field: fieldPath(rest) };
  }
  return { entry: '', field: fieldPath(path) };
}

/**
 * The shared schema messages can start with the offending value, in quotes as they write it (no
 * escaping, so a value with a line break or a quote in it is found too): it's dropped. A text over its
 * budget gets its length instead, and a missing note says which requirement wants it.
 */
export function schemaMessage(value: unknown, problem: SchemaIssue): string {
  const last = problem.path.at(-1);
  if (problem.message === 'is required' && last === 'note') return 'is required (FR-013)';
  if (problem.message === 'is required' && last === 'cites') return 'is required: an item cites at least one source (FR-009)';
  const offending = problem.path.reduce<unknown>((v, k) => at(v, k), value);
  if (offending === null || offending === undefined || typeof offending === 'object') return problem.message;
  const shown = typeof offending === 'string' ? `"${offending}" ` : `${String(offending)} `;
  const message = problem.message.startsWith(shown) ? problem.message.slice(shown.length) : problem.message;
  return typeof offending === 'string' && / characters/.test(message) ? `has ${[...offending].length} characters: ${message}` : message;
}

const schemaSets = new Map<string, SchemaSet<WritingSchema>>();
export function writingSchemas(schemaRoot: string): SchemaSet<WritingSchema> {
  let set = schemaSets.get(schemaRoot);
  if (!set) {
    set = new SchemaSet(join(schemaRoot, 'schemas'), WRITING_SCHEMAS);
    schemaSets.set(schemaRoot, set);
  }
  return set;
}

/**
 * Loads data/writing/ under `root`, against the schemas under `schemaRoot` (a preview's or a drill's
 * folder holds only data/). Schema-invalid briefs are reported and left out of `data`; `data` is
 * undefined while section.yaml, strand.yaml or sources.yaml doesn't load.
 */
export function loadWritingData(root: string, schemaRoot: string = root): WritingLoadResult {
  if (!writingExists(root)) return { data: undefined, issues: [] };
  const schemas = writingSchemas(schemaRoot);
  const issues: DataIssue[] = [];
  const add = (file: string, entry: string, field: string, message: string) => issues.push({ file, entry, field, message, severity: 'error' });

  const files = listDataFiles(root, DATA_DIR);
  if (!files.includes(STRAND_FILE)) add(STRAND_FILE, '', '', MISSING_STRAND);
  if (!files.includes(SOURCES_FILE)) add(SOURCES_FILE, '', '', MISSING_SOURCES);

  const values = new Map<string, unknown>();
  const briefs: WritingBrief[] = [];
  for (const file of files) {
    const schema = schemaForFile(file);
    if (!schema) {
      add(file, '', '', UNEXPECTED_FILE);
      continue;
    }
    const parsed = parseDataFile(file, readFileSync(join(root, file), 'utf8'));
    if ('error' in parsed) {
      add(file, '', '', parsed.error);
      continue;
    }
    const problems = schemas.validate(schema, parsed.value);
    for (const problem of problems) {
      const { entry, field } = locate(file, parsed.value, problem.path);
      add(file, entry, field, schemaMessage(parsed.value, problem));
    }
    if (problems.length > 0) continue;
    if (schema === 'writing/brief') {
      const brief = parsed.value as WritingBrief;
      if (briefFile(brief.id) !== file) add(file, '', 'id', ID_NOT_FILE);
      else briefs.push(brief);
    } else {
      values.set(file, parsed.value);
    }
  }

  const section = values.get(SECTION_FILE) as WritingSection | undefined;
  const strand = values.get(STRAND_FILE) as WritingStrand | undefined;
  const sources = values.get(SOURCES_FILE) as WritingSources | undefined;
  briefs.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const data = section && strand && sources ? { section, strand, sources, briefs } : undefined;
  return { data, issues };
}

function at(value: unknown, key: string | number): unknown {
  return value !== null && typeof value === 'object' ? (value as Record<string | number, unknown>)[key] : undefined;
}
