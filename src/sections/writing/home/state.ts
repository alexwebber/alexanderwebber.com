// What Writing publishes for the home page (spec 006 T036; contracts/section-entries.md; data-model.md
// *Writing state*): whether Writing is live, where it is, and its approved one-line description, held
// here as the one copy the home page's door and the stub read (FR-013, FR-025).
//
// Live once data/writing/section.yaml exists and Writing's store accepts at least one brief. The store
// refuses the whole of Writing while any rule fails, a take still `by: agent` among them, so such a
// brief never counts: the home page shows no door and no link, and Writing's own build hook stops the
// build with the reason (src/sections/writing/integration.ts).
import { DataValidationError } from '../../../shared/storage/index.ts';
import { writingExists } from '../data/store/files.ts';
import { WritingStore } from '../data/store/index.ts';

/** Approved by the owner on 8 Dec 2026 (spec 005, T089). */
export const WRITING_LINE = 'Agentic Perspectives, a weekly brief on where agentic software engineering is heading.';

export interface WritingHome {
  live: boolean;
  href: '/writing/';
  line: string;
}

/** Writing's state under `root` (the repository, or a preview's or test's folder holding data/writing/). */
export function writingHome(root: string = process.cwd(), schemaRoot: string = root): WritingHome {
  return { live: isLive(root, schemaRoot), href: '/writing/', line: WRITING_LINE };
}

function isLive(root: string, schemaRoot: string): boolean {
  if (!writingExists(root)) return false;
  try {
    return (new WritingStore(root, schemaRoot).load()?.briefs.length ?? 0) > 0;
  } catch (error) {
    if (error instanceof DataValidationError) return false;
    throw error;
  }
}
