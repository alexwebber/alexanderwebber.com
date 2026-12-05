// /og/writing-preview-<state>.png and its siblings (SHELL_PREVIEW=1 only): every share image of each
// made-up state from the real card (src/sections/writing/og/card.ts), named as the real ones are under
// the state's prefix: /og/writing-preview-<state>.png (the list), ...-<state>-agentic-perspectives.png
// (the intro) and ...-<state>-brief-<date>.png (each brief). One route, /og/writing-preview-[image].png,
// for the PR's look at every rendered card.
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadWriting } from '../../../src/sections/writing/data/writing.ts';
import { briefCard, pageCard, writingOgEndpoint, type WritingCard } from '../../../src/sections/writing/og/card.ts';
import { briefImage, listImage, strandImage } from '../../../src/sections/writing/paths.ts';
import { PREVIEW_STATES, previewPaths, previewStore } from './store.ts';

const PREFIX = '/og/writing-preview-';
const param = (path: string) => path.slice(PREFIX.length, -'.png'.length);

export const getStaticPaths = (() =>
  PREVIEW_STATES.flatMap((state) => {
    const view = loadWriting(previewStore(state))!;
    const paths = previewPaths(state);
    const cards: [string, WritingCard][] = [
      [listImage(paths), pageCard(view.section.title)],
      [strandImage(paths), pageCard(view.strand.title)],
      ...view.briefs.map(({ brief }): [string, WritingCard] => [briefImage(paths, brief.id), briefCard(brief)]),
    ];
    return cards.map(([path, card]) => ({ params: { image: param(path) }, props: { card, path } }));
  })) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: WritingCard; path: string }> = (context) => writingOgEndpoint(() => context.props.card, context.props.path)(context);
