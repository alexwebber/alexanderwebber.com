// The CV's entry for the home page (spec 006 T024; contracts/section-entries.md; SC-004): homeHero()
// gives the CV page's own name, headline, pitch and LinkedIn address for every made-up export, nothing
// without a CV, and refuses as CvStore does when the pitch isn't approved.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { loadCv } from '../../src/sections/cv/data/cv.ts';
import { CvStore } from '../../src/sections/cv/data/store/index.ts';
import { homeHero } from '../../src/sections/cv/home/hero.ts';
import { DataValidationError } from '../../src/shared/storage/index.ts';
import { PREVIEW_STATES, previewRoot } from '../fixtures/cv-preview/store.ts';
import { smallExport, writeCv } from '../helpers/cv.ts';
import { REPO_ROOT, tempRepo, type TempRepo } from '../helpers/temp-repo.ts';

let repo: TempRepo;
beforeEach(() => {
  repo = tempRepo();
});
afterEach(() => repo.cleanup());

describe('homeHero', () => {
  it.each(PREVIEW_STATES)("equals the CV page's own values for the %s export (SC-004)", (state) => {
    const cv = loadCv(new CvStore(previewRoot(state), REPO_ROOT))!;
    const hero = homeHero(new CvStore(previewRoot(state), REPO_ROOT))!;
    expect(hero.name).toBe(cv.page.name);
    expect(hero.headline).toBe(cv.page.headline);
    expect(hero.pitch).toEqual(cv.pitch.paragraphs);
    expect(hero.linkedin).toBe(cv.page.linkedin);
    expect(hero.listed).toBe(cv.page.listed);
  });

  it('leaves LinkedIn out when the CV has none', () => {
    const hero = homeHero(new CvStore(previewRoot('minimal'), REPO_ROOT))!;
    expect(hero).not.toHaveProperty('linkedin');
  });

  it('is undefined with no CV', () => {
    expect(homeHero(new CvStore(repo.root, REPO_ROOT))).toBeUndefined();
  });

  it('refuses a pitch changed since its approval, as CvStore does', () => {
    writeCv(repo.root, smallExport());
    const file = join(repo.root, 'data/cv/blocks.yaml');
    const blocks = parse(readFileSync(file, 'utf8'));
    blocks.blocks[0].paragraphs[0] = 'An unapproved made-up sentence.';
    writeFileSync(file, stringify(blocks, { lineWidth: 0 }));
    expect(() => homeHero(new CvStore(repo.root, REPO_ROOT))).toThrow(DataValidationError);
  });
});
