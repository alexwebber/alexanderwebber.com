// Adds the owner's headshot to the home page (spec 006 T056; FR-008, research.md R10, data-model.md
// *Photo*). The headshot enters the repo only through here, by scripts/lib/photo.ts, the race and
// chapter photos' pipeline: sharp applies the EXIF orientation, crops to the square asked for (in the
// upright source's pixels, before anything else), caps the long edge at 2,400 px and writes a fresh
// JPEG with no metadata at all (EXIF holds GPS; XMP, IPTC, ICC and comments go too), and the written
// file is checked again before page.yaml changes. scan-images re-checks it in the gate.
//
//   node scripts/add-home-photo.ts --source=<path outside the repo> --alt="..."
//     [--crop=<left>,<top>,<size>] [--replace]
//
// The photo is always data/home/headshot.jpg, and page.yaml gains `photo: { file, alt }` before its
// approval block, keeping the file's comments. The hero shows it in a square box (round by its CSS), so
// a photo that doesn't come out square is refused: pass --crop. It refuses a missing page.yaml, a
// source inside the repository (the original, with its metadata, must never be committed), a crop
// outside the upright source or not square, alt text that isn't one line of 1 to 160 characters, and
// a photo already there unless --replace is given (a fresh crop after the owner has seen one).
//
// It leaves `approved` as it was: the approval hash covers the photo's bytes and alt text
// (data-model.md *The approval hash*), so the text is refused until the owner approves it again and
// `node scripts/approve-story.ts --home` writes the new hash. Who and what the photo shows is his call
// at that approval; no script can judge it.
//
// Nothing it prints quotes the alt text: it is the page's text, published only once approved.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isMap, isScalar, parseDocument } from 'yaml';
import { DATA_DIR, PAGE_FILE } from '../src/home/text.ts';
import { isInside, parseCrop, PhotoError, readSource, stripPhoto, writeStripped, type SquareCrop } from './lib/photo.ts';
import { isMain } from './lib/walk.ts';

export { PhotoError };

/** The headshot's one name (data-model.md: `file` is a name in data/home/, headshot.jpg). */
export const HOME_PHOTO = 'headshot.jpg';
/** The alt text's budget (the schema's photo.alt). */
export const MAX_ALT = 160;

export interface AddHomePhoto {
  /** Repo root (holding data/). */
  root: string;
  /** The original photo, outside the repository. */
  source: string;
  /** The text alternative: what the photo shows (required, FR-008). */
  alt: string;
  /** The square to keep, in the upright source's pixels; needed unless the source is square. */
  crop?: SquareCrop;
  /** Replace a headshot already there (file and page.yaml entry). */
  replace?: boolean;
}

export interface AddedHomePhoto {
  /** Repo-relative path of the written photo. */
  file: string;
  width: number;
  height: number;
  /** The written file's size in bytes. */
  bytes: number;
}

export async function addHomePhoto(options: AddHomePhoto): Promise<AddedHomePhoto> {
  const alt = options.alt.trim();
  if (!alt) throw new PhotoError('alt text is required: it says what the photo shows (FR-008)');
  if (/[\r\n]/.test(alt) || [...alt].length > MAX_ALT) throw new PhotoError(`the alt text must be one line of at most ${MAX_ALT} characters`);
  const yamlFile = join(options.root, PAGE_FILE);
  if (!existsSync(yamlFile)) throw new PhotoError(`${PAGE_FILE} does not exist: the home page's text must be written first`);
  if (isInside(options.root, options.source)) {
    throw new PhotoError('the source is inside the repository: keep the original (with its metadata) outside it, and pass its path');
  }
  const file = `${DATA_DIR}/${HOME_PHOTO}`;
  const target = join(options.root, file);

  const doc = parseDocument(readFileSync(yamlFile, 'utf8'), { version: '1.2', schema: 'core' });
  if (doc.errors.length > 0 || !isMap(doc.contents)) throw new PhotoError(`${PAGE_FILE} is not valid YAML`);
  if (!options.replace) {
    if (doc.has('photo')) throw new PhotoError(`${PAGE_FILE} already has a photo: pass --replace to replace it`);
    if (existsSync(target)) throw new PhotoError(`${file} already exists: pass --replace to replace it`);
  }

  const stripped = await stripPhoto(readSource(options.source), 'jpeg', options.crop);
  if (stripped.width !== stripped.height) {
    throw new PhotoError(`the photo comes out ${stripped.width}x${stripped.height}: the hero shows it square, so pass --crop=<left>,<top>,<size>`);
  }
  await writeStripped(target, stripped, file);

  const entry = doc.createNode({ file: HOME_PHOTO, alt });
  if (doc.has('photo')) {
    doc.set('photo', entry);
  } else {
    // The photo goes before the approval block, where the schema's field order puts it.
    const items = doc.contents.items;
    const at = items.findIndex((pair) => isScalar(pair.key) && pair.key.value === 'approved');
    items.splice(at === -1 ? items.length : at, 0, doc.createPair('photo', entry));
  }
  writeFileSync(yamlFile, doc.toString({ lineWidth: 0 }));
  return { file, width: stripped.width, height: stripped.height, bytes: stripped.data.length };
}

const USAGE = 'usage: node scripts/add-home-photo.ts --source=<path outside the repo> --alt="..." [--crop=<left>,<top>,<size>] [--replace]';

/** The command line: returns the exit code. Everything it prints goes through here, and none of it quotes the alt text. */
export async function main(args: string[], root: string): Promise<number> {
  const arg = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const [source, alt, crop] = [arg('source'), arg('alt'), arg('crop')];
  if (!source || alt === undefined) {
    console.error(USAGE);
    return 2;
  }
  try {
    const square = crop === undefined ? undefined : parseCrop(crop);
    const added = await addHomePhoto({ root, source, alt, ...(square ? { crop: square } : {}), replace: args.includes('--replace') });
    const how = square ? `cropped to the ${square.size} px square at ${square.left},${square.top}, ` : '';
    console.log(
      `add-home-photo: wrote ${added.file} (${added.width}x${added.height}, ${how}${added.bytes} bytes, no metadata) and set photo in ${PAGE_FILE}; the home text now needs the owner's fresh approval (node scripts/approve-story.ts --home): its hash covers the photo's bytes and alt text`,
    );
    return 0;
  } catch (error) {
    console.error(`error: ${(error as Error).message}`);
    return 1;
  }
}

if (isMain(import.meta.url)) process.exit(await main(process.argv.slice(2), resolve(import.meta.dirname, '..')));
