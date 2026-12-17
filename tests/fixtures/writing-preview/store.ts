// Writing's preview stores (SHELL_PREVIEW=1 builds only; see generate.ts): one WritingStore over each
// made-up state's data tree, validated against the repository's schemas like real data (the preview's
// folder holds only data/). Paths resolve from the repo root, where builds and tests run. No
// import.meta.glob: Playwright specs and plain Node import this file too.
import { resolve } from 'node:path';
import { siteMenu } from '../../../src/home/site-menu.ts';
import { cvHomeSettings } from '../../../src/sections/cv/home/settings.ts';
import { WritingStore } from '../../../src/sections/writing/data/store/index.ts';
import { listPath, WRITING_PATHS, type WritingPaths } from '../../../src/sections/writing/paths.ts';
import type { NavItem } from '../../../src/shared/layout/nav.ts';

export const PREVIEW_STATES = ['first', 'typical', 'stress', 'short'] as const;
export type PreviewState = (typeof PREVIEW_STATES)[number];

/** A state's data root (holding data/writing/). */
export const previewRoot = (state: PreviewState): string => resolve(`tests/fixtures/writing-preview/${state}`);

const stores = new Map(PREVIEW_STATES.map((state) => [state, new WritingStore(previewRoot(state), process.cwd())]));

export const previewStore = (state: PreviewState): WritingStore => stores.get(state)!;

/** A state's addresses: its pages under /writing-preview/<state>/, its share images /og/writing-preview-<state>…png. */
export const previewPaths = (state: PreviewState): WritingPaths => ({ base: `/writing-preview/${state}`, og: `/og/writing-preview-${state}` });

/**
 * A state's site menu as it will be once Writing is live (spec 007 T023): siteMenu() over the repo's CV
 * flag with Writing live, so the three-link menu renders for real in SHELL_PREVIEW builds. Its Writing
 * link points at the state's own list, like every link in a preview, so the pages mark it as the real
 * ones will: "page" on the list, "true" on the intro and a brief (they pass the list as Base's section).
 */
export const previewMenu = (state: PreviewState): NavItem[] =>
  siteMenu({ cvListed: cvHomeSettings().listed, writingLive: true }).map((item) => (item.href === listPath(WRITING_PATHS) ? { ...item, href: listPath(previewPaths(state)) } : item));
