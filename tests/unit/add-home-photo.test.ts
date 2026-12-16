// add-home-photo (spec 006 T056; FR-008, research.md R10, data-model.md *Photo*): a made-up photo with
// GPS and device EXIF and an orientation flag comes out upright, cropped to the square asked for (in the
// upright image's pixels), capped at 2,400 px and with no metadata, as data/home/headshot.jpg, and
// page.yaml gains `photo: { file, alt }` before its approval block, comments kept; the text then needs
// the owner's fresh approval. Each refused case writes nothing, and nothing printed quotes the alt text.
// The images are generated here from fixed values (a gradient with one planted red square), never a
// photo of anyone, and every word is made up.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { addHomePhoto, HOME_PHOTO, main, PhotoError } from '../../scripts/add-home-photo.ts';
import { approveHome } from '../../scripts/approve-story.ts';
import { parseCrop } from '../../scripts/lib/photo.ts';
import { metadataKinds } from '../../scripts/scan-images.ts';
import { changedSinceApproval, DATA_DIR, PAGE_FILE, readHomeText } from '../../src/home/text.ts';
import { madeUpHomeText, writeHome } from '../helpers/home.ts';
import { tempRepo, type TempRepo } from '../helpers/temp-repo.ts';

// sharp's cache keeps files open on Windows, so the temporary folders couldn't be removed.
sharp.cache(false);

let repo: TempRepo;
let outside: string | undefined;
afterEach(() => {
  repo?.cleanup();
  if (outside) rmSync(outside, { recursive: true, force: true });
  outside = undefined;
  vi.restoreAllMocks();
});

const ALT = 'Quuxalt sentinel headshot';
const PHOTO = `${DATA_DIR}/${HOME_PHOTO}`;
/** The upright made-up photo: 1800 x 2400, a red square planted at RED. */
const [WIDTH, HEIGHT] = [1800, 2400];
const RED = { left: 300, top: 500, size: 600 };

/**
 * A portrait gradient with a red square at RED, stored on its side (2400 x 1800) with orientation 6
 * (rotate 90° to show it), GPS and a device in its EXIF, as a phone writes one.
 */
async function phonePhoto(path: string): Promise<void> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="#0f6b6b"/><stop offset="1" stop-color="#cfd5dd"/></linearGradient></defs><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#g)"/><rect x="${RED.left}" y="${RED.top}" width="${RED.size}" height="${RED.size}" fill="#d01010"/></svg>`;
  const upright = await sharp(Buffer.from(svg)).png().toBuffer();
  await sharp(upright)
    .rotate(-90)
    .withExif({
      IFD0: { Make: 'ExamplePhone', Model: 'Example 1' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '0/1 18/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '0/1 36/1 0/1' },
    })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toFile(path);
}

/** A temporary repo with approved made-up home text (a comment at its top), and the photo outside it. */
async function setUp(): Promise<string> {
  repo = tempRepo();
  writeHome(repo.root, madeUpHomeText());
  const path = join(repo.root, PAGE_FILE);
  writeFileSync(path, `# Made-up home text, kept as a comment.\n${readFileSync(path, 'utf8')}`);
  outside = mkdtempSync(join(tmpdir(), 'aw-home-photo-src-'));
  const source = join(outside, 'IMG_0042.JPG');
  await phonePhoto(source);
  return source;
}

/** A plain photo outside the repo (no orientation), for the size and shape cases. */
async function plainPhoto(name: string, width: number, height: number): Promise<string> {
  const path = join(outside!, name);
  await sharp({ create: { width, height, channels: 3, background: '#2050a0' } }).jpeg().toFile(path);
  return path;
}

/** The mean red and green of an image: the planted square reads about (208, 16). */
async function meanRedGreen(path: string): Promise<[number, number]> {
  const { channels } = await sharp(readFileSync(path)).stats();
  return [channels[0]!.mean, channels[1]!.mean];
}

const homeFiles = () => readdirSync(join(repo.root, DATA_DIR)).sort();
const issues = () => readHomeText(repo.root).issues.map((i) => [i.file, i.entry, i.field, i.message]);

describe('parseCrop', () => {
  it('reads <left>,<top>,<size>, or a square given as width and height', () => {
    expect(parseCrop('260,340,1300')).toEqual({ left: 260, top: 340, size: 1300 });
    expect(parseCrop(' 0, 0 ,5')).toEqual({ left: 0, top: 0, size: 5 });
    expect(parseCrop('1,2,30,30')).toEqual({ left: 1, top: 2, size: 30 });
  });

  it('refuses a rectangle, a malformed value and an empty square', () => {
    expect(() => parseCrop('0,0,30,40')).toThrow(/30x40, not square/);
    for (const bad of ['', '1,2', '1,2,3,4,5', '-1,0,10', '1.5,0,10', 'a,b,c', '0,0,10px']) expect(() => parseCrop(bad)).toThrow(/<left>,<top>,<size>/);
    expect(() => parseCrop('0,0,0')).toThrow(/at least 1 px/);
    expect(() => parseCrop('0,0,30,40')).toThrow(PhotoError);
  });
});

describe('add-home-photo', () => {
  it('crops the upright image, strips all metadata and sets the photo in page.yaml, comments kept', async () => {
    const source = await setUp();
    expect(await metadataKinds(source)).toContain('EXIF');
    expect((await sharp(readFileSync(source)).metadata()).autoOrient).toEqual({ width: WIDTH, height: HEIGHT });
    const before = parse(readFileSync(join(repo.root, PAGE_FILE), 'utf8'));

    const added = await addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED });
    const out = join(repo.root, PHOTO);
    expect(added).toEqual({ file: PHOTO, width: RED.size, height: RED.size, bytes: readFileSync(out).length });
    const meta = await sharp(readFileSync(out)).metadata();
    expect([meta.format, meta.width, meta.height, meta.orientation, meta.exif, meta.xmp, meta.iptc, meta.icc, meta.comments]).toEqual(['jpeg', 600, 600, undefined, undefined, undefined, undefined, undefined, undefined]);
    expect(await metadataKinds(out)).toEqual([]);
    // The crop is the planted square, so the orientation was applied before it.
    const [red, green] = await meanRedGreen(out);
    expect(red).toBeGreaterThan(190);
    expect(green).toBeLessThan(40);

    const text = readFileSync(join(repo.root, PAGE_FILE), 'utf8');
    expect(text.startsWith('# Made-up home text, kept as a comment.\n')).toBe(true);
    const written = parse(text);
    expect(written.photo).toEqual({ file: HOME_PHOTO, alt: ALT });
    expect(Object.keys(written).slice(-2)).toEqual(['photo', 'approved']);
    // Everything else, the approval included, is as it was.
    expect({ ...written, photo: undefined }).toEqual({ ...before, photo: undefined });
    expect(homeFiles()).toEqual([HOME_PHOTO, 'page.yaml']);
  });

  it('crops elsewhere in the upright image, not the stored one', async () => {
    const source = await setUp();
    await addHomePhoto({ root: repo.root, source, alt: ALT, crop: { left: 1000, top: 1500, size: 600 } });
    const [red, green] = await meanRedGreen(join(repo.root, PHOTO));
    expect(green).toBeGreaterThan(100);
    expect(red).toBeLessThan(220);
  });

  it('caps a large crop at 2,400 px, and takes a square photo without a crop', async () => {
    await setUp();
    const big = await plainPhoto('big.jpg', 2700, 2800);
    expect(await addHomePhoto({ root: repo.root, source: big, alt: ALT, crop: { left: 50, top: 100, size: 2600 } })).toMatchObject({ width: 2400, height: 2400 });
    const square = await plainPhoto('square.png', 900, 900);
    expect(await addHomePhoto({ root: repo.root, source: square, alt: ALT, replace: true })).toMatchObject({ width: 900, height: 900 });
    expect((await sharp(readFileSync(join(repo.root, PHOTO))).metadata()).format).toBe('jpeg');
  });

  it('leaves the text needing a fresh approval: its hash covers the photo and alt text (FR-008)', async () => {
    const source = await setUp();
    expect(issues()).toEqual([]);
    await addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED });
    const date = parse(readFileSync(join(repo.root, PAGE_FILE), 'utf8')).approved.date;
    expect(issues()).toEqual([[PAGE_FILE, '', '', changedSinceApproval(date)]]);
    approveHome({ root: repo.root, date: '2026-12-01' });
    expect(issues()).toEqual([]);
    expect(readHomeText(repo.root).text?.photo).toEqual({ file: HOME_PHOTO, alt: ALT });
  });

  it('replaces the photo and its entry with --replace (a fresh crop)', async () => {
    const source = await setUp();
    await addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED });
    const first = readFileSync(join(repo.root, PHOTO));
    await addHomePhoto({ root: repo.root, source, alt: `${ALT} again`, crop: { left: 200, top: 400, size: 800 }, replace: true });
    expect(readFileSync(join(repo.root, PHOTO)).equals(first)).toBe(false);
    const text = readFileSync(join(repo.root, PAGE_FILE), 'utf8');
    expect(text.match(/^photo:/gm)).toHaveLength(1);
    expect(parse(text).photo).toEqual({ file: HOME_PHOTO, alt: `${ALT} again` });
    expect(Object.keys(parse(text)).slice(-2)).toEqual(['photo', 'approved']);
    expect(homeFiles()).toEqual([HOME_PHOTO, 'page.yaml']);
  });

  describe('refuses, writing nothing', () => {
    const refused = async (options: Partial<Parameters<typeof addHomePhoto>[0]>, message: RegExp) => {
      const source = await setUp();
      const [before, files] = [readFileSync(join(repo.root, PAGE_FILE), 'utf8'), homeFiles()];
      await expect(addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED, ...options })).rejects.toThrow(message);
      await expect(addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED, ...options })).rejects.toThrow(PhotoError);
      expect(readFileSync(join(repo.root, PAGE_FILE), 'utf8')).toBe(before);
      expect(homeFiles()).toEqual(files);
    };

    it('missing, blank, multi-line or over-long alt text', async () => {
      await refused({ alt: '' }, /alt text is required/);
      await refused({ alt: '   ' }, /alt text is required/);
      await refused({ alt: `${ALT}\nmore` }, /one line of at most 160/);
      await refused({ alt: 'x'.repeat(161) }, /one line of at most 160/);
    });

    it('a crop outside the upright source (the stored one is 2400 x 1800)', async () => {
      await refused({ crop: { left: 1300, top: 0, size: 600 } }, /falls outside the 1800x2400 upright source/);
      await refused({ crop: { left: 0, top: 1900, size: 600 } }, /falls outside/);
      await refused({ crop: { left: 0, top: 0, size: 1801 } }, /falls outside/);
    });

    it('a photo that comes out not square: no crop given', async () => {
      await refused({ crop: undefined }, /comes out 1800x2400: the hero shows it square, so pass --crop/);
    });

    it('a photo already there, unless --replace', async () => {
      const source = await setUp();
      await addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED });
      const before = readFileSync(join(repo.root, PAGE_FILE), 'utf8');
      const bytes = readFileSync(join(repo.root, PHOTO));
      await expect(addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED })).rejects.toThrow(/already has a photo: pass --replace/);
      expect(readFileSync(join(repo.root, PAGE_FILE), 'utf8')).toBe(before);
      expect(readFileSync(join(repo.root, PHOTO)).equals(bytes)).toBe(true);
    });

    it('a stray headshot.jpg that page.yaml does not name, unless --replace', async () => {
      const source = await setUp();
      writeFileSync(join(repo.root, PHOTO), new Uint8Array([1, 2, 3]));
      await expect(addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED })).rejects.toThrow(/data\/home\/headshot\.jpg already exists/);
      expect(parse(readFileSync(join(repo.root, PAGE_FILE), 'utf8')).photo).toBeUndefined();
    });

    it('no page.yaml: the text comes first', async () => {
      const source = await setUp();
      rmSync(join(repo.root, PAGE_FILE));
      await expect(addHomePhoto({ root: repo.root, source, alt: ALT, crop: RED })).rejects.toThrow(/data\/home\/page\.yaml does not exist/);
      expect(homeFiles()).toEqual([]);
    });

    it('a source inside the repository: the original keeps its metadata', async () => {
      await setUp();
      repo.write('photo-src/.keep', '');
      const inside = join(repo.root, 'photo-src', 'IMG_0043.JPG');
      await phonePhoto(inside);
      const before = readFileSync(join(repo.root, PAGE_FILE), 'utf8');
      await expect(addHomePhoto({ root: repo.root, source: inside, alt: ALT, crop: RED })).rejects.toThrow(/inside the repository/);
      if (process.platform === 'win32') await expect(addHomePhoto({ root: repo.root, source: inside.toUpperCase(), alt: ALT, crop: RED })).rejects.toThrow(/inside the repository/);
      expect(readFileSync(join(repo.root, PAGE_FILE), 'utf8')).toBe(before);
      expect(homeFiles()).toEqual(['page.yaml']);
    });
  });

  it('prints one line naming the file, its size and the fresh approval, and never the alt text', async () => {
    const source = await setUp();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const args = [`--source=${source}`, `--alt=${ALT}`, '--crop=300,500,600'];
    expect(await main(args, repo.root)).toBe(0);
    const bytes = readFileSync(join(repo.root, PHOTO)).length;
    expect(log.mock.calls).toEqual([
      [
        `add-home-photo: wrote ${PHOTO} (600x600, cropped to the 600 px square at 300,500, ${bytes} bytes, no metadata) and set photo in ${PAGE_FILE}; the home text now needs the owner's fresh approval (node scripts/approve-story.ts --home): its hash covers the photo's bytes and alt text`,
      ],
    ]);
    expect(await main([...args, '--replace'], repo.root)).toBe(0);
    // Refusals: a photo already there, a malformed crop, a rectangle, a source inside the repo, a missing source; then usage.
    expect(await main(args, repo.root)).toBe(1);
    expect(await main([`--source=${source}`, `--alt=${ALT}`, '--crop=300,500', '--replace'], repo.root)).toBe(1);
    expect(await main([`--source=${source}`, `--alt=${ALT}`, '--crop=0,0,600,700', '--replace'], repo.root)).toBe(1);
    expect(await main([`--source=${join(repo.root, PHOTO)}`, `--alt=${ALT}`, '--crop=0,0,10', '--replace'], repo.root)).toBe(1);
    expect(await main([`--source=${join(outside!, 'none.jpg')}`, `--alt=${ALT}`, '--crop=0,0,10', '--replace'], repo.root)).toBe(1);
    expect(await main([`--alt=${ALT}`], repo.root)).toBe(2);
    expect(await main([`--source=${source}`], repo.root)).toBe(2);
    expect(error.mock.calls).toHaveLength(7);
    expect(JSON.stringify([log.mock.calls, error.mock.calls])).not.toMatch(/quux/i);
  });
});
