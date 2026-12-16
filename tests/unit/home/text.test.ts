// The home text's loader (spec 006 T015; contracts/home-text.md *Loading and refusal*): every refused
// case planted alone, each message naming file, entry and field; and the sentinel test: a made-up word
// in every text field that no message may contain (FR-016, the privacy-pipelines tips).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { canonicalJson, sha256Hex } from '../../../src/shared/format/canonical-json.ts';
import { DataValidationError, formatIssue } from '../../../src/shared/storage/index.ts';
import { homeSha256, loadHomeText, PAGE_FILE, readHomeText, type HomeText } from '../../../src/home/text.ts';
import { approved, MADE_UP_PHOTO, madeUpHomeText, writeHome } from '../../helpers/home.ts';
import { tempRepo, type TempRepo } from '../../helpers/temp-repo.ts';

let repo: TempRepo;
afterEach(() => repo?.cleanup());

const SENTINEL = 'Quorblex';
const messages = (root: string) => readHomeText(root).issues.map(formatIssue);
const readPage = (root: string) => parse(readFileSync(join(root, PAGE_FILE), 'utf8')) as HomeText;
const writePage = (root: string, value: unknown) => writeFileSync(join(root, PAGE_FILE), stringify(value, { lineWidth: 0 }));

describe('homeSha256', () => {
  it('is the sha256 of the canonical JSON of every field but approved', () => {
    const text = madeUpHomeText();
    expect(homeSha256(text)).toBe(sha256Hex(canonicalJson(text)));
    expect(homeSha256({ ...text, approved: { date: '2026-12-20', sha256: 'x' } } as HomeText)).toBe(homeSha256(text));
  });
  it('moves with one character of any field, and not with key order', () => {
    const text = madeUpHomeText();
    const reordered = Object.fromEntries(Object.entries(text).reverse()) as typeof text;
    expect(homeSha256(reordered)).toBe(homeSha256(text));
    const changed = structuredClone(text);
    changed.coming.items[1]!.text = changed.coming.items[1]!.text.replace('labore', 'labors');
    expect(homeSha256(changed)).not.toBe(homeSha256(text));
  });
  it('adds the photo bytes, so a photo swapped under the same name moves it', () => {
    const text = { ...madeUpHomeText(), photo: { file: 'headshot.jpg', alt: 'Lorem ipsum.' } };
    expect(() => homeSha256(text)).toThrow('photo bytes');
    expect(homeSha256(text, MADE_UP_PHOTO)).toBe(sha256Hex(canonicalJson({ ...text, photo: { ...text.photo, bytes: sha256Hex(MADE_UP_PHOTO) } })));
    expect(homeSha256(text, new Uint8Array([1]))).not.toBe(homeSha256(text, MADE_UP_PHOTO));
  });
});

describe('loadHomeText', () => {
  it('is undefined with no data/home/page.yaml', () => {
    repo = tempRepo();
    expect(loadHomeText(repo.root)).toBeUndefined();
    expect(readHomeText(repo.root).issues).toEqual([]);
  });

  it('loads an approved text, with and without a photo', () => {
    repo = tempRepo();
    writeHome(repo.root, madeUpHomeText());
    expect(loadHomeText(repo.root)?.coming.items.map((i) => i.id)).toEqual(['writing', 'race']);
    writeHome(repo.root, { ...madeUpHomeText(), photo: { file: 'headshot.jpg', alt: 'Lorem ipsum.' } });
    expect(loadHomeText(repo.root)?.photo?.file).toBe('headshot.jpg');
  });

  it('refuses one character changed since the approval, giving the approval date', () => {
    repo = tempRepo();
    writeHome(repo.root, approved(madeUpHomeText(), '2026-12-18'));
    const page = readPage(repo.root);
    page.building.items[0]!.text = page.building.items[0]!.text.replace('amet', 'amen');
    writePage(repo.root, page);
    expect(messages(repo.root)).toEqual([
      'data/home/page.yaml: the text has changed since the owner approved it on 2026-12-18: the owner must approve it again',
    ]);
    expect(() => loadHomeText(repo.root)).toThrow(DataValidationError);
  });

  it('refuses a photo swapped under the same name', () => {
    repo = tempRepo();
    writeHome(repo.root, { ...madeUpHomeText(), photo: { file: 'headshot.jpg', alt: 'Lorem ipsum.' } });
    writeFileSync(join(repo.root, 'data/home/headshot.jpg'), new Uint8Array([9, 9, 9]));
    expect(messages(repo.root)).toEqual([expect.stringMatching(/^data\/home\/page\.yaml: the text has changed since the owner approved it on 2026-12-20/)]);
  });

  it('refuses a missing approval, saying what to do', () => {
    repo = tempRepo();
    repo.write(PAGE_FILE, stringify(madeUpHomeText()));
    expect(messages(repo.root)).toEqual([
      'data/home/page.yaml  field approved: has no approval: the owner must approve the text, then approve-story --home writes date and sha256',
    ]);
  });

  it('refuses a schema failure by list, item and field', () => {
    repo = tempRepo();
    const text = madeUpHomeText();
    text.coming.items[1]!.until = 'someday';
    writeHome(repo.root, text);
    expect(messages(repo.root)).toEqual(['data/home/page.yaml  coming.race  field until: must be a date (YYYY-MM-DD) or writing-live']);
  });

  it('gives a text over its budget its length, not its words', () => {
    repo = tempRepo();
    const text = madeUpHomeText();
    text.building.items[1]!.text = 'a'.repeat(141);
    writeHome(repo.root, text);
    expect(messages(repo.root)).toEqual([
      'data/home/page.yaml  building.factory  field text: has 141 characters: must be one line of 1 to 140 characters of plain text (no links or markup), not starting or ending with spaces',
    ]);
  });

  it('refuses an id used twice in one list, and an until that is not a real day', () => {
    repo = tempRepo();
    const text = madeUpHomeText();
    text.building.items[1]!.id = 'site';
    text.coming.items[1]!.until = '2027-02-30';
    writeHome(repo.root, text);
    expect(messages(repo.root)).toEqual([
      'data/home/page.yaml  building.items[1]  field id: is used by an earlier item in this list (each id is unique within its list)',
      'data/home/page.yaml  coming.race  field until: is not a real day (expected YYYY-MM-DD)',
    ]);
  });

  it('refuses a photo that is not there', () => {
    repo = tempRepo();
    const text = { ...madeUpHomeText(), photo: { file: 'headshot.jpg', alt: 'Lorem ipsum.' } };
    repo.write(PAGE_FILE, stringify(approved(text, '2026-12-20', MADE_UP_PHOTO)));
    expect(messages(repo.root)).toEqual(['data/home/page.yaml  field photo.file: names a photo that is not in data/home/']);
  });

  it('refuses any other file in data/home/, naming it, with or without page.yaml', () => {
    repo = tempRepo();
    repo.write('data/home/notes.txt', 'made up');
    expect(messages(repo.root)).toEqual(['data/home/notes.txt: is not a home page file (data/home/ holds page.yaml and the photo it names only)']);
    writeHome(repo.root, madeUpHomeText()); // replaces data/home/, so plant both strays again
    repo.write('data/home/notes.txt', 'made up');
    repo.write('data/home/headshot.jpg', 'made up');
    expect(messages(repo.root)).toEqual([
      'data/home/headshot.jpg: is not a home page file (data/home/ holds page.yaml and the photo it names only)',
      'data/home/notes.txt: is not a home page file (data/home/ holds page.yaml and the photo it names only)',
    ]);
  });

  it('refuses a file that is not YAML', () => {
    repo = tempRepo();
    repo.write(PAGE_FILE, 'title: [unclosed\n');
    expect(messages(repo.root)).toEqual([expect.stringMatching(/^data\/home\/page\.yaml: is not valid YAML/)]);
  });
});

describe('the sentinel: no message quotes the text', () => {
  /** Each refused case, planted alone over a text holding the sentinel in every field. */
  const cases: [string, (text: ReturnType<typeof madeUpHomeText>) => unknown][] = [
    ['changed since approval', (t) => ({ ...approved(t), title: `${t.title}!` })],
    ['title too long', (t) => approved({ ...t, title: `${t.title} ${'a'.repeat(60)}` })],
    ['title over two lines', (t) => approved({ ...t, title: `${t.title}\nmore` })],
    ['description too long', (t) => approved({ ...t, description: `${t.description} ${'a'.repeat(160)}` })],
    ['share_alt with a leading space', (t) => approved({ ...t, share_alt: ` ${t.share_alt}` })],
    ['hero label too long', (t) => approved({ ...t, hero: { ...t.hero, cv_label: `${t.hero.cv_label} ${'a'.repeat(30)}` } })],
    ['hero as a string', (t) => approved({ ...t, hero: t.hero.cv_label as never })],
    ['door heading too long', (t) => approved({ ...t, running: { ...t.running, heading: `${t.running.heading} ${'a'.repeat(40)}` } })],
    ['list title too long', (t) => approved({ ...t, coming: { ...t.coming, title: `${t.coming.title} ${'a'.repeat(40)}` } })],
    ['item text with markup', (t) => { const c = structuredClone(t); c.building.items[0]!.text = `<b>${c.building.items[0]!.text}</b>`; return approved(c); }],
    ['item text with an address', (t) => { const c = structuredClone(t); c.building.items[0]!.text = `${c.building.items[0]!.text} https://example.com`; return approved(c); }],
    ['item id as the sentinel', (t) => { const c = structuredClone(t); c.building.items[0]!.id = SENTINEL; return approved(c); }],
    ['item link outside', (t) => { const c = structuredClone(t); c.building.items[0]!.link = `https://${SENTINEL}.example/`; return approved(c); }],
    ['item until as the sentinel', (t) => { const c = structuredClone(t); c.coming.items[0]!.until = SENTINEL; return approved(c); }],
    ['photo alt too long', (t) => approved({ ...t, photo: { file: 'headshot.jpg', alt: `${SENTINEL} ${'a'.repeat(160)}` } }, undefined, MADE_UP_PHOTO)],
    ['photo file named as the sentinel', (t) => approved({ ...t, photo: { file: `${SENTINEL}.png`, alt: SENTINEL } }, undefined, MADE_UP_PHOTO)],
    ['an unknown key', (t) => ({ ...approved(t), notes: SENTINEL })],
    ['no approval', (t) => t],
    ['a bad approval date', (t) => ({ ...approved(t), approved: { date: SENTINEL, sha256: SENTINEL } })],
  ];

  for (const [name, plant] of cases) {
    it(`never quotes it: ${name}`, () => {
      repo = tempRepo();
      repo.write(PAGE_FILE, stringify(plant(madeUpHomeText(SENTINEL)), { lineWidth: 0 }));
      const result = readHomeText(repo.root);
      expect(result.issues.length).toBeGreaterThan(0);
      for (const issue of result.issues) expect(JSON.stringify(issue)).not.toContain(SENTINEL);
      let thrown = '';
      try {
        loadHomeText(repo.root);
      } catch (error) {
        thrown = `${(error as Error).message} ${(error as Error).stack ?? ''}`;
      }
      expect(thrown).not.toBe('');
      expect(thrown).not.toContain(SENTINEL);
    });
  }
});
