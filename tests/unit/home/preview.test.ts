// The home page's previews (spec 006 T027, T034, T038; the preview-state skill): every state's made-up
// Running tree and home text pass the same checks as real data, each state reads the CV and Writing it
// names, the made-up headshots carry no metadata, and generate.ts writes exactly the committed files.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { checkHomeText } from '../../../src/home/guards/job-seeking.ts';
import { checkLinks, publishedPaths } from '../../../src/home/guards/links.ts';
import { readHomeText } from '../../../src/home/text.ts';
import { homeHero } from '../../../src/sections/cv/home/hero.ts';
import { validateRunning } from '../../../src/sections/running/validate.ts';
import { writingHome } from '../../../src/sections/writing/home/state.ts';
import { formatIssue } from '../../../src/shared/storage/index.ts';
import { previewStore as cvPreviewStore } from '../../fixtures/cv-preview/store.ts';
import { PREVIEW_STATES, PREVIEW_TODAY, STATE_SOURCES, previewHome, previewRoot, realHome } from '../../fixtures/home-preview/store.ts';
import { REPO_ROOT } from '../../helpers/temp-repo.ts';

describe('the home previews', () => {
  it.each(PREVIEW_STATES)("%s: the home text is approved, and passes the build's guards and links", (state) => {
    const { text, issues } = readHomeText(previewRoot(state), REPO_ROOT);
    expect(issues.map(formatIssue)).toEqual([]);
    expect(checkHomeText(text!, [])).toEqual([]);
    expect(checkLinks(text!, publishedPaths({ listed: true, writingLive: STATE_SOURCES[state].writing }))).toEqual([]);
  });

  it.each(PREVIEW_STATES.filter((s) => s !== 'no-running'))("%s: the Running tree passes Running's validation with no issue", (state) => {
    expect(validateRunning(previewRoot(state), { today: PREVIEW_TODAY, schemaRoot: REPO_ROOT }).map(formatIssue)).toEqual([]);
  });

  it('no-running has no Running at all', () => {
    expect(existsSync(join(previewRoot('no-running'), 'data/running'))).toBe(false);
  });

  it.each(PREVIEW_STATES)("%s: the hero is the CV preview's, listed, and Writing is live as the state says", (state) => {
    const { hero, writing } = previewHome(state);
    expect(hero).toEqual({ ...homeHero(cvPreviewStore(STATE_SOURCES[state].cv)), listed: true });
    expect(writing.live).toBe(STATE_SOURCES[state].writing);
  });

  it("real (T050): the repository's own CV hero, listed, its approved text, passing a listed build's guards and links", () => {
    const { hero, text, writing } = realHome();
    expect(hero).toEqual({ ...homeHero(), listed: true });
    expect(text).toEqual(readHomeText(REPO_ROOT).text);
    expect(writing).toEqual(writingHome(REPO_ROOT));
    expect(checkHomeText(text, [])).toEqual([]);
    expect(checkLinks(text, publishedPaths({ listed: true, writingLive: writing.live }))).toEqual([]);
  });

  it('the made-up headshots are stripped of every metadata field', async () => {
    const photos = PREVIEW_STATES.map((s) => join(previewRoot(s), 'data/home/headshot.jpg')).filter(existsSync);
    expect(photos.length).toBeGreaterThan(0);
    for (const file of photos) {
      const meta = await sharp(readFileSync(file)).metadata();
      expect({ exif: meta.exif, icc: meta.icc, xmp: meta.xmp, iptc: meta.iptc }).toEqual({ exif: undefined, icc: undefined, xmp: undefined, iptc: undefined });
    }
  });

  it('generate.ts is deterministic: its output equals the committed files', () => {
    const out = mkdtempSync(join(tmpdir(), 'aw-home-preview-'));
    try {
      execFileSync(process.execPath, [join(REPO_ROOT, 'tests/fixtures/home-preview/generate.ts'), `--out=${out}`], { cwd: REPO_ROOT, stdio: 'pipe' });
      const committed = snapshotTree(join(REPO_ROOT, 'tests/fixtures/home-preview/data'));
      expect(snapshotTree(out)).toEqual(committed);
      expect(Object.keys(committed).length).toBeGreaterThan(50);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 60_000);
});

/** Every file under `dir` by relative path, with its bytes' sha256 (text normalised to \n). */
function snapshotTree(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const visit = (at: string) => {
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      const path = join(at, entry.name);
      if (entry.isDirectory()) visit(path);
      else {
        const bytes = readFileSync(path);
        const body = path.endsWith('.jpg') ? bytes : Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'));
        out[relative(dir, path).split(sep).join('/')] = createHash('sha256').update(body).digest('hex');
      }
    }
  };
  visit(dir);
  return out;
}
