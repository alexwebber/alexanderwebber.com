// The home page preview's sources (SHELL_PREVIEW=1 builds only; see generate.ts): per state, the made-up
// CV from tests/fixtures/cv-preview/ (made-up exports imported through the real import-cv), a made-up
// Running tree and home text under tests/fixtures/home-preview/data/<state>/, and Writing either live
// (tests/fixtures/writing-preview/first/, one made-up brief) or absent. Each is read through the
// section's own entry (homeHero, writingHome, Running's store) and loadHomeText, validated against the
// repository's schemas like real data. "Today" and the clock are pinned so the countdown, the stale
// notice and the lists' end conditions don't drift. Paths resolve from the repo root, where builds and
// tests run. No import.meta.glob: Playwright specs and plain Node import this file too. One page more,
// `real` (realHome() below), reads the repository's own data instead, for the owner's review.
import { resolve } from 'node:path';
import { homeHero, type HomeHero } from '../../../src/sections/cv/home/hero.ts';
import { JsonFileStore } from '../../../src/sections/running/data/store/index.ts';
import { writingHome, type WritingHome } from '../../../src/sections/writing/home/state.ts';
import { loadHomeText, type HomeText } from '../../../src/home/text.ts';
import { previewStore as cvPreviewStore, type PreviewState as CvPreviewState } from '../cv-preview/store.ts';
import { previewRoot as writingPreviewRoot } from '../writing-preview/store.ts';

export const PREVIEW_TODAY = '2026-11-10';
/** Noon in London on PREVIEW_TODAY. */
export const PREVIEW_NOW = new Date('2026-11-10T12:00:00Z');

/** Phase 3's states (the hero), then Phase 4's (Running's door), then Phase 5's (Writing): each later one from a seed of its own. */
export const PREVIEW_STATES = [
  'typical',
  'no-photo',
  'no-linkedin',
  'long',
  'no-fundraising',
  'no-runs',
  'no-running',
  'stale',
  'stale-figures',
  'race-day',
  'after-race',
  'finished',
  'exceeded',
  'writing-live',
  'writing-not-live',
] as const;
export type PreviewState = (typeof PREVIEW_STATES)[number];

interface Sources {
  /** The CV preview state whose made-up CV the hero reads (cv-preview's states; SC-004 compares with /cv-preview/<cv>/). */
  cv: CvPreviewState;
  /** Writing has one published made-up brief; otherwise there's no Writing at all. */
  writing: boolean;
}

/** Which CV each state shows, and whether Writing is live. */
export const STATE_SOURCES: Record<PreviewState, Sources> = {
  typical: { cv: 'typical', writing: true },
  'no-photo': { cv: 'typical', writing: true },
  'no-linkedin': { cv: 'minimal', writing: true },
  long: { cv: 'stress', writing: true },
  'no-fundraising': { cv: 'typical', writing: false },
  'no-runs': { cv: 'typical', writing: false },
  'no-running': { cv: 'typical', writing: false },
  stale: { cv: 'typical', writing: false },
  'stale-figures': { cv: 'typical', writing: false },
  'race-day': { cv: 'typical', writing: false },
  'after-race': { cv: 'typical', writing: false },
  finished: { cv: 'typical', writing: false },
  exceeded: { cv: 'typical', writing: false },
  'writing-live': { cv: 'typical', writing: true },
  'writing-not-live': { cv: 'typical', writing: false },
};

/** A state's data root (holding data/running/ and data/home/). */
export const previewRoot = (state: PreviewState): string => resolve(`tests/fixtures/home-preview/data/${state}`);

/** Where a state's Writing is read from: the made-up brief's tree, or the state's own root, which has no data/writing/. */
export const previewWritingRoot = (state: PreviewState): string => (STATE_SOURCES[state].writing ? writingPreviewRoot('first') : previewRoot(state));

const running = new Map(PREVIEW_STATES.map((state) => [state, new JsonFileStore(previewRoot(state), process.cwd())]));

/** The state's made-up Running store. */
export const previewRunningStore = (state: PreviewState): JsonFileStore => running.get(state)!;

export interface PreviewHome {
  hero: HomeHero;
  text: HomeText;
  writing: WritingHome;
}

/**
 * Everything but Running for a state's HomePage. The CV previews are unlisted, and the new page only
 * exists once the CV is listed, so the preview forces `listed` on, as the go-live switch will.
 */
export function previewHome(state: PreviewState): PreviewHome {
  const hero = homeHero(cvPreviewStore(STATE_SOURCES[state].cv));
  if (!hero) throw new Error(`home preview ${state}: no CV`);
  const text = loadHomeText(previewRoot(state), process.cwd());
  if (!text) throw new Error(`home preview ${state}: no data/home/page.yaml (run generate.ts)`);
  return { hero: { ...hero, listed: true }, text, writing: writingHome(previewWritingRoot(state), process.cwd()) };
}

/**
 * The one state over the repository's real data (spec 006 T050; contracts/routes.md; research.md R2),
 * for the owner's phone review and the words' PR screenshots before go-live: the real CV's hero,
 * data/home/page.yaml as approved, Writing's real state and (in the page) Running's real store, for the
 * build day, exactly what `/` will render once the CV is listed. It reads only what the repository's
 * data/ holds, all of it public or approved for the site, and forces only `listed` on, as the go-live
 * switch will. It isn't one of PREVIEW_STATES: those are made-up fixtures from generate.ts, and the
 * tests over them pin their expectations to those fixtures.
 */
export const REAL_STATE = 'real' as const;

export function realHome(): PreviewHome {
  const hero = homeHero();
  if (!hero) throw new Error('home preview real: no data/cv/ in the repository');
  const text = loadHomeText();
  if (!text) throw new Error('home preview real: no approved data/home/page.yaml in the repository');
  return { hero: { ...hero, listed: true }, text, writing: writingHome() };
}
