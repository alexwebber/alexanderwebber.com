// Writes the home page preview's made-up data (spec 006 T027, T034, T038; contracts/routes.md
// *Previews*): per state, under tests/fixtures/home-preview/data/<state>/data/,
// - running/: a made-up focus race, campaign, runs and refresh record (JsonFileStore expects
//   <root>/data/running/), in the shapes Running's own previews use (fundraising-preview);
// - home/page.yaml: made-up home text approved with the real hash (homeSha256), as approve-story --home
//   writes it, and in the photo states home/headshot.jpg: a generated gradient, never a photo of
//   anyone, drawn with planted GPS and device EXIF and written through scripts/lib/photo.ts (the
//   pipeline add-home-photo will use), so the preview proves the metadata is stripped.
// The CV comes from tests/fixtures/cv-preview/ and Writing from tests/fixtures/writing-preview/first/
// (store.ts), both made-up trees imported or written through their sections' real tools.
//
// None of it is real: every word is lorem-style text from a fixed seed, and the races, charity, totals,
// runs and dates are made up. Each state draws its words from a seed of its own (STATES' `seed`), so
// adding a state changes no other state's files or hashes. One pinned "today" (store.ts) serves every
// state, so the race-day states put their made-up races on or before it. Deterministic; the output is
// committed, with \n line endings (.gitattributes).
//
//   node tests/fixtures/home-preview/generate.ts [--out=<folder>]
//
// --out writes the states somewhere else (tests/unit/home/preview.test.ts compares that with the
// committed files, so the test proves determinism without rewriting them).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { stringify } from 'yaml';
import { stripPhoto, writeStripped } from '../../../scripts/lib/photo.ts';
import { lorem } from '../../helpers/journey.ts';
import type { HomeList } from '../../../src/home/text.ts';
import { approved, type UnapprovedHomeText } from '../../helpers/home.ts';
import { run } from '../../helpers/temp-repo.ts';
import { PREVIEW_STATES, PREVIEW_TODAY, type PreviewState } from './store.ts';

const ROOT = resolve(process.argv.find((a) => a.startsWith('--out='))?.slice('--out='.length) ?? resolve(import.meta.dirname, 'data'));
rmSync(ROOT, { recursive: true, force: true });

// --- Running ---------------------------------------------------------------------------------------

const FRESH_SUCCESS = '2026-11-10T09:12:00Z'; // the morning of PREVIEW_TODAY
const OLD_SUCCESS = '2026-11-08T09:12:00Z'; // two days before: past the 12-hour threshold
const FRESH_READ = '2026-11-10T09:17:03Z';
const OLD_READ = '2026-11-08T09:17:03Z';

interface Race {
  id: string;
  name: string;
  date: string;
  /** A recorded official time: written to races/<id>/race.yaml, with result_ref pointing at it. */
  result?: string;
}

const SEASIDE: Race = { id: 'seaside-2027', name: 'Seaside Marathon', date: '2027-04-04' };
/** On PREVIEW_TODAY. */
const AUTUMN: Race = { id: 'autumn-2026', name: 'Autumn Marathon', date: PREVIEW_TODAY };
/** Three weeks before PREVIEW_TODAY, without a result, then with one. */
const RIVERSIDE: Race = { id: 'riverside-2026', name: 'Riverside Marathon', date: '2026-10-18' };
const RIVERSIDE_RUN: Race = { ...RIVERSIDE, result: '3:18:42' };

interface Campaign {
  raised: number;
  target: number;
  supporters: number;
  finished?: boolean;
  lastRead?: string;
}

interface RunningState {
  focus: Race;
  campaign?: Campaign;
  runs: boolean;
  lastSuccess?: string;
}

const OPEN: Campaign = { raised: 1250, target: 2000, supporters: 37 };
const EVERYTHING: RunningState = { focus: SEASIDE, campaign: OPEN, runs: true, lastSuccess: FRESH_SUCCESS };

/** Made-up runs before PREVIEW_TODAY: the latest is the day before. */
const RUNS = [
  run('2026-11-09-kq3d', { distance_m: 16200, moving_s: 5054, elapsed_s: 5110, avg_pace_s_per_km: 312, title: 'Run · 16.2 km' }),
  run('2026-11-07-p2rt', { distance_m: 8000, moving_s: 2400, elapsed_s: 2430, avg_pace_s_per_km: 300, title: 'Run · 8.0 km' }),
  run('2026-11-04-m7ax', { distance_m: 10500, moving_s: 3203, elapsed_s: 3240, avg_pace_s_per_km: 305, title: 'Run · 10.5 km' }),
];

function writeRunning(state: PreviewState, { focus, campaign, runs, lastSuccess }: RunningState): void {
  const write = (path: string, content: string) => writeFile(join(ROOT, state, 'data/running', path), content);
  write('owner/section.yaml', `focus_race: { race_id: ${focus.id}, build_start: 2026-09-05, charity: { name: Example hospice } }\n`);
  write(
    'owner/upcoming-races.yaml',
    `- { id: ${focus.id}, name: ${focus.name}, date: ${focus.date}, distance: marathon, target_time: "3:20:00"${focus.result ? `, result_ref: ${focus.id}` : ''} }\n`,
  );
  if (focus.result) write(`owner/races/${focus.id}/race.yaml`, `slug: ${focus.id}\nname: ${focus.name}\ndate: ${focus.date}\ndistance: marathon\nofficial_time: "${focus.result}"\n`);
  if (campaign) {
    const lines = [`- id: ${focus.id}`, `  race_id: ${focus.id}`, '  charity:', '    name: Example hospice', '    url: https://example.org/', `  page_url: https://www.justgiving.com/page/example-${focus.id}`];
    if (campaign.finished) lines.push('  finished: true');
    write('owner/campaigns.yaml', `${lines.join('\n')}\n`);
    const point = (date: string, pounds: number, supporters: number) => ({ date, raised_pence: pounds * 100, target_pence: campaign.target * 100, supporters });
    const lastRead = campaign.lastRead ?? FRESH_READ;
    const points = [point('2026-10-12', 0, 0), point('2026-10-20', Math.round(campaign.raised / 2), Math.round(campaign.supporters / 2)), point(lastRead.slice(0, 10), campaign.raised, campaign.supporters)];
    write(`published/fundraising/${focus.id}.json`, `${JSON.stringify({ schema_version: 1, campaign_id: focus.id, last_read_at: lastRead, points })}\n`);
  }
  if (runs) for (const r of RUNS) write(`published/runs/2026/${String(r.id)}.json`, `${JSON.stringify(r)}\n`);
  if (lastSuccess) {
    write('published/state/refresh.json', `${JSON.stringify({ schema_version: 1, generated_at: lastSuccess, sources: { intervals: { last_data_change_at: lastSuccess, last_success_at_build: lastSuccess } } })}\n`);
  }
}

// --- The home text ---------------------------------------------------------------------------------

interface TextOptions {
  /** The seed this state's words start from. */
  seed: number;
  /** The race item's end condition: the focus race's date. */
  raceDate: string;
  /** Every field near its limit, five items a list, and one long unbroken word (320 px). */
  long?: boolean;
  photo?: boolean;
}

/** Words from `seed` cut back to whole words within `max` characters. */
function fit(seed: number, words: number, max: number): string {
  const text = lorem(seed, words);
  if (text.length <= max) return text;
  return text.slice(0, max + 1).replace(/\s+\S*$/, '');
}

const PHOTO_FILE = 'headshot.jpg';
const PHOTO_ALT = 'A made-up picture: a gradient from teal to grey with a pale circle in the middle';

/** A list's items: the schema allows 1 to 5, which the type spells as tuples. */
type Items = HomeList['items'];

function homeText({ seed, raceDate, long = false, photo = false }: TextOptions): UnapprovedHomeText {
  let s = seed;
  const next = (words: number, max: number) => fit(s++, long ? words * 4 : words, max);
  const sentence = (words: number) => `${next(words, 139)}.`;
  const items = (count: number) => (long ? 5 : count);
  const LONG_WORD = 'Exercitationullamcolaborisnisialiquipexeacommodo';
  const building = Array.from({ length: items(2) }, (_, i) => ({
    id: ['site', 'factory', 'tools', 'notes', 'garden'][i]!,
    text: long && i === 1 ? `${LONG_WORD} ${next(10, 80).toLowerCase()}.` : sentence(7),
    ...(i === 0 ? { link: '/running/' } : {}),
  }));
  const comingExtra = Array.from({ length: items(2) - 2 }, (_, i) => ({ id: `later-${i + 1}`, text: sentence(8) }));
  return {
    title: next(4, 60),
    description: `${next(12, 159)}.`,
    share_alt: `${next(9, 159)}.`,
    hero: { cv_label: 'Read my CV', linkedin_label: 'LinkedIn' },
    running: { heading: next(2, 40), link_label: next(3, 40) },
    writing: { heading: next(2, 40), link_label: next(3, 40) },
    building: { title: next(3, 40), items: building as Items },
    coming: {
      title: next(2, 40),
      items: [
        { id: 'writing', text: sentence(6), until: 'writing-live' },
        { id: 'race', text: sentence(6), until: raceDate },
        ...comingExtra,
      ] as Items,
    },
    ...(photo ? { photo: { file: PHOTO_FILE, alt: PHOTO_ALT } } : {}),
  };
}

/** Draws the headshot stand-in (a gradient with a pale circle, planted GPS and device EXIF), strips it and writes it. */
async function writePhoto(target: string): Promise<Uint8Array> {
  const size = 900;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="#0f6b6b"/><stop offset="1" stop-color="#cfd5dd"/></linearGradient></defs><rect width="${size}" height="${size}" fill="url(#g)"/><circle cx="${size / 2}" cy="${size / 2}" r="${size / 4}" fill="#f6f7f9" opacity="0.7"/></svg>`;
  const source = await sharp(Buffer.from(svg))
    .withExif({ IFD0: { Make: 'ExamplePhone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '0/1 18/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '0/1 36/1 0/1' } })
    .jpeg({ quality: 80 })
    .toBuffer();
  const stripped = await stripPhoto(source, 'jpeg');
  mkdirSync(dirname(target), { recursive: true });
  await writeStripped(target, stripped, PHOTO_FILE);
  return stripped.data;
}

async function writeHome(state: PreviewState, options: TextOptions): Promise<void> {
  const dir = join(ROOT, state, 'data/home');
  const text = homeText(options);
  const photoBytes = options.photo ? await writePhoto(join(dir, PHOTO_FILE)) : undefined;
  writeFile(join(dir, 'page.yaml'), stringify(approved(text, '2026-11-01', photoBytes), { lineWidth: 0 }));
}

function writeFile(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

// --- The states ------------------------------------------------------------------------------------

interface State {
  seed: number;
  /** Undefined: no data/running/ at all. */
  running?: RunningState;
  long?: boolean;
  photo?: boolean;
}

const STATES: Record<PreviewState, State> = {
  // Phase 3: the hero.
  typical: { seed: 1001, running: EVERYTHING, photo: true },
  'no-photo': { seed: 2001, running: EVERYTHING },
  'no-linkedin': { seed: 3001, running: EVERYTHING, photo: true },
  long: { seed: 4001, running: EVERYTHING, long: true, photo: true },
  // Phase 4: Running's door.
  'no-fundraising': { seed: 5001, running: { focus: SEASIDE, runs: true, lastSuccess: FRESH_SUCCESS } },
  'no-runs': { seed: 6001, running: { focus: SEASIDE, campaign: OPEN, runs: false, lastSuccess: FRESH_SUCCESS } },
  'no-running': { seed: 7001 },
  stale: { seed: 8001, running: { ...EVERYTHING, lastSuccess: OLD_SUCCESS } },
  'stale-figures': { seed: 9001, running: { ...EVERYTHING, campaign: { ...OPEN, lastRead: OLD_READ } } },
  'race-day': { seed: 10001, running: { ...EVERYTHING, focus: AUTUMN } },
  'after-race': { seed: 11001, running: { ...EVERYTHING, focus: RIVERSIDE, campaign: { raised: 1800, target: 2000, supporters: 44 } } },
  // Its reads stopped four days ago, far past the 12-hour threshold, and it is never stale.
  finished: { seed: 12001, running: { ...EVERYTHING, focus: RIVERSIDE_RUN, campaign: { raised: 2340, target: 2000, supporters: 52, finished: true, lastRead: '2026-11-06T08:17:03Z' } } },
  exceeded: { seed: 13001, running: { ...EVERYTHING, campaign: { raised: 2340, target: 2000, supporters: 52 } } },
  // Phase 5: Writing.
  'writing-live': { seed: 14001, running: EVERYTHING },
  'writing-not-live': { seed: 15001, running: EVERYTHING },
};

for (const state of PREVIEW_STATES) {
  const { seed, running, long, photo } = STATES[state];
  if (running) writeRunning(state, running);
  await writeHome(state, { seed, raceDate: (running?.focus ?? SEASIDE).date, ...(long ? { long } : {}), ...(photo ? { photo } : {}) });
  console.log(`home-preview: ${state}`);
}
