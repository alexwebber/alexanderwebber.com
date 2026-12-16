// Writing's launch drill (spec 005 T048; FR-004, FR-005, FR-010, FR-012, SC-004, SC-005; contracts/gate.md;
// quickstart.md §2 and §3): Writing as the content PR will bring it in, on a scratch copy of the real site
// with data/writing/ replaced by the typical preview's made-up files, so the drill holds after slice 1b.
// The gate's steps run on it (runGate), then:
// - the gate passes, check-links' outbound rule included, and the pages, the feed and the share images
//   are built;
// - one at a time: a take set back to `by: agent` stops validate-data and the build, leaving dist/ as it
//   was; an outside link in an item's `matters` stops both too; an outside link placed straight into the
//   built page stops check-links, naming the item, not the link's text; and a phone number in a brief is
//   reported by scan-privacy, redacted.
// No message may quote the planted words. It prints what it measured, for the PR.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { checkLinks } from '../../scripts/check-links.ts';
import { scanPrivacy } from '../../scripts/scan-privacy.ts';
import { validateData } from '../../scripts/validate-data.ts';
import { formatIssue } from '../../src/shared/storage/errors.ts';
import { buildFailure, builtHtmlFiles, copySite, GATE_STEPS, REPO, runGate, snapshotDist, type GateRun } from '../helpers/scratch-site.ts';
import { pinDrillTerms } from '../helpers/drill-terms.ts';

const PREVIEW = join(REPO, 'tests/fixtures/writing-preview/typical/data/writing');
const NEWEST = '2026-12-11';
const BRIEF = `data/writing/agentic-perspectives/briefs/${NEWEST}.yaml`;
const PAGE = `dist/writing/agentic-perspectives/${NEWEST}/index.html`;
const PLANTED = 'Quokkaplanted';
const PHONE = '07700 900123';

let root: string;
let gate: GateRun;
const measured: string[] = [];

test.describe.configure({ mode: 'serial' });

// A made-up private-terms list, never the laptop's (tests/helpers/drill-terms.ts).
pinDrillTerms(test);

test.beforeAll(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'builds once, not per device');
  testInfo.setTimeout(240_000);
  root = testInfo.outputPath('writing-launch-site');
  copySite(root);
  rmSync(join(root, 'data/writing'), { recursive: true, force: true });
  cpSync(PREVIEW, join(root, 'data/writing'), { recursive: true });
  const started = Date.now();
  gate = await runGate(root);
  if (gate.failed) throw new Error(`the gate stopped at ${gate.failed}:\n${gate.messages.join('\n')}`);
  measured.push(`gate: ${gate.ran.join(', ')} passed in ${Math.round((Date.now() - started) / 1000)} s`);
});

test.afterAll(({}, testInfo) => {
  if (measured.length > 0) {
    console.log(`writing-launch:\n  ${measured.join('\n  ')}`);
    testInfo.annotations.push({ type: 'measured', description: measured.join('; ') });
  }
  if (root) rmSync(root, { recursive: true, force: true });
});

/** Edits the copy's newest brief with `edit`, runs `check`, then restores the file. */
async function withBrief(edit: (text: string) => string, check: () => Promise<void>): Promise<void> {
  const file = join(root, BRIEF);
  const original = readFileSync(file, 'utf8');
  const edited = edit(original);
  expect(edited).not.toBe(original);
  writeFileSync(file, edited);
  try {
    await check();
  } finally {
    writeFileSync(file, original);
  }
  expect(validateData(root).filter((i) => i.severity === 'error')).toEqual([]);
}

const briefs = () => readdirSync(join(PREVIEW, 'agentic-perspectives/briefs')).map((name) => name.replace(/\.yaml$/, ''));

test('the gate passes, check-links included, and the pages, the feed and the share images are built', () => {
  expect(gate.ran).toEqual([...GATE_STEPS]);
  const dist = join(root, 'dist');
  const pages = builtHtmlFiles(join(dist, 'writing')).map((p) => p.replaceAll('\\', '/'));
  expect(pages.toSorted()).toEqual(['index.html', 'agentic-perspectives/index.html', ...briefs().map((id) => `agentic-perspectives/${id}/index.html`)].toSorted());
  const feed = readFileSync(join(dist, 'writing/feed.xml'), 'utf8');
  expect(feed.match(/<item>/g)).toHaveLength(briefs().length);
  const images = readdirSync(join(dist, 'og')).filter((name) => name.startsWith('writing'));
  expect(images.toSorted()).toEqual(['writing.png', 'writing-agentic-perspectives.png', ...briefs().map((id) => `writing-brief-${id}.png`)].toSorted());
  const sitemap = readdirSync(dist).filter((n) => /^sitemap.*\.xml$/.test(n)).map((n) => readFileSync(join(dist, n), 'utf8')).join('\n');
  expect(sitemap).toContain('https://alexanderwebber.com/writing/');
  const stats = { pages: 0, links: 0 };
  expect(checkLinks(dist, stats, { dataRoot: root })).toEqual([]);
  measured.push(`built: ${pages.length} Writing pages, the feed with ${briefs().length} items, ${images.length} share images; check-links passed over ${stats.pages} pages and ${stats.links} links`);
});

test('a take set back to by: agent stops validate-data and the build, and dist/ stays as it was', async () => {
  test.setTimeout(240_000);
  await withBrief(
    (text) => text.replace(/take:\n {2}by: owner/, 'take:\n  by: agent').replace('Made-up take.', `${PLANTED} take.`),
    async () => {
      const errors = validateData(root).filter((i) => i.severity === 'error').map(formatIssue);
      expect(errors).toEqual([`${BRIEF}  field take.by: is the agent's (FR-012): rewrite or confirm it and set by: owner`]);
      const before = snapshotDist(join(root, 'dist'));
      const output = await buildFailure(root);
      expect(output).toContain('take.by');
      expect(output).not.toContain(PLANTED);
      expect(snapshotDist(join(root, 'dist'))).toEqual(before);
      measured.push(`take by: agent: validate-data and the build stopped it ("${errors[0]}"), dist/ unchanged (${Object.keys(before).length} files)`);
    },
  );
});

test("an outside link in an item's matters stops validate-data and the build", async () => {
  test.setTimeout(240_000);
  await withBrief(
    (text) => text.replace(/(\n {4}matters: )/, `$1${PLANTED} see https://example.net/not-cited for more. `),
    async () => {
      const errors = validateData(root).filter((i) => i.severity === 'error').map(formatIssue);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatch(new RegExp(`^${BRIEF}  item item-1  field matters: links outside the site \\(FR-010\\)`));
      const before = snapshotDist(join(root, 'dist'));
      const output = await buildFailure(root);
      expect(output).toContain('links outside the site');
      for (const text of [errors.join('\n'), output]) {
        expect(text).not.toContain(PLANTED);
        expect(text).not.toContain('example.net');
      }
      expect(snapshotDist(join(root, 'dist'))).toEqual(before);
      measured.push(`outside link in matters: validate-data and the build stopped it ("${errors[0]}"), dist/ unchanged`);
    },
  );
});

test('an outside link placed straight into the built page stops check-links, naming the item', () => {
  const page = join(root, PAGE);
  const built = readFileSync(page, 'utf8');
  const planted = built.replace('data-writing-item="item-2">', `data-writing-item="item-2"><a href="https://example.net/not-cited">${PLANTED}</a>`);
  expect(planted).not.toBe(built);
  writeFileSync(page, planted);
  try {
    const issues = checkLinks(join(root, 'dist'), { pages: 0, links: 0 }, { dataRoot: root });
    expect(issues).toHaveLength(1);
    expect(issues[0]!.writingItem).toBe('item-2');
    expect(issues[0]!.message).toMatch(/^item "item-2" links outside the site to https:\/\/example\.net\/not-cited/);
    expect(JSON.stringify(issues)).not.toContain(PLANTED);
    measured.push(`outside link in the built page: check-links stopped it (${issues[0]!.file}: ${issues[0]!.message.slice(0, 80)}...)`);
  } finally {
    writeFileSync(page, built);
  }
  expect(checkLinks(join(root, 'dist'), { pages: 0, links: 0 }, { dataRoot: root })).toEqual([]);
});

test('a phone number in a brief is reported by scan-privacy, redacted', async () => {
  await withBrief(
    (text) => text.replace(/(\n {4}happened: )/, `$1Call ${PHONE} for more. `),
    async () => {
      const findings = (await scanPrivacy(root)).filter((f) => f.file === BRIEF);
      expect(findings.length).toBe(1);
      expect(findings[0]!.rule).toMatch(/phone/i);
      expect(JSON.stringify(findings)).not.toContain(PHONE);
      expect(JSON.stringify(findings)).not.toContain('900123');
      measured.push(`phone number in a brief: scan-privacy reported it at ${findings[0]!.file}:${findings[0]!.line}:${findings[0]!.column} (${findings[0]!.rule}), "${findings[0]!.excerpt}"`);
    },
  );
  expect((await scanPrivacy(root)).filter((f) => f.file === BRIEF)).toEqual([]);
  expect(existsSync(join(root, PAGE))).toBe(true);
});
