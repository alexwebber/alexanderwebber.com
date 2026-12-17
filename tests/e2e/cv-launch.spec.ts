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
// - a newer approved PDF imported over the old one keeps its link and shows the new date (FR-020);
// - the share image /og/cv.png is built and named by the page (FR-005);
// - the unlisted switch, both ways (FR-004, T099): last, since it replaces the CV with unlisted-off's.
// Four of the later tests build the copy again (about 30 s each). It prints what it measured, for the PR.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';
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
import { madeUpHomeText, writeHome } from '../helpers/home.ts';
import { homeCard } from '../../src/home/card.ts';
import { homeHero } from '../../src/sections/cv/home/hero.ts';
import { CvStore } from '../../src/sections/cv/data/store/index.ts';
import { renderOgPng } from '../../src/shared/og/render.ts';
import { buildFailure, buildSite, builtHtmlFiles, copySite, GATE_STEPS, REPO, runGate, snapshotDist, type GateRun } from '../helpers/scratch-site.ts';
import { pinDrillTerms } from '../helpers/drill-terms.ts';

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

// A made-up private-terms list, never the laptop's (tests/helpers/drill-terms.ts).
pinDrillTerms(test);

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

/** What the switch decides in a built copy (contracts/routes.md *Unlisted*): the page's noindex, the PDFs' header, the sitemap, links from other pages. */
function unlistedState(dist: string) {
  const page = readFileSync(join(dist, 'cv/index.html'), 'utf8');
  const headers = existsSync(join(dist, '_headers')) ? readFileSync(join(dist, '_headers'), 'utf8') : '';
  const sitemap = builtFiles(dist).filter((f) => /^sitemap.*\.xml$/.test(f)).map((f) => readFileSync(join(dist, f), 'utf8')).join('\n');
  const linking = builtHtmlFiles(dist).filter((f) => !f.startsWith('cv/') && /href="(https:\/\/alexanderwebber\.com)?\/cv\//.test(readFileSync(join(dist, f), 'utf8')));
  return {
    noindex: /<meta name="robots" content="noindex">/.test(page),
    pdfHeader: /^\/cv\/\*\.pdf\n {2}X-Robots-Tag: noindex$/m.test(headers),
    imageHeader: /^\/og\/cv\.png\n {2}X-Robots-Tag: noindex$/m.test(headers),
    inSitemap: new Set([...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])).has('https://alexanderwebber.com/cv/'),
    linking,
  };
}

const builtFiles = (dist: string) => readdirSync(dist);

test('the share image: /og/cv.png is built at 1200 x 630 and the page names it', async () => {
  const png = join(root, 'dist/og/cv.png');
  const meta = await sharp(readFileSync(png)).metadata();
  expect([meta.width, meta.height]).toEqual([1200, 630]);
  const html = readFileSync(join(root, 'dist/cv/index.html'), 'utf8');
  expect(html).toContain('content="https://alexanderwebber.com/og/cv.png"');
  measured.push(`share image: /og/cv.png built (${Math.round(statSync(png).size / 1024)} KB, 1200 x 630), named by the page`);
});

// T099 (FR-004): with listed: false (the typical export) the page has noindex, dist/_headers tells
// search engines not to index the PDFs, the sitemap leaves /cv/ out and no other page links to it; a
// rebuild with listed: true (unlisted-off's export) reverses the first three.
// Spec 006 T030 (SC-006; FR-024): the same setting switches `/` and /og/site.png. Unlisted, `/` is
// today's stub (its heading and line, no professional theme; since spec 007 the site menu, Running alone)
// and its card, and no page links /cv/ (the byte-for-byte comparison with main is the PR routine's dist/
// check); listed, with made-up approved home text, `/` is the new home page, every page's site menu links
// /cv/ (spec 007), and so does the home page's Read my CV, and /og/site.png is the new card. Last: it
// replaces the CV.
test('FR-004: unlisted, then listed, by the one setting', async () => {
  test.setTimeout(240_000);
  const dist = join(root, 'dist');
  const unlisted = unlistedState(dist);
  expect(unlisted).toEqual({ noindex: true, pdfHeader: true, imageHeader: true, inSitemap: false, linking: [] });
  expect(readFileSync(join(root, 'data/cv/page.yaml'), 'utf8')).toMatch(/^listed: false$/m);
  const stub = readFileSync(join(dist, 'index.html'), 'utf8');
  expect(stub).toContain('<h1>Alexander Webber</h1>');
  expect(stub).toMatch(/<a href="\/running\/">Running<\/a>: training, races and the road to Brighton Marathon 2027\./);
  expect(stub).not.toContain('theme-professional');
  // Spec 007 (edge cases *The CV unlisted*, *The stub home page*): the stub gains the site header, whose
  // menu holds Running alone, nothing marked; still no link to /cv/ (`linking` above).
  expect(stub.match(/<nav\b/g)).toHaveLength(1);
  const stubMenu = /<nav aria-label="Site"[^>]*>([\s\S]*?)<\/nav>/.exec(stub)?.[1] ?? '';
  expect([...stubMenu.matchAll(/<a href="([^"]+)"[^>]*>\s*([^<]*?)\s*<\/a>/g)].map((m) => [m[1], m[2]])).toEqual([['/running/', 'Running']]);
  expect(stubMenu).not.toContain('aria-current');
  const stubCard = readFileSync(join(dist, 'og/site.png'));
  expect(stubCard.equals(await renderOgPng({ title: 'Alexander Webber', subtitle: 'Running, training and the road to Brighton Marathon 2027.' }))).toBe(true);

  rmSync(join(root, 'data/cv'), { recursive: true, force: true });
  const imported = await importCv({ from: join(REPO, 'tests/fixtures/cv-export/unlisted-off/export.json'), rulesChecked: RULES_CONFIRMED, root });
  expect(imported.ok, imported.lines.join('\n')).toBe(true);
  expect(readFileSync(join(root, 'data/cv/page.yaml'), 'utf8')).toMatch(/^listed: true$/m);
  // A listed build needs the home page's approved words (spec 006 contracts/guards.md), as go-live day
  // will have them: made-up ones here.
  writeHome(root, madeUpHomeText());
  await buildSite(root);
  const listed = unlistedState(dist);
  // Listed, every page links /cv/: the site menu's "CV" is on every page (spec 007 FR-002).
  const pages = builtHtmlFiles(dist).filter((f) => !f.startsWith('cv/'));
  expect(pages).toContain('index.html');
  expect(listed).toEqual({ noindex: false, pdfHeader: false, imageHeader: false, inSitemap: true, linking: pages });
  expect(existsSync(join(dist, '_headers'))).toBe(false);
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  const text = madeUpHomeText();
  expect(home).toContain('class="theme-professional"');
  expect(home).toMatch(/<nav aria-label="Site"[^>]*>[\s\S]*?<a href="\/cv\/"[^>]*>\s*CV\s*<\/a>/);
  expect(home).toMatch(new RegExp(`<a class="home-button home-button-primary" href="/cv/"[^>]*>${text.hero.cv_label}</a>`));
  const hero = homeHero(new CvStore(root))!;
  expect(home).toContain(`<h1 id="home-name"`);
  expect(home).toContain(hero.headline);
  const card = readFileSync(join(dist, 'og/site.png'));
  expect(card.equals(await renderOgPng(homeCard(hero)))).toBe(true);
  expect(card.equals(stubCard)).toBe(false);
  measured.push(
    "unlisted switch: listed false: noindex, the PDFs' and share image's X-Robots-Tag in dist/_headers, out of the sitemap, no page links to /cv/, / and /og/site.png the stub's; listed true: none of those (no _headers written), in the sitemap, every page's site menu links /cv/, / the new home page (its Read my CV links /cv/ too), /og/site.png the new card",
  );
});
