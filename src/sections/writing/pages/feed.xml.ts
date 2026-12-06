// /writing/feed.xml (spec 005 T037; contracts/routes.md; FR-004, US3 scenarios 1 and 2): every published
// brief, newest first, as RSS 2.0. Injected by integration.ts only when data/writing/section.yaml exists.
import { loadWriting } from '../data/writing.ts';
import { WritingStore } from '../data/store/index.ts';
import { writingFeed } from '../feed.ts';
import { WRITING_PATHS } from '../paths.ts';

export const GET = writingFeed(() => loadWriting(new WritingStore()), WRITING_PATHS, '/writing/feed.xml');
