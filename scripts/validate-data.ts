// Validates every section's data files (T038, FR-070): each section checks its own schemas and
// references: Running's data/running/, then the CV's data/cv/ (spec 004: schemas, approvals and the
// rules across items, then its PDFs' text and metadata; nothing while data/cv/page.yaml doesn't
// exist), then Writing's data/writing/ (spec 005: schemas, layout and every rule of its gate contract,
// a take still by: agent among them, and fewer than three items as a warning; nothing while
// data/writing/section.yaml doesn't exist), then the home page's data/home/ (spec 006: the text's
// schema, approval and files, job-seeking phrases and private terms; nothing while data/home/ is empty). Prints file/entry/field messages and exits non-zero on any error, so the gate stops before
// anything deploys.
//
// validateData is the synchronous rules, which most tests call; validatePdfs is the CV's PDF reads
// (unpdf is async). The command runs both.
//
//   node scripts/validate-data.ts [--today=YYYY-MM-DD]
import { resolve } from 'node:path';
import { formatIssue, type DataIssue } from '../src/shared/storage/index.ts';
import { DATA_DIR as RUNNING_DATA_DIR } from '../src/sections/running/data/store/files.ts';
import { validateRunning, type ValidateOptions } from '../src/sections/running/validate.ts';
import { DATA_DIR as CV_DATA_DIR } from '../src/sections/cv/data/store/files.ts';
import { validateCv, validateCvPdfs } from '../src/sections/cv/validate.ts';
import { DATA_DIR as WRITING_DATA_DIR } from '../src/sections/writing/data/store/files.ts';
import { validateWriting } from '../src/sections/writing/validate.ts';
import { DATA_DIR as HOME_DATA_DIR } from '../src/home/text.ts';
import { validateHome } from '../src/home/validate.ts';
import { isMain } from './lib/walk.ts';

/** Each section's data folder and validator, and its async file reads if it has any. */
const SECTIONS: { dataDir: string; validate: (root: string, options: ValidateOptions) => DataIssue[]; read?: (root: string, options: ValidateOptions) => Promise<DataIssue[]> }[] = [
  { dataDir: RUNNING_DATA_DIR, validate: validateRunning },
  { dataDir: CV_DATA_DIR, validate: validateCv, read: validateCvPdfs },
  { dataDir: WRITING_DATA_DIR, validate: validateWriting },
  { dataDir: HOME_DATA_DIR, validate: (root) => validateHome(root) },
];

/** Every section's synchronous issues, errors and warnings, in section order (not the CV's PDFs: validatePdfs). */
export function validateData(root: string, options: ValidateOptions = {}): DataIssue[] {
  return SECTIONS.flatMap((section) => section.validate(root, options));
}

/** The CV's PDFs, read with unpdf: a phone number in a PDF's text or metadata, or an unreadable PDF. */
export async function validatePdfs(root: string, options: ValidateOptions = {}): Promise<DataIssue[]> {
  const issues: DataIssue[] = [];
  for (const section of SECTIONS) if (section.read) issues.push(...(await section.read(root, options)));
  return issues;
}

async function main(): Promise<void> {
  const todayArg = process.argv.find((a) => a.startsWith('--today='))?.slice('--today='.length);
  const root = resolve(import.meta.dirname, '..');
  let failed = false;
  for (const section of SECTIONS) {
    const issues = [...section.validate(root, { today: todayArg }), ...((await section.read?.(root, { today: todayArg })) ?? [])];
    const errors = issues.filter((i) => i.severity === 'error');
    const warnings = issues.filter((i) => i.severity === 'warning');
    for (const issue of warnings) console.warn(`warning: ${formatIssue(issue)}`);
    for (const issue of errors) console.error(`error: ${formatIssue(issue)}`);
    console.log(`validate-data: ${section.dataDir}: ${errors.length} error(s), ${warnings.length} warning(s)`);
    failed ||= errors.length > 0;
  }
  if (failed) process.exit(1);
}

if (isMain(import.meta.url)) await main();
