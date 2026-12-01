// /og/cv-preview-<state>.png (SHELL_PREVIEW=1 only): each made-up CV's share image, from the real
// card (src/sections/cv/og/card.ts), for the PR's look at the rendered PNG and tests/e2e/cv-launch.
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadCv } from '../../../src/sections/cv/data/cv.ts';
import { cvOgEndpoint } from '../../../src/sections/cv/og/card.ts';
import { PREVIEW_STATES, previewStore, type PreviewState } from './store.ts';

export const getStaticPaths = (() => PREVIEW_STATES.map((state) => ({ params: { state }, props: { state } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ state: PreviewState }> = (context) => cvOgEndpoint(() => loadCv(previewStore(context.props.state)), `/og/cv-preview-${context.props.state}.png`)(context);
