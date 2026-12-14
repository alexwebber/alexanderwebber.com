// validate-data's check of the home page's text (spec 006 T017): data/home/page.yaml when present,
// through loadHomeText's rules, then the job-seeking phrases and the private terms. It runs on every PR
// while the stub is served, so text waiting for go-live is already proven. A missing private-terms list
// is a warning here (CI's validate-data step doesn't get the secret; the build and scan-privacy do).
// Links are checked by the build hook only: which pages a build publishes is the build's to say.
import type { DataIssue } from '../shared/storage/index.ts';
import { NO_LIST_WARNING, readPrivateTerms } from '../shared/privacy/private-terms.ts';
import { checkHomeText } from './guards/job-seeking.ts';
import { PAGE_FILE, readHomeText } from './text.ts';

export function validateHome(root: string, env: Readonly<Record<string, string | undefined>> = process.env): DataIssue[] {
  const { text, issues } = readHomeText(root);
  if (!text) return issues;
  const list = readPrivateTerms(env);
  const warnings: DataIssue[] = list ? [] : [{ file: PAGE_FILE, entry: '', field: '', message: NO_LIST_WARNING, severity: 'warning' }];
  return [...issues, ...checkHomeText(text, list?.terms), ...warnings];
}
