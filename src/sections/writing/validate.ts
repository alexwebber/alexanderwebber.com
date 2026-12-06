// Validates data/writing/ (specs/005-writing/contracts/gate.md, slice 1): the store's schemas and file
// layout (data/store/files.ts), then the rules across fields: every brief through check-brief.ts (the
// take, sources cited, outside links, quotes, undeclared quoted spans, items, the week), outside links
// and undeclared quotes in section.yaml's and strand.yaml's text, and unique ids in sources.yaml.
//
// scripts/validate-data.ts runs it in the gate, integration.ts in the build's first hook, and
// WritingStore on every load, so no build path, preview or page can render a brief whose take is
// still the agent's (research.md R3). Every issue names the file, the entry and the field and rule;
// none quotes Writing's text (contracts/content-files.md *Messages*). No data/writing/section.yaml
// gives no issues.
import type { DataIssue } from '../../shared/storage/index.ts';
import { briefFile, loadWritingData, SECTION_FILE, SOURCES_FILE, STRAND_FILE, type WritingData } from './data/store/files.ts';
import { checkBrief, shownId, textIssues } from './domain/check-brief.ts';

export interface ValidateOptions {
  /** Accepted for validate-data's common signature; Writing has no "not in the future" rule. */
  today?: string;
  /** Where schemas/ is, when not under `root` (a preview's or a drill's data folder). */
  schemaRoot?: string;
}

export const SOURCE_ID_TWICE = 'is used by another followed source';

export function validateWriting(root: string, options: ValidateOptions = {}): DataIssue[] {
  const { data, issues } = loadWritingData(root, options.schemaRoot ?? root);
  if (data) issues.push(...writingRules(data));
  return issues;
}

/** The rules across fields over loaded data (WritingStore runs them too). */
export function writingRules(data: WritingData): DataIssue[] {
  const issues: DataIssue[] = [];
  const text = (file: string, field: string, value: string) => issues.push(...textIssues(file, '', field, value));

  text(SECTION_FILE, 'title', data.section.title);
  text(SECTION_FILE, 'description', data.section.description);
  text(SECTION_FILE, 'intro', data.section.intro);
  text(STRAND_FILE, 'title', data.strand.title);
  text(STRAND_FILE, 'description', data.strand.description);
  text(STRAND_FILE, 'intro', data.strand.intro);
  text(STRAND_FILE, 'how_made', data.strand.how_made);
  text(STRAND_FILE, 'note', data.strand.note);

  const ids = new Set<string>();
  data.sources.sources.forEach((source, index) => {
    if (ids.has(source.id)) issues.push({ file: SOURCES_FILE, entry: `source ${shownId(source.id, index)}`, field: 'id', message: SOURCE_ID_TWICE, severity: 'error' });
    ids.add(source.id);
  });

  for (const brief of data.briefs) issues.push(...checkBrief(brief, briefFile(brief.id), { allowAgentTake: false }));
  return issues;
}
