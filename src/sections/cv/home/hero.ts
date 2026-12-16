// What the CV publishes for the home page's hero (spec 006 T024; contracts/section-entries.md;
// data-model.md *Hero view*): the name, headline, the pitch's paragraphs, the LinkedIn address and the
// listed switch, read through loadCv(), so every approval and the CV's own rules have held before the
// home page sees a word, and the hero's headline and pitch are the CV page's by construction (SC-004).
// Undefined when there's no CV; throws as CvStore does (an unapproved item stops the build).
import { loadCv } from '../data/cv.ts';
import { CvStore } from '../data/store/index.ts';

export interface HomeHero {
  name: string;
  headline: string;
  /** The pitch block's paragraphs, unchanged. */
  pitch: string[];
  linkedin?: string;
  listed: boolean;
}

/** The hero's words from the approved CV under the repo root, or `store`'s (previews and tests). */
export function homeHero(store: CvStore = new CvStore()): HomeHero | undefined {
  const cv = loadCv(store);
  if (!cv) return undefined;
  const { name, headline, linkedin, listed } = cv.page;
  return { name, headline, pitch: [...cv.pitch.paragraphs], ...(linkedin ? { linkedin } : {}), listed };
}
