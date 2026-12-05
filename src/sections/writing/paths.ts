// Writing's addresses (specs/005-writing/contracts/routes.md; research.md R6; owner decision 7: a brief's
// address is the Friday it was drafted for). Every component takes a WritingPaths, so the real pages and
// each SHELL_PREVIEW=1 preview (/writing-preview/<state>/, /og/writing-preview-<state>...) render the
// same markup with links that stay inside their own tree.
//
// Pure, no imports: the pages, the feed, the share images and the tests share it.

export interface WritingPaths {
  /** The list's path without its trailing slash: `/writing`, or `/writing-preview/<state>`. */
  base: string;
  /** The share images' prefix without `.png`: `/og/writing`, or `/og/writing-preview-<state>`. */
  og: string;
}

/** The real pages. */
export const WRITING_PATHS: WritingPaths = { base: '/writing', og: '/og/writing' };

/** The strand's folder under the list. */
export const STRAND_SLUG = 'agentic-perspectives';

/** `/writing/`: every piece, newest first. */
export const listPath = (p: WritingPaths): string => `${p.base}/`;
/** `/writing/agentic-perspectives/`: the strand's intro, its sources and every brief. */
export const strandPath = (p: WritingPaths): string => `${p.base}/${STRAND_SLUG}/`;
/** The intro's list of every brief, which a brief's *All briefs* link opens at. */
export const allBriefsPath = (p: WritingPaths): string => `${strandPath(p)}#briefs`;
/** `/writing/agentic-perspectives/<YYYY-MM-DD>/`: one brief. */
export const briefPath = (p: WritingPaths, id: string): string => `${strandPath(p)}${id}/`;
/** `/writing/feed.xml`. */
export const feedPath = (p: WritingPaths): string => `${p.base}/feed.xml`;

/** `/og/writing.png`: the list's share image. */
export const listImage = (p: WritingPaths): string => `${p.og}.png`;
/** `/og/writing-agentic-perspectives.png`: the intro's. */
export const strandImage = (p: WritingPaths): string => `${p.og}-${STRAND_SLUG}.png`;
/** `/og/writing-brief-<YYYY-MM-DD>.png`: a brief's. */
export const briefImage = (p: WritingPaths, id: string): string => `${p.og}-brief-${id}.png`;
