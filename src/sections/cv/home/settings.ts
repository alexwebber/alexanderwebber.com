// What the CV publishes for the home page's build hook (spec 006; contracts/section-entries.md): the
// listed switch, read from files while the config loads (cvSettings, src/sections/cv/unlisted.ts), and
// the share image's words (the name and the headline, research.md R9), so the home integration can
// check them for private terms without importing the CV's internals (the boundary rule, T001).
// Slice 2's hero.ts (T024) gives the home page the CV's approved text through loadCv().
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { cvSettings } from '../unlisted.ts';

export interface CvHomeSettings {
  /** data/cv/page.yaml exists. */
  exists: boolean;
  /** Page.listed is true; false with no CV or an unreadable page (unlisted is the safe side). */
  listed: boolean;
  /** The share image's words, as written in page.yaml (the CV's own build hook checks their approval). */
  shareText: { field: 'name' | 'headline'; value: string }[];
}

export function cvHomeSettings(root: string = process.cwd()): CvHomeSettings {
  const { exists, listed } = cvSettings(root);
  if (!exists) return { exists, listed, shareText: [] };
  let page: Record<string, unknown> | null = null;
  try {
    page = parse(readFileSync(join(root, 'data/cv/page.yaml'), 'utf8')) as Record<string, unknown> | null;
  } catch {
    page = null;
  }
  const shareText = (['name', 'headline'] as const).flatMap((field) => (typeof page?.[field] === 'string' ? [{ field, value: page[field] as string }] : []));
  return { exists, listed, shareText };
}
