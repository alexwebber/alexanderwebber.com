// /og/writing-brief-<YYYY-MM-DD>.png (spec 005 T038; FR-005, US1 scenario 3): each brief's share image,
// its title, its week in words and up to five item headlines (og/card.ts). Injected by integration.ts
// only when data/writing/section.yaml exists.
import type { APIRoute, GetStaticPaths } from 'astro';
import type { WritingBrief } from '../data/store/index.ts';
import { loadWriting } from '../data/writing.ts';
import { WritingStore } from '../data/store/index.ts';
import { briefImage, WRITING_PATHS } from '../paths.ts';
import { briefCard, writingOgEndpoint } from './card.ts';

export const getStaticPaths = (() => (loadWriting(new WritingStore())?.briefs ?? []).map(({ brief }) => ({ params: { date: brief.id }, props: { brief } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ brief: WritingBrief }> = (context) => writingOgEndpoint(() => briefCard(context.props.brief), briefImage(WRITING_PATHS, context.props.brief.id))(context);
