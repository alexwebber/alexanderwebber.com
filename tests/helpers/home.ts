// Made-up home page text for tests and drills (spec 006; contracts/home-text.md's example). Never real
// words: slices 1 and 2 use made-up text only. `writeHome` plants an approved data/home/page.yaml (and
// its photo) in a test root, approved over homeSha256 as approve-story --home would.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { homeSha256, PAGE_FILE, type HomeText } from '../../src/home/text.ts';

export type UnapprovedHomeText = Omit<HomeText, 'approved'>;

/** The contract's made-up example: every field but the photo; `word` is put into every text field when given. */
export function madeUpHomeText(word = ''): UnapprovedHomeText {
  const w = word ? ` ${word}` : '';
  return {
    title: `Alexander Webber: lorem ipsum${w}`,
    description: `Lorem ipsum dolor sit amet, consectetur adipiscing${w}.`,
    share_alt: `Alexander Webber: lorem ipsum dolor${w}.`,
    hero: { cv_label: `Read my CV${w}`, linkedin_label: `LinkedIn${w}` },
    running: { heading: `Lorem${w}`, link_label: `Lorem ipsum dolor${w}` },
    writing: { heading: `Ipsum${w}`, link_label: `Dolor sit amet${w}` },
    building: {
      title: `Lorem ipsum${w}`,
      items: [
        { id: 'site', text: `Lorem ipsum dolor sit amet${w}.`, link: '/running/' },
        { id: 'factory', text: `Consectetur adipiscing elit${w}.` },
      ],
    },
    coming: {
      title: `Dolor sit${w}`,
      items: [
        { id: 'writing', text: `Sed do eiusmod tempor${w}.`, until: 'writing-live' },
        { id: 'race', text: `Incididunt ut labore, 4 April 2027${w}.`, until: '2027-04-04' },
      ],
    },
  };
}

/** A made-up photo's bytes (not a real JPEG: nothing in slice 1 decodes it). */
export const MADE_UP_PHOTO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

/** The text with its approval, as approve-story --home writes it. */
export function approved(text: UnapprovedHomeText, date = '2026-12-20', photoBytes?: Uint8Array): HomeText {
  return { ...text, approved: { date, sha256: homeSha256(text, photoBytes) } };
}

/**
 * Replaces data/home/ under `root` with page.yaml (approved unless the text already has `approved`), and
 * the photo's bytes when it names one. The folder is emptied first: a scratch copy of the real site holds
 * the real headshot, which the loader refuses once the made-up text no longer names it.
 */
export function writeHome(root: string, text: UnapprovedHomeText | HomeText, photoBytes: Uint8Array = MADE_UP_PHOTO): void {
  const withPhoto = text.photo ? photoBytes : undefined;
  const full = 'approved' in text && text.approved ? (text as HomeText) : approved(text, undefined, withPhoto);
  const file = join(root, PAGE_FILE);
  rmSync(dirname(file), { recursive: true, force: true });
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, stringify(full, { lineWidth: 0 }));
  if (text.photo) writeFileSync(join(dirname(file), text.photo.file), photoBytes);
}
