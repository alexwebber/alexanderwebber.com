// Writing's schemas (spec 005, T023; contracts/content-files.md *What the schemas refuse*): each text
// budget of data-model.md at its limit and one past it, one and five items accepted and none and six
// refused, https: only, the take's author, the enums, a missing note, and a closed object at every
// level. Made-up values only (tests/helpers/writing.ts). The rules across fields (the file name, the
// week, cites, quotes, prose) are validate.ts's: tests/unit/writing/validate.test.ts.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WRITING_SCHEMAS } from '../../src/sections/writing/data/store/schemas.ts';
import { SchemaSet } from '../../src/shared/storage/schemas.ts';
import { REPO_ROOT } from '../helpers/temp-repo.ts';
import { brief, cited, followed, item, lorem, section, sources, strand } from '../helpers/writing.ts';

const schemas = new SchemaSet(join(REPO_ROOT, 'schemas'), WRITING_SCHEMAS);
type Doc = Record<string, any>;
const paths = (name: (typeof WRITING_SCHEMAS)[number], doc: unknown) => schemas.validate(name, doc).map((issue) => issue.path.join('.'));

/** Exactly `n` characters of made-up text, ending in a letter. */
function chars(seed: number, n: number): string {
  let text = lorem(seed, n).slice(0, n);
  if (text.endsWith(' ')) text = `${text.slice(0, -1)}x`;
  return text;
}

describe('valid made-up files', () => {
  it('accepts each builder', () => {
    expect(paths('writing/section', section())).toEqual([]);
    expect(paths('writing/strand', strand())).toEqual([]);
    expect(paths('writing/sources', sources())).toEqual([]);
    expect(paths('writing/brief', brief())).toEqual([]);
  });
});

describe('text budgets (data-model.md)', () => {
  const budgets: [string, number, (doc: Doc, text: string) => void][] = [
    ['title', 80, (d, t) => (d.title = t)],
    ['summary', 160, (d, t) => (d.summary = t)],
    ['items.0.headline', 100, (d, t) => (d.items[0].headline = t)],
    ['items.0.happened', 700, (d, t) => (d.items[0].happened = t)],
    ['items.0.matters', 700, (d, t) => (d.items[0].matters = t)],
    ['take.text', 1200, (d, t) => (d.take.text = t)],
    ['trying', 280, (d, t) => (d.trying = t)],
    ['corrections.0.text', 400, (d, t) => (d.corrections = [{ date: '2026-12-14', text: t }])],
  ];
  for (const [field, limit, set] of budgets) {
    it(`brief ${field}: ${limit} characters pass, ${limit + 1} fail`, () => {
      const at = brief();
      set(at, chars(limit, limit));
      expect(paths('writing/brief', at)).toEqual([]);
      const over = brief();
      set(over, chars(limit, limit + 1));
      expect(paths('writing/brief', over)).toEqual([field]);
    });
  }

  it('strand note: 200 characters pass, 201 fail', () => {
    expect(paths('writing/strand', strand({ note: chars(5, 200) }))).toEqual([]);
    expect(paths('writing/strand', strand({ note: chars(5, 201) }))).toEqual(['note']);
  });

  it('section and strand titles and descriptions: 60 and 160 characters', () => {
    for (const name of ['writing/section', 'writing/strand'] as const) {
      const build = name === 'writing/section' ? section : strand;
      expect(paths(name, build({ title: chars(6, 60), description: chars(7, 160) }))).toEqual([]);
      expect(paths(name, build({ title: chars(6, 61) }))).toEqual(['title']);
      expect(paths(name, build({ description: chars(7, 161) }))).toEqual(['description']);
    }
  });

  it('one-line fields refuse a line break; prose fields take paragraphs', () => {
    expect(paths('writing/brief', brief({ title: 'Made up\nwords' }))).toEqual(['title']);
    expect(paths('writing/strand', strand({ note: 'Made up\nwords' }))).toEqual(['note']);
    const prose = brief();
    prose.items[0].happened = `${lorem(8, 6)}.\n\n${lorem(9, 6)}.`;
    expect(paths('writing/brief', prose)).toEqual([]);
  });
});

describe('items (FR-008)', () => {
  const withItems = (count: number) => {
    const doc = brief();
    doc.items = Array.from({ length: count }, (_, i) => item(`item-${i + 1}`, { cites: ['s1'] }));
    return paths('writing/brief', doc);
  };
  it('accepts one and five items', () => {
    expect(withItems(1)).toEqual([]);
    expect(withItems(5)).toEqual([]);
  });
  it('refuses none and six', () => {
    expect(withItems(0)).toEqual(['items']);
    expect(withItems(6)).toEqual(['items']);
  });
  it('refuses an item with no cites, or empty cites, or a source cited twice', () => {
    const none = brief();
    delete none.items[0].cites;
    expect(paths('writing/brief', none)).toEqual(['items.0.cites']);
    const empty = brief();
    empty.items[0].cites = [];
    expect(paths('writing/brief', empty)).toEqual(['items.0.cites']);
    const twice = brief();
    twice.items[0].cites = ['s1', 's1'];
    expect(paths('writing/brief', twice)).toEqual(['items.0.cites']);
  });
});

describe('addresses: https: only', () => {
  for (const url of ['https://example.com/news/s1', 'https://example.org/a?b=c#d']) {
    it(`accepts ${url}`, () => expect(paths('writing/brief', brief({ sources: [cited('s1', { url }), cited('s2'), cited('s3')] }))).toEqual([]));
  }
  for (const url of ['http://example.com/news/s1', '//example.com/x', 'ftp://example.com/x', 'https://', 'https://example.com/a b', 'example.com']) {
    it(`refuses ${JSON.stringify(url)} in the manifest and as a homepage`, () => {
      expect(paths('writing/brief', brief({ sources: [cited('s1', { url }), cited('s2'), cited('s3')] }))).toEqual(['sources.0.url']);
      expect(paths('writing/sources', sources({ sources: [followed('example-labs', { homepage: url })] }))).toEqual(['sources.0.homepage']);
    });
  }
});

describe('values from a list', () => {
  it("refuses a take by neither agent nor owner, and accepts both (the build refuses agent's: validate.ts)", () => {
    expect(paths('writing/brief', brief({ take: { by: 'agent', text: 'Made up.' } }))).toEqual([]);
    expect(paths('writing/brief', brief({ take: { by: 'editor', text: 'Made up.' } }))).toEqual(['take.by']);
  });
  it('refuses a kind and a read outside their lists', () => {
    expect(paths('writing/sources', sources({ sources: [followed('example-labs', { kind: 'newsletter' })] }))).toEqual(['sources.0.kind']);
    expect(paths('writing/sources', sources({ sources: [followed('example-labs', { read: 'scrape' })] }))).toEqual(['sources.0.read']);
    for (const kind of ['lab-or-tool', 'writer', 'other']) expect(paths('writing/sources', sources({ sources: [followed('x', { kind })] }))).toEqual([]);
    for (const read of ['feed', 'feed+page', 'page-list', 'releases']) expect(paths('writing/sources', sources({ sources: [followed('x', { read })] }))).toEqual([]);
  });
  it('refuses an id that is not a date, and an impossible date', () => {
    expect(paths('writing/brief', brief({ id: 'week-50' }))).toEqual(['id']);
    expect(paths('writing/brief', brief({ week: { from: '2026-02-24', to: '2026-02-30' } }))).toEqual(['week.to']);
  });
});

describe('required and closed', () => {
  it('refuses a strand without its note (FR-013)', () => {
    const doc = strand();
    delete doc.note;
    expect(paths('writing/strand', doc)).toEqual(['note']);
  });

  it('refuses an unknown key at every level of a brief', () => {
    const plants: [string, (d: Doc) => void][] = [
      ['excerpt', (d) => (d.excerpt = 'Made up')],
      ['week.days', (d) => (d.week.days = 7)],
      ['items.0.body', (d) => (d.items[0].body = 'Made up')],
      ['items.0.quotes.0.context', (d) => (d.items[0].quotes = [{ source: 's1', text: 'Made up.', context: 'Made up' }])],
      ['take.mood', (d) => (d.take.mood = 'Made up')],
      ['sources.0.text', (d) => (d.sources[0].text = 'Made up')],
      ['corrections.0.by', (d) => (d.corrections = [{ date: '2026-12-14', text: 'Made up.', by: 'owner' }])],
    ];
    for (const [path, plant] of plants) {
      const doc = brief();
      plant(doc);
      expect(paths('writing/brief', doc)).toEqual([path]);
    }
  });

  it('refuses an unknown key in each of the other files', () => {
    expect(paths('writing/section', section({ subtitle: 'Made up' }))).toEqual(['subtitle']);
    expect(paths('writing/strand', strand({ author: 'Made up' }))).toEqual(['author']);
    expect(paths('writing/sources', sources({ owner: 'Made up' }))).toEqual(['owner']);
    expect(paths('writing/sources', sources({ sources: [followed('x', { notes: 'Made up' })] }))).toEqual(['sources.0.notes']);
  });
});
