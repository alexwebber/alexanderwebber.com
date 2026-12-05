// /writing-preview/<state>/feed.xml (SHELL_PREVIEW=1 only): each made-up state's feed through the real
// endpoint (src/sections/writing/feed.ts), its links inside the preview.
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadWriting } from '../../../src/sections/writing/data/writing.ts';
import { writingFeed } from '../../../src/sections/writing/feed.ts';
import { PREVIEW_STATES, previewPaths, previewStore, type PreviewState } from './store.ts';

export const getStaticPaths = (() => PREVIEW_STATES.map((state) => ({ params: { state }, props: { state } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ state: PreviewState }> = (context) => {
  const { state } = context.props;
  return writingFeed(() => loadWriting(previewStore(state)), previewPaths(state), `/writing-preview/${state}/feed.xml`)(context);
};
