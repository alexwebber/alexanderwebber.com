// WritingStore over made-up files (spec 005, T027; research.md R1, R2; contracts/content-files.md):
// no data/writing/ and no section.yaml give no Writing; a full made-up set loads; a missing strand or
// sources file, an unexpected file, a brief whose id isn't its file name and a schema failure are each
// refused naming the file, with no value in the message; the agent's take is refused by the store too.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WritingStore } from '../../src/sections/writing/data/store/index.ts';
import { DataValidationError, formatIssue, type DataIssue } from '../../src/shared/storage/index.ts';
import { tempRepo, REPO_ROOT, type TempRepo } from '../helpers/temp-repo.ts';
import { BRIEF, brief, briefPath, item, SECTION, SOURCES, STRAND, writeWriting, writingFiles, yaml } from '../helpers/writing.ts';

let repo: TempRepo;
beforeEach(() => {
  repo = tempRepo();
});
afterEach(() => repo.cleanup());

const load = () => new WritingStore(repo.root).load();
function refusal(): DataIssue[] {
  try {
    load();
  } catch (error) {
    expect(error).toBeInstanceOf(DataValidationError);
    expect((error as Error).message).toBe((error as DataValidationError).issues.map(formatIssue).join('\n'));
    return (error as DataValidationError).issues;
  }
  throw new Error('the store loaded');
}
const error = (file: string, entry: string, field: string, message: string): DataIssue => ({ file, entry, field, message, severity: 'error' });

describe('WritingStore', () => {
  it('has no Writing without data/writing/', () => {
    expect(load()).toBeUndefined();
  });

  it('has no Writing without section.yaml, whatever else is there', () => {
    const files = writingFiles();
    delete files.section;
    files.extra = { 'data/writing/notes.txt': 'made up' };
    writeWriting(repo.root, files);
    expect(load()).toBeUndefined();
  });

  it('loads a full made-up set, briefs oldest first', () => {
    const files = writingFiles();
    files.briefs.push(brief({ id: '2026-12-04', week: { from: '2026-11-28', to: '2026-12-04' } }));
    writeWriting(repo.root, files);
    const data = load()!;
    expect(data.section.title).toBe('Writing');
    expect(data.strand.title).toBe('Agentic Perspectives');
    expect(data.sources.sources.map((s) => s.id)).toEqual(['example-labs', 'a-writer']);
    expect(data.briefs.map((b) => b.id)).toEqual(['2026-12-04', '2026-12-11']);
    expect(data.briefs[1]!.items.map((i) => i.id)).toEqual(['review-loops', 'evals-in-ci', 'sandboxes']);
  });

  it('loads with no briefs yet', () => {
    const files = writingFiles();
    files.briefs = [];
    writeWriting(repo.root, files);
    expect(load()!.briefs).toEqual([]);
  });

  it('reads another folder, with schemas from the repository (previews and drills)', () => {
    writeWriting(repo.root, writingFiles());
    rmSync(join(repo.root, 'schemas'), { recursive: true, force: true });
    expect(new WritingStore(repo.root, REPO_ROOT).load()!.briefs).toHaveLength(1);
  });

  it('refuses a missing strand.yaml and a missing sources.yaml, naming each', () => {
    const files = writingFiles();
    delete files.strand;
    delete files.sources;
    writeWriting(repo.root, files);
    expect(refusal()).toEqual([
      error(STRAND, '', '', "is missing: Writing needs it beside section.yaml (FR-013: every brief shows the strand's note)"),
      error(SOURCES, '', '', 'is missing: Writing needs it beside section.yaml (the private repository projects it from the allowlist)'),
    ]);
  });

  it('refuses an unexpected file, in briefs/ and beside them', () => {
    const files = writingFiles();
    files.extra = { 'data/writing/agentic-perspectives/briefs/notes.txt': 'made up', 'data/writing/where.yaml': 'made: up\n' };
    writeWriting(repo.root, files);
    expect(refusal()).toEqual([
      error('data/writing/agentic-perspectives/briefs/notes.txt', '', '', 'is not an expected Writing file (contracts/content-files.md lists them)'),
      error('data/writing/where.yaml', '', '', 'is not an expected Writing file (contracts/content-files.md lists them)'),
    ]);
  });

  it("refuses a brief whose id isn't its file name", () => {
    const files = writingFiles();
    files.briefs = [];
    files.extra = { [briefPath('2026-12-18')]: yaml(brief()) };
    writeWriting(repo.root, files);
    expect(refusal()).toEqual([error(briefPath('2026-12-18'), '', 'id', "is not the file's name (a brief's file is named for its id, its date)")]);
  });

  it('refuses a schema failure, naming file, item and field, with no value in the message', () => {
    const files = writingFiles();
    files.briefs[0]!.items[1].headline = `${'Madeupvalue '.repeat(9)}x`;
    delete files.briefs[0]!.items[2].matters;
    files.sources!.sources[0].kind = 'Madeupvalue';
    writeWriting(repo.root, files);
    const issues = refusal();
    expect(issues).toEqual([
      error(BRIEF, 'item evals-in-ci', 'headline', 'has 109 characters: must be one line of 1 to 100 characters, not starting or ending with spaces'),
      error(BRIEF, 'item sandboxes', 'matters', 'is required'),
      error(SOURCES, 'source example-labs', 'kind', 'must be lab-or-tool, writer or other'),
    ]);
    expect(issues.map(formatIssue).join('\n')).not.toContain('Madeupvalue');
  });

  it('refuses an unreadable file by its line, without quoting it', () => {
    const files = writingFiles();
    files.extra = { [SECTION]: 'title: Writing\ntitle: Madeupvalue\n' };
    delete files.section;
    writeWriting(repo.root, files);
    const issues = refusal();
    expect(issues).toHaveLength(1);
    expect(issues[0]!.file).toBe(SECTION);
    expect(issues[0]!.message).toMatch(/^is not valid YAML/);
    expect(issues[0]!.message).not.toContain('Madeupvalue');
  });

  it("refuses a take that is still the agent's, as the gate does (research.md R3)", () => {
    const files = writingFiles();
    files.briefs[0]!.take.by = 'agent';
    writeWriting(repo.root, files);
    expect(refusal()).toEqual([error(BRIEF, '', 'take.by', "is the agent's (FR-012): rewrite or confirm it and set by: owner")]);
  });

  it('loads a brief of two items, whose warning stops nothing', () => {
    const files = writingFiles();
    files.briefs[0]!.items = [item('one', { cites: ['s1'] }), item('two', { cites: ['s2', 's3'] })];
    writeWriting(repo.root, files);
    expect(load()!.briefs[0]!.items).toHaveLength(2);
  });
});

