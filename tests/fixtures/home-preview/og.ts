// /og/home-preview-<state>.png (SHELL_PREVIEW=1 only): each state's share image from the real card
// (src/home/card.ts) over its made-up CV, for the PR's look at the rendered PNG.
import type { APIRoute, GetStaticPaths } from 'astro';
import { homeCardEndpoint } from '../../../src/home/card.ts';
import { PREVIEW_STATES, previewHome, type PreviewState } from './store.ts';

export const getStaticPaths = (() => PREVIEW_STATES.map((state) => ({ params: { state }, props: { state } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ state: PreviewState }> = (context) => homeCardEndpoint(() => previewHome(context.props.state).hero)(context);
