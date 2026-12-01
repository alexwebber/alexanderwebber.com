// The CV launch drill (spec 004 T065; FR-021, FR-022, SC-004, SC-005; quickstart.md §2 and §8): the
// CV as the content PR will bring it in, on a scratch copy of the real site, with data/cv/ replaced by
// importCv of the made-up typical export, so the drill holds once the real CV is in. The gate's steps
// run on it (runGate), then:
// - the gate passes (check-links included) and /cv/ is built, with noindex while unlisted;
// - compareCv against the export prints no differences (SC-005, for real on the built page, the
//   downloads' titles included);
// - each PDF is built at /cv/<file> from data/cv/downloads/ and linked from the page (FR-018);
// - a card edited by hand after approval stops validate-data and the build, naming the item, never
//   the text, and leaves dist/ as it was (SC-004);
// - a phone number planted in a card and re-hashed in the copy is stopped by validate-data, and placed
//   straight into the built page it is stopped by scan-privacy, its excerpt redacted (FR-019, FR-003);
// - a phone number in a re-approved PDF's metadata stops validate-data and the build (FR-019);
// - a listed PDF missing from the copy warns, hides its download, and check-links still passes;
// - a newer approved PDF imported over the old one keeps its link and shows the new date (FR-020).
// The last three rebuild the copy (about 30 s each). It prints what it measured, for the PR.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import { parse, stringify } from 'yaml';
import { checkLinks } from '../../scripts/check-links.ts';
import { compareCv, differenceLine } from '../../scripts/compare-cv.ts';
import { importCv } from '../../scripts/import-cv.ts';
import { scanPrivacy } from '../../scripts/scan-privacy.ts';
import { validateData, validatePdfs } from '../../scripts/validate-data.ts';
import type { CvExport } from '../../src/sections/cv/data/store/index.ts';
import { itemSha256 } from '../../src/sections/cv/domain/hashes.ts';
import { formatDate } from '../../src/shared/format/dates.ts';
import { formatIssue } from '../../src/shared/storage/errors.ts';
import { minimalPdf, RULES_CONFIRMED } from '../helpers/cv.ts';
import { buildFailure, buildSite, copySite, GATE_STEPS, REPO, runGate, snapshotDist, type GateRun } from '../helpers/scratch-site.ts';

const EXPORT = join(REPO, 'tests/fixtures/cv-export/typical/export.json');
const TIMELINE = 'data/cv/timeline.yaml';
const DOWNLOADS = 'data/cv/downloads.yaml';
const PDFS = ['alexander-webber-cv.pdf', 'alexander-webber-cv-visual.pdf'] as const;
const NEWER_ON = '2026-12-15';
const PHONE = '07700 900123';
const EDIT = 'Quietly reworded after approval';

let root: string;
let gate: GateRun;
const measured: string[] = [];

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'builds once, not per device');
  testInfo.setTimeout(240_000);
  root = testInfo.outputPath('cv-launch-site');
  copySite(root);
  rmSync(join(root, 'data/cv'), { recursive: true, force: true });
  const imported = await importCv({ from: EXPORT, rulesChecked: RULES_CONFIRMED, root });
  if (!imported.ok) throw new Error(`the import refused the made-up export:\n${imported.lines.join('\n')}`);
  gate = await runGate(root);
  if (gate.failed) throw new Error(`the gate stopped at ${gate.failed}:\n${gate.messages.join('\n')}`);
});

test.afterAll(({}, testInfo) => {
  if (measured.length > 0) {
    console.log(`cv-launch:\n  ${measured.join('\n  ')}`);
    testInfo.annotations.push({ type: 'measured', description: measured.join('; ') });
  }
  if (root) rmSync(root, { recursive: true, force: true });
});

test('the gate passes with the CV, and /cv/ is built with noindex', () => {
  expect(gate.ran).toEqual([...GATE_STEPS]);
  expect(validateData(root).filter((i) => i.severity === 'error').map(formatIssue)).toEqual([]);
  const html = readFileSync(join(root, 'dist/cv/index.html'), 'utf8');
  expect(html).toMatch(/<meta name="robots" content="noindex">/);
  measured.push(`gate: ${gate.ran.join(', ')} passed; /cv/ built (${Math.round(html.length / 1024)} KB of HTML), noindex`);
});

test('SC-005: compare-cv finds the built page word for word the export', () => {
  const exp = JSON.parse(readFileSync(EXPORT, 'utf8')) as CvExport;
  const html = readFileSync(join(root, 'dist/cv/index.html'), 'utf8');
  const differences = compareCv(html, exp).map(differenceLine);
  expect(differences).toEqual([]);
  const items = 1 + exp.blocks.length + exp.blocks.flatMap((b) => b.stories ?? []).length + Object.values(exp.timeline).reduce((n, list) => n + list.length, 0) + exp.downloads.length;
  measured.push(`compare-cv: no differences over ${items} items, downloads included`);
});

test('FR-018: each approved PDF is built at /cv/<file>, byte for byte, and the page links to it', () => {
  const html = readFileSync(join(root, 'dist/cv/index.html'), 'utf8');
  for (const file of PDFS) {
    expect(readFileSync(join(root, 'dist/cv', file)).equals(readFileSync(join(root, 'data/cv/downloads', file))), file).toBe(true);
    expect(html).toContain(`href="/cv/${file}"`);
  }
  measured.push(`downloads: ${PDFS.map((f) => `/cv/${f}`).join(' and ')} built from data/cv/downloads/, linked from /cv/`);
});

test('SC-004: a card edited after approval stops validate-data and the build, naming the item, and dist/ stays', async () => {
  const file = join(root, TIMELINE);
  const original = readFileSync(file, 'utf8');
  const timeline = parse(original) as { changes: { id: string; card: string }[] };
  const change = timeline.changes[3]!;
  writeFileSync(file, original.replace(change.card, `${EDIT}. ${change.card}`));
  try {
    const errors = validateData(root).filter((i) => i.severity === 'error').map(formatIssue);
    expect(errors).toEqual([`${TIMELINE}  change ${change.id}: approval doesn't match`]);
    const before = snapshotDist(join(root, 'dist'));
    const output = await buildFailure(root);
    expect(output).toContain(`change ${change.id}`);
    expect(output).toContain("approval doesn't match");
    expect(output).not.toContain(EDIT);
    expect(snapshotDist(join(root, 'dist'))).toEqual(before);
    measured.push(`hand-edited card: validate-data and the build stopped it ("change ${change.id}: approval doesn't match"), dist/ unchanged (${Object.keys(before).length} files)`);
  } finally {
    writeFileSync(file, original);
  }
});

test('a phone number in a re-hashed card stops validate-data; in the built page, scan-privacy, redacted', async () => {
  const file = join(root, TIMELINE);
  const original = readFileSync(file, 'utf8');
  const header = original.slice(0, original.indexOf('\nthemes:') + 1);
  const timeline = parse(original) as { changes: (Record<string, unknown> & { id: string; card: string; approved: { sha256: string } })[] };
  const change = timeline.changes[0]!;
  change.card = `Call ${PHONE} for more.`;
  change.approved.sha256 = itemSha256('change', change);
  writeFileSync(file, header + stringify(timeline, { lineWidth: 0 }));
  try {
    const errors = validateData(root).filter((i) => i.severity === 'error').map(formatIssue);
    expect(errors.length).toBe(1);
    expect(errors[0]).toMatch(new RegExp(`^${TIMELINE}  change ${change.id}`));
    expect(errors[0]).toMatch(/phone number/);
    expect(errors.join('\n')).not.toContain(PHONE);
    measured.push(`phone number in a re-hashed card: validate-data stopped it ("${errors[0]}")`);
  } finally {
    writeFileSync(file, original);
  }
  expect(validateData(root).filter((i) => i.severity === 'error')).toEqual([]);

  const page = join(root, 'dist/cv/index.html');
  const built = readFileSync(page, 'utf8');
  writeFileSync(page, built.replace('</main>', `<p>Call ${PHONE}.</p></main>`));
  try {
    const findings = (await scanPrivacy(root)).filter((f) => f.file === 'dist/cv/index.html');
    expect(findings.length).toBe(1);
    expect(findings[0]!.rule).toMatch(/phone/i);
    expect(JSON.stringify(findings)).not.toContain(PHONE);
    expect(JSON.stringify(findings)).not.toContain('900123');
    measured.push(`phone number in the built page: scan-privacy stopped it at ${findings[0]!.file}:${findings[0]!.line}:${findings[0]!.column} (${findings[0]!.rule}), excerpt redacted`);
  } finally {
    writeFileSync(page, built);
  }
  expect((await scanPrivacy(root)).filter((f) => f.file === 'dist/cv/index.html')).toEqual([]);
});

/** Replaces a PDF in the copy's data/cv/downloads/ and re-approves its bytes, so only the rule under test can trip. Returns a restore. */
function plantPdf(file: string, bytes: Uint8Array): () => void {
  const pdf = join(root, 'data/cv/downloads', file);
  const list = join(root, DOWNLOADS);
  const [originalPdf, originalList] = [readFileSync(pdf), readFileSync(list, 'utf8')];
  const header = originalList.slice(0, originalList.indexOf('\ndownloads:') + 1);
  const downloads = parse(originalList) as { downloads: (Record<string, unknown> & { file: string; approved: { sha256: string } })[] };
  const entry = downloads.downloads.find((d) => d.file === file)!;
  entry.approved.sha256 = itemSha256('download', entry, bytes);
  writeFileSync(pdf, bytes);
  writeFileSync(list, header + stringify(downloads, { lineWidth: 0 }));
  return () => {
    writeFileSync(pdf, originalPdf);
    writeFileSync(list, originalList);
  };
}

test('FR-019: a phone number in a re-approved PDF stops validate-data and the build, naming the file, and dist/ stays', async () => {
  test.setTimeout(240_000);
  const restore = plantPdf(PDFS[0], minimalPdf({ text: 'A made-up plain CV', author: `A made-up author, ${PHONE}` }));
  try {
    const errors = [...validateData(root), ...(await validatePdfs(root))].filter((i) => i.severity === 'error').map(formatIssue);
    expect(errors).toEqual([`data/cv/downloads/${PDFS[0]}  download plain  field metadata Author: has a phone number`]);
    const before = snapshotDist(join(root, 'dist'));
    const output = await buildFailure(root);
    expect(output).toContain(`data/cv/downloads/${PDFS[0]}`);
    expect(output).toContain('has a phone number');
    expect(output).not.toContain(PHONE);
    expect(snapshotDist(join(root, 'dist'))).toEqual(before);
    measured.push(`phone number in a PDF's metadata: validate-data and the build stopped it ("${errors[0]}"), dist/ unchanged`);
  } finally {
    restore();
  }
});

test('a listed PDF missing from data/cv/downloads/ warns, hides its download, and check-links still passes', async () => {
  test.setTimeout(240_000);
  const missing = join(root, 'data/cv/downloads', PDFS[1]);
  const bytes = readFileSync(missing);
  rmSync(missing);
  try {
    const issues = [...validateData(root), ...(await validatePdfs(root))];
    expect(issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(issues.filter((i) => i.severity === 'warning').map(formatIssue)).toEqual([`${DOWNLOADS}  download visual  field file: is listed but isn't in data/cv/downloads/: its download is hidden`]);
    await buildSite(root);
    const html = readFileSync(join(root, 'dist/cv/index.html'), 'utf8');
    expect(html).toContain(`href="/cv/${PDFS[0]}"`);
    expect(html).not.toContain(PDFS[1]);
    expect(existsSync(join(root, 'dist/cv', PDFS[1]))).toBe(false);
    expect(checkLinks(join(root, 'dist'))).toEqual([]);
    measured.push('missing visual PDF: validate-data warned, its download hidden, no route built, check-links passed');
  } finally {
    writeFileSync(missing, bytes);
  }
});

test('FR-020: a newer approved PDF imported over the old one keeps /cv/<file> and shows the new date', async () => {
  test.setTimeout(240_000);
  const exp = JSON.parse(readFileSync(EXPORT, 'utf8')) as CvExport;
  const newer = minimalPdf({ text: [{ text: 'A newer made-up plain CV', size: 20 }, { text: 'Lorem ipsum dolor sit amet.' }], title: 'A newer made-up CV' });
  const dir = join(root, 'newer-export');
  cpSync(dirname(EXPORT), dir, { recursive: true });
  writeFileSync(join(dir, 'pdfs', PDFS[0]), newer);
  exp.downloads.find((d) => d.file === PDFS[0])!.approved_on = NEWER_ON;
  writeFileSync(join(dir, 'export.json'), `${JSON.stringify(exp, null, 2)}\n`);
  const imported = await importCv({ from: join(dir, 'export.json'), rulesChecked: RULES_CONFIRMED, root });
  expect(imported.ok, imported.lines.join('\n')).toBe(true);
  try {
    await buildSite(root);
    expect(new Uint8Array(readFileSync(join(root, 'dist/cv', PDFS[0])))).toEqual(newer);
    const html = readFileSync(join(root, 'dist/cv/index.html'), 'utf8');
    const plain = /<li data-cv-item="download:plain">([\s\S]*?)<\/li>/.exec(html)![1]!;
    expect(plain).toContain(`href="/cv/${PDFS[0]}"`);
    expect(plain).toContain(`<time datetime="${NEWER_ON}">${formatDate(NEWER_ON)}</time>`);
    measured.push(`newer plain PDF imported: same link /cv/${PDFS[0]}, new bytes served, "Last updated ${formatDate(NEWER_ON)}"`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
