// Writing's preview stores (SHELL_PREVIEW=1 builds only; see generate.ts): one WritingStore over each
// made-up state's data tree, validated against the repository's schemas like real data (the preview's
// folder holds only data/). Paths resolve from the repo root, where builds and tests run. No
// import.meta.glob: Playwright specs and plain Node import this file too.
import { resolve } from 'node:path';
import { WritingStore } from '../../../src/sections/writing/data/store/index.ts';
import type { WritingPaths } from '../../../src/sections/writing/paths.ts';

export const PREVIEW_STATES = ['first', 'typical', 'stress', 'short'] as const;
export type PreviewState = (typeof PREVIEW_STATES)[number];

/** A state's data root (holding data/writing/). */
export const previewRoot = (state: PreviewState): string => resolve(`tests/fixtures/writing-preview/${state}`);

const stores = new Map(PREVIEW_STATES.map((state) => [state, new WritingStore(previewRoot(state), process.cwd())]));

export const previewStore = (state: PreviewState): WritingStore => stores.get(state)!;

/** A state's addresses: its pages under /writing-preview/<state>/, its share images /og/writing-preview-<state>…png. */
export const previewPaths = (state: PreviewState): WritingPaths => ({ base: `/writing-preview/${state}`, og: `/og/writing-preview-${state}` });
