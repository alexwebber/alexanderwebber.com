// /og/writing.png and /og/writing-agentic-perspectives.png (spec 005 T038; FR-005): the list's and the
// intro's share images, each the page's title (og/card.ts). Injected by integration.ts at both
// addresses, only when data/writing/section.yaml exists; the address says which page's card it is.
import type { APIRoute } from 'astro';
import { loadWriting } from '../data/writing.ts';
import { WritingStore } from '../data/store/index.ts';
import { listImage, strandImage, WRITING_PATHS } from '../paths.ts';
import { pageCard, writingOgEndpoint } from './card.ts';

export const GET: APIRoute = (context) => {
  const strand = context.url.pathname === strandImage(WRITING_PATHS);
  const where = strand ? strandImage(WRITING_PATHS) : listImage(WRITING_PATHS);
  return writingOgEndpoint(() => {
    const view = loadWriting(new WritingStore());
    return view && pageCard(strand ? view.strand.title : view.section.title);
  }, where)(context);
};
