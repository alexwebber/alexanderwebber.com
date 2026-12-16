// /og/home-preview-<state>.png (SHELL_PREVIEW=1 only): each state's share image from the real card
// (src/home/card.ts) over its made-up CV, and /og/home-preview-real.png over the real CV (T050), for the
// PR's look at the rendered PNG.
import type { APIRoute, GetStaticPaths } from 'astro';
import { homeCardEndpoint } from '../../../src/home/card.ts';
import { PREVIEW_STATES, REAL_STATE, previewHome, realHome, type PreviewState } from './store.ts';

type Page = PreviewState | typeof REAL_STATE;

export const getStaticPaths = (() => [...PREVIEW_STATES, REAL_STATE].map((state) => ({ params: { state }, props: { state } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ state: Page }> = (context) =>
  homeCardEndpoint(() => (context.props.state === REAL_STATE ? realHome() : previewHome(context.props.state)).hero)(context);
