// The home page's refusal drills (spec 006 T022; SC-005; contracts/guards.md; quickstart.md §2): on a
// scratch copy of the real site with the CV listed and a made-up approved data/home/page.yaml, each
// refusal is planted alone, and must stop validate-data (where it checks that rule) and the build with
// its message, leaving dist/ as it was. Links are the build's to refuse (which pages a build publishes
// is the build's to say), so validate-data passes that one. With no private-terms list, a deploy build
// (PRIVATE_TERMS_REQUIRED=1) fails and any other warns.
//
// No message may quote the planted words or the made-up term. The real term file is never read here:
// PRIVATE_TERMS_FILE points at a file that doesn't exist. It prints what it measured, for the PR.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { stringify } from 'yaml';
import { validateData } from '../../scripts/validate-data.ts';
import { formatIssue } from '../../src/shared/storage/errors.ts';
import { NO_LIST, NO_LIST_WARNING } from '../../src/shared/privacy/private-terms.ts';
import { PAGE_FILE } from '../../src/home/text.ts';
import { approved, madeUpHomeText, writeHome } from '../helpers/home.ts';
import { buildFailure, buildSite, copySite, snapshotDist } from '../helpers/scratch-site.ts';
import { writeWriting, writingFiles } from '../helpers/writing.ts';

const PLANTED = 'Quillfenwick';
const TERM = 'Morrowgate';
const NO_TERMS_FILE = join(process.cwd(), 'test-results', 'no-such-private-terms.txt');
/** No list at all: the variable unset, the file missing. */
const NO_LIST_ENV = { PRIVATE_TERMS: undefined, PRIVATE_TERMS_FILE: NO_TERMS_FILE, PRIVATE_TERMS_REQUIRED: undefined };
/** A made-up list, as the gate action passes it on a deploy build. */
const LIST_ENV = { PRIVATE_TERMS: `Other Made-up\n${TERM}\n`, PRIVATE_TERMS_FILE: NO_TERMS_FILE, PRIVATE_TERMS_REQUIRED: '1' };

let root: string;
const measured: string[] = [];

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'builds once, not per device');
  testInfo.setTimeout(300_000);
  root = testInfo.outputPath('home-guards-site');
  copySite(root);
  // Listed: the CV's `listed` isn't one of its hashed fields, so its approvals still hold.
  const cvPage = join(root, 'data/cv/page.yaml');
  const listed = readFileSync(cvPage, 'utf8').replace(/^listed: false$/m, 'listed: true');
  expect(listed).toMatch(/^listed: true$/m);
  writeFileSync(cvPage, listed);
  writeHome(root, madeUpHomeText());
  const started = Date.now();
  const output = await buildSite(root, NO_LIST_ENV);
  expect(output).toContain(NO_LIST_WARNING);
  measured.push(`listed copy with made-up approved text: built in ${Math.round((Date.now() - started) / 1000)} s, warning with no list ("${NO_LIST_WARNING}")`);
});

test.afterAll(({}, testInfo) => {
  if (measured.length > 0) {
    console.log(`home-guards:\n  ${measured.join('\n  ')}`);
    testInfo.annotations.push({ type: 'measured', description: measured.join('; ') });
  }
  if (root) rmSync(root, { recursive: true, force: true });
});

/** validate-data's errors over the copy, with `env` set for the call (it reads the private terms). */
function validateErrors(env: Record<string, string | undefined>): string[] {
  const saved = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k];
  else process.env[k] = v;
  try {
    return validateData(root).filter((i) => i.severity === 'error').map(formatIssue);
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

/** Plants `plant` in the copy, checks validate-data and the build, then restores data/home/. */
async function drill(name: string, plant: () => void, expected: { validate: string[]; build: string[] }, env: Record<string, string | undefined> = LIST_ENV): Promise<void> {
  const page = join(root, PAGE_FILE);
  const original = readFileSync(page, 'utf8');
  plant();
  try {
    expect(validateErrors(env)).toEqual(expected.validate);
    const before = snapshotDist(join(root, 'dist'));
    const output = await buildFailure(root, env);
    for (const line of expected.build) expect(output).toContain(line);
    expect(output).not.toContain(PLANTED);
    expect(output).not.toContain(TERM);
    expect(snapshotDist(join(root, 'dist'))).toEqual(before);
    measured.push(`${name}: ${expected.validate.length > 0 ? 'validate-data and ' : ''}the build stopped it ("${expected.build[0]}"), dist/ unchanged (${Object.keys(before).length} files)`);
  } finally {
    writeFileSync(page, original);
    rmSync(join(root, 'data/home/notes.txt'), { force: true });
  }
  expect(validateErrors(LIST_ENV)).toEqual([]);
}

test('one character of an item changed since the approval', async () => {
  test.setTimeout(120_000);
  const message = 'data/home/page.yaml: the text has changed since the owner approved it on 2026-12-20: the owner must approve it again';
  await drill(
    'one character changed',
    () => {
      const page = join(root, PAGE_FILE);
      writeFileSync(page, readFileSync(page, 'utf8').replace('Consectetur adipiscing elit.', 'Consectetur adipiscing elit!'));
    },
    { validate: [message], build: [message] },
  );
});

test('"open to work" in an item, approved', async () => {
  test.setTimeout(120_000);
  const message = 'data/home/page.yaml  coming.writing  field text: says the owner is looking for work (FR-018)';
  await drill(
    'a job-seeking phrase',
    () => {
      const text = madeUpHomeText();
      text.coming.items[0]!.text = `${PLANTED} lorem, open to work.`;
      writeFileSync(join(root, PAGE_FILE), stringify(approved(text), { lineWidth: 0 }));
    },
    { validate: [message], build: [message] },
  );
});

test('a made-up private term in an item, approved', async () => {
  test.setTimeout(120_000);
  const message = 'data/home/page.yaml  building.factory  field text: holds a private term (FR-016)';
  await drill(
    'a private term',
    () => {
      const text = madeUpHomeText();
      text.building.items[1]!.text = `Lorem ${TERM} ipsum.`;
      writeFileSync(join(root, PAGE_FILE), stringify(approved(text), { lineWidth: 0 }));
    },
    { validate: [message], build: [message] },
  );
});

test('link: /writing/ with Writing absent: the build refuses it (T039: over the real wiring, writingHome())', async () => {
  test.setTimeout(120_000);
  const message = "data/home/page.yaml  building.factory  field link: points at a page this build doesn't publish";
  await drill(
    'an unpublished link',
    () => {
      const text = madeUpHomeText();
      text.building.items[1]!.link = '/writing/';
      writeFileSync(join(root, PAGE_FILE), stringify(approved(text), { lineWidth: 0 }));
    },
    { validate: [], build: [message] },
  );
});

test('a stray data/home/notes.txt', async () => {
  test.setTimeout(120_000);
  const message = 'data/home/notes.txt: is not a home page file (data/home/ holds page.yaml and the photo it names only)';
  await drill('a stray file', () => writeFileSync(join(root, 'data/home/notes.txt'), PLANTED), { validate: [message], build: [message] });
});

test('no private-terms list: a deploy build fails', async () => {
  test.setTimeout(120_000);
  const before = snapshotDist(join(root, 'dist'));
  const output = await buildFailure(root, { ...NO_LIST_ENV, PRIVATE_TERMS_REQUIRED: '1' });
  expect(output).toContain(NO_LIST);
  expect(snapshotDist(join(root, 'dist'))).toEqual(before);
  measured.push(`no list on a deploy build: the build stopped ("${NO_LIST}"), dist/ unchanged`);
});

// T039: the build's link guard and the page read the same Writing state (writingHome()). The drill above
// is the refusal over the real wiring (no Writing in the copy); here, with a made-up accepted brief
// planted, the same link builds, and the new page has Writing's door and the header's "Writing". Any real
// data/writing/ in the copy is set aside and put back, never deleted.
test('link: /writing/ once Writing is live: the build publishes it, with the door and the menu item', async () => {
  test.setTimeout(240_000);
  const writing = join(root, 'data/writing');
  const aside = join(root, 'data/writing.aside');
  const had = existsSync(writing);
  if (had) renameSync(writing, aside);
  const page = join(root, PAGE_FILE);
  const original = readFileSync(page, 'utf8');
  try {
    writeWriting(root, writingFiles());
    const text = madeUpHomeText();
    text.building.items[1]!.link = '/writing/';
    writeFileSync(page, stringify(approved(text), { lineWidth: 0 }));
    await buildSite(root, LIST_ENV);
    const home = readFileSync(join(root, 'dist/index.html'), 'utf8');
    expect(home).toMatch(/<nav aria-label="Site"[^>]*>[\s\S]*?<a href="\/writing\/"[^>]*>\s*Writing\s*<\/a>/);
    expect(home).toContain('data-writing-door');
    expect(home).toMatch(new RegExp(`<li data-home-item="factory"[^>]*><a href="/writing/"[^>]*>${text.building.items[1]!.text.replace('.', '\\.')}</a>`));
    measured.push('link: /writing/ with a made-up accepted brief: the build published it, with the Writing door and the menu item');
  } finally {
    writeFileSync(page, original);
    rmSync(writing, { recursive: true, force: true });
    if (had) renameSync(aside, writing);
  }
});
