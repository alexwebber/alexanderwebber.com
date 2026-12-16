// The "nothing before the content PR" drill (spec 005 T047; research.md R1; contracts/routes.md): a
// deploy build of a copy of the real site (tests/helpers/scratch-site.ts) with data/writing/ removed
// from the copy, so it still holds once slice 1b adds the real files. Then the gate's steps run on it
// (runGate) and:
// - validate-data reports nothing for Writing;
// - there's no dist/writing/, no feed and no Writing share image, and /writing/ answers with the 404 page;
// - the sitemap has no Writing entry, and no page links to /writing/.
// Checks look for elements, not strings, because class names are also in pages' inlined CSS.
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { validateData } from '../../scripts/validate-data.ts';
import { builtHtmlFiles, copySite, GATE_STEPS, runGate, serveDist, type DistServer, type GateRun } from '../helpers/scratch-site.ts';
import { pinDrillTerms } from '../helpers/drill-terms.ts';

let root: string;
let dist: string;
let gate: GateRun;
let server: DistServer | undefined;

test.describe.configure({ mode: 'serial' });

// A made-up private-terms list, never the laptop's (tests/helpers/drill-terms.ts).
pinDrillTerms(test);

test.beforeAll(async ({}, testInfo) => {
  // The checks read built files and two 404s, which don't depend on the viewport, so it builds once.
  test.skip(testInfo.project.name !== 'desktop', 'builds once, not per device');
  testInfo.setTimeout(240_000);
  root = testInfo.outputPath('writing-none-site');
  copySite(root);
  rmSync(join(root, 'data/writing'), { recursive: true, force: true });
  gate = await runGate(root);
  if (gate.failed) throw new Error(`the gate stopped at ${gate.failed}:\n${gate.messages.join('\n')}`);
  dist = join(root, 'dist');
  server = await serveDist(dist);
});

test.afterAll(async () => {
  await server?.close();
  if (root) rmSync(root, { recursive: true, force: true });
});

test('the gate passes, and validate-data reports nothing for Writing', () => {
  expect(gate.ran).toEqual([...GATE_STEPS]);
  expect(validateData(root).filter((issue) => issue.file.startsWith('data/writing'))).toEqual([]);
});

test('no Writing page, feed or share image is built, and /writing/ and the feed answer with the 404 page', async ({ page }) => {
  expect(existsSync(join(dist, 'index.html'))).toBe(true);
  expect(existsSync(join(dist, 'writing'))).toBe(false);
  expect(readdirSync(join(dist, 'og')).filter((name) => name.startsWith('writing'))).toEqual([]);
  const notFound = readFileSync(join(dist, '404.html'), 'utf8');
  for (const path of ['/writing/', '/writing/feed.xml']) {
    const response = await page.goto(`${server!.base}${path}`);
    expect(response?.status(), path).toBe(404);
    expect(await response?.text(), path).toBe(notFound);
  }
});

test('the sitemap has no Writing entry, and no page links to /writing/ or its feed', () => {
  const sitemaps = readdirSync(dist).filter((name) => /^sitemap.*\.xml$/.test(name));
  expect(sitemaps.length).toBeGreaterThan(0);
  const xml = sitemaps.map((name) => readFileSync(join(dist, name), 'utf8')).join('\n');
  expect(xml).toContain('/running/');
  expect(xml).not.toMatch(/\/writing\//);
  const pages = builtHtmlFiles(dist);
  expect(pages.length).toBeGreaterThan(5);
  for (const path of pages) expect(readFileSync(join(dist, path), 'utf8'), path).not.toMatch(/href="(?:https:\/\/alexanderwebber\.com)?\/writing\//);
});
