// validateWriting over made-up data (spec 005, T028; quickstart.md §2's table; contracts/gate.md):
// each refused case planted alone, with its file, entry, field, rule and severity; checkBrief with
// allowAgentTake accepting the agent's take and nothing else; then the sentinel test: one made-up word
// in every text field of every planted case, run through validateWriting, WritingStore, checkBrief,
// the build hook's check and check-links, and the word in no message, warning or output line
// (contracts/content-files.md *Messages*; privacy-pipelines tips).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkLinks } from '../../../scripts/check-links.ts';
import { WritingStore } from '../../../src/sections/writing/data/store/index.ts';
import { checkBrief, MESSAGES, type BriefInput } from '../../../src/sections/writing/domain/check-brief.ts';
import { checkWritingBuild } from '../../../src/sections/writing/integration.ts';
import { SOURCE_ID_TWICE, validateWriting } from '../../../src/sections/writing/validate.ts';
import { formatIssue, type DataIssue } from '../../../src/shared/storage/index.ts';
import { PREVIEW_STATES, previewRoot } from '../../fixtures/writing-preview/store.ts';
import { REPO_ROOT, tempRepo, type TempRepo } from '../../helpers/temp-repo.ts';
import { BRIEF, cited, item, SECTION, SOURCES, STRAND, withSentinel, writeWriting, writingFiles, type WritingFiles } from '../../helpers/writing.ts';

let repo: TempRepo;
beforeEach(() => {
  repo = tempRepo();
});
afterEach(() => repo.cleanup());

const error = (file: string, entry: string, field: string, message: string): DataIssue => ({ file, entry, field, message, severity: 'error' });
const warning = (file: string, entry: string, field: string, message: string): DataIssue => ({ file, entry, field, message, severity: 'warning' });
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i + 1}`).join(' ');

type Plant = (files: WritingFiles) => void;
/** The issues for writingFiles() with one problem planted. */
function issuesFor(plant: Plant): DataIssue[] {
  const files = writingFiles();
  plant(files);
  writeWriting(repo.root, files);
  return validateWriting(repo.root);
}
const b = (files: WritingFiles) => files.briefs[0]!;

/** Each refused or warned case, planted alone, with exactly the issues it gives. */
const CASES: [string, Plant, DataIssue[]][] = [
  // quickstart.md §2's table
  ["a take that is still the agent's", (f) => (b(f).take.by = 'agent'), [error(BRIEF, '', 'take.by', MESSAGES.takeByAgent)]],
  ['a strand without its note', (f) => delete f.strand!.note, [error(STRAND, '', 'note', 'is required (FR-013)')]],
  ['an item with no cites', (f) => delete b(f).items[0].cites, [error(BRIEF, 'item review-loops', 'cites', 'is required: an item cites at least one source (FR-009)')]],
  ['a cite not in the manifest', (f) => (b(f).items[0].cites = ['s1', 's9']), [error(BRIEF, 'item review-loops', 'cites[1]', MESSAGES.citesUnknown('s9'))]],
  ['an uncited manifest entry', (f) => b(f).sources.push(cited('s4')), [error(BRIEF, 'source s4', '', MESSAGES.notCited)]],
  ['a URL in matters', (f) => (b(f).items[0].matters = 'Made up words, https://example.com/x here.'), [error(BRIEF, 'item review-loops', 'matters', MESSAGES.outsideLink('a web address', 1, 16))]],
  ['a Markdown link out in matters', (f) => (b(f).items[0].matters = 'Made [up](https://example.com/x) words.'), [error(BRIEF, 'item review-loops', 'matters', MESSAGES.outsideLink('a link to another site', 1, 6))]],
  [
    'quotes from one source totalling 31 words',
    (f) => {
      b(f).items[0].quotes = [{ source: 's1', text: words(18) }];
      b(f).items[1].quotes = [{ source: 's1', text: words(13) }];
    },
    [error(BRIEF, 'item evals-in-ci', 'quotes', MESSAGES.quotesOver('s1', 31))],
  ],
  ['a 13-word quoted span in happened', (f) => (b(f).items[0].happened = `They said "${words(13)}" today.`), [error(BRIEF, 'item review-loops', 'happened', MESSAGES.quotedSpan(13, 1, 11))]],
  ['an http: source address', (f) => (b(f).sources[0].url = 'http://example.com/news/s1'), [error(BRIEF, 'source s1', 'url', 'must be https (an address starting https://)')]],
  // and more
  ['an empty take', (f) => (b(f).take.text = '  '), [error(BRIEF, '', 'take.text', 'has 2 characters: must be text of 1 to 1200 characters (FR-012)')]],
  ['a duplicate item id', (f) => (b(f).items[1].id = 'review-loops'), [error(BRIEF, 'item review-loops', 'id', MESSAGES.itemIdTwice)]],
  [
    'a duplicate manifest id',
    (f) => {
      b(f).sources[2].id = 's2';
      b(f).items[2].cites = ['s2'];
    },
    [error(BRIEF, 'source s2', 'id', MESSAGES.sourceIdTwice)],
  ],
  ['a quote from an unknown source', (f) => (b(f).items[0].quotes = [{ source: 's9', text: 'Made up words.' }]), [error(BRIEF, 'item review-loops', 'quotes[0].source', MESSAGES.quoteUnknown('s9'))]],
  ['a link in the strand’s how_made', (f) => (f.strand!.how_made = 'Made up, see www.example.com.'), [error(STRAND, '', 'how_made', MESSAGES.outsideLink('a web address', 1, 14))]],
  ['a link in a correction', (f) => (b(f).corrections = [{ date: '2026-12-14', text: 'Made up: [x](//example.com).' }]), [error(BRIEF, '', 'corrections[0].text', MESSAGES.outsideLink('a link to another site', 1, 10))]],
  ['an HTML tag in happened', (f) => (b(f).items[0].happened = 'Made <b>up</b> words.'), [error(BRIEF, 'item review-loops', 'happened', MESSAGES.outsideLink('an HTML tag', 1, 6)), error(BRIEF, 'item review-loops', 'happened', MESSAGES.outsideLink('an HTML tag', 1, 11))]],
  [
    'two items (a warning only)',
    (f) => (b(f).items = [item('one', { cites: ['s1'] }), item('two', { cites: ['s2', 's3'] })]),
    [warning(BRIEF, '', 'items', MESSAGES.fewItems(2))],
  ],
  ['a five-day week', (f) => (b(f).week.from = '2026-12-06'), [error(BRIEF, '', 'week.from', MESSAGES.weekSpan(5))]],
  ["a week that doesn't end on the brief's id", (f) => (b(f).week = { from: '2026-12-04', to: '2026-12-10' }), [error(BRIEF, '', 'week.to', MESSAGES.weekNotId)]],
  ['a duplicate followed source id', (f) => (f.sources!.sources[1].id = 'example-labs'), [error(SOURCES, 'source example-labs', 'id', SOURCE_ID_TWICE)]],
  ['strand.yaml missing while a brief exists', (f) => delete f.strand, [error(STRAND, '', '', "is missing: Writing needs it beside section.yaml (FR-013: every brief shows the strand's note)")]],
  ['a long quoted span in the section’s intro', (f) => (f.section!.intro = `“${words(14)}”`), [error(SECTION, '', 'intro', MESSAGES.quotedSpan(14, 1, 1))]],
];

describe('validateWriting', () => {
  it('reports nothing without data/writing/, and nothing for a good made-up set', () => {
    expect(validateWriting(repo.root)).toEqual([]);
    expect(issuesFor(() => {})).toEqual([]);
  });

  for (const [what, plant, expected] of CASES) {
    it(`refuses ${what}, alone`, () => {
      const issues = issuesFor(plant);
      expect(issues).toEqual(expected);
    });
  }

  it('formats as quickstart.md §2 shows: file, entry, field, then the rule', () => {
    const [issue] = issuesFor((f) => (b(f).take.by = 'agent'));
    expect(formatIssue(issue!)).toBe(`${BRIEF}  field take.by: is the agent's (FR-012): rewrite or confirm it and set by: owner`);
    const [cite] = issuesFor((f) => (b(f).items[0].cites = ['s1', 's9']));
    expect(formatIssue(cite!)).toBe(`${BRIEF}  item review-loops  field cites[1]: cites s9, not in sources (FR-009)`);
  });

  it('checks every prose and one-line field of a brief for outside links, each alone', () => {
    const fields: [string, string, Plant][] = [
      ['', 'title', (f) => (b(f).title = 'Made up https://example.com')],
      ['', 'summary', (f) => (b(f).summary = 'Made up https://example.com')],
      ['item review-loops', 'headline', (f) => (b(f).items[0].headline = 'Made up https://example.com')],
      ['item review-loops', 'happened', (f) => (b(f).items[0].happened = 'Made up https://example.com')],
      ['', 'take.text', (f) => (b(f).take.text = 'Made up https://example.com')],
      ['', 'trying', (f) => (b(f).trying = 'Made up https://example.com')],
    ];
    for (const [entry, field, plant] of fields) {
      repo.cleanup();
      repo = tempRepo();
      expect(issuesFor(plant)).toEqual([error(BRIEF, entry, field, MESSAGES.outsideLink('a web address', 1, 9))]);
    }
  });

  it('checks section.yaml and strand.yaml text too', () => {
    for (const [file, field, plant] of [
      [SECTION, 'intro', (f: WritingFiles) => (f.section!.intro = 'Made up https://example.com')],
      [STRAND, 'intro', (f: WritingFiles) => (f.strand!.intro = 'Made up https://example.com')],
      [STRAND, 'note', (f: WritingFiles) => (f.strand!.note = 'Made up https://example.com')],
    ] as const) {
      repo.cleanup();
      repo = tempRepo();
      expect(issuesFor(plant)).toEqual([error(file, '', field, MESSAGES.outsideLink('a web address', 1, 9))]);
    }
  });

  it('reports cases together as it does alone', () => {
    const together = issuesFor((f) => {
      b(f).take.by = 'agent';
      b(f).week.from = '2026-12-06';
      b(f).items[0].matters = 'Made up https://example.com';
    });
    expect(together).toEqual(
      expect.arrayContaining([
        error(BRIEF, '', 'take.by', MESSAGES.takeByAgent),
        error(BRIEF, '', 'week.from', MESSAGES.weekSpan(5)),
        error(BRIEF, 'item review-loops', 'matters', MESSAGES.outsideLink('a web address', 1, 9)),
      ]),
    );
    expect(together).toHaveLength(3);
  });
});

describe('checkBrief', () => {
  const asInput = (files: WritingFiles) => b(files) as unknown as BriefInput;

  it("with allowAgentTake accepts the agent's take, and nothing else it would refuse", () => {
    const agent = writingFiles();
    b(agent).take.by = 'agent';
    expect(checkBrief(asInput(agent), BRIEF)).toEqual([error(BRIEF, '', 'take.by', MESSAGES.takeByAgent)]);
    expect(checkBrief(asInput(agent), BRIEF, { allowAgentTake: true })).toEqual([]);

    // Every brief rule the schema doesn't catch first, still refused with allowAgentTake.
    for (const [what, plant, expected] of CASES) {
      const files = writingFiles();
      plant(files);
      const own = expected.filter((issue) => issue.file === BRIEF && issue.message !== MESSAGES.takeByAgent);
      if (own.length === 0 || what.startsWith('an item with no cites') || what.startsWith('an http:') || what.startsWith('an empty take')) continue;
      expect(checkBrief(asInput(files), BRIEF, { allowAgentTake: true }), what).toEqual(own);
    }
  });

  it('refuses empty cites, empty take text and no items when run without the schema (writing-sources)', () => {
    const files = writingFiles();
    b(files).items[0].cites = [];
    b(files).take.text = ' ';
    expect(checkBrief(asInput(files), BRIEF, { allowAgentTake: true })).toEqual([
      error(BRIEF, '', 'take.text', MESSAGES.takeEmpty),
      error(BRIEF, 'item review-loops', 'cites', MESSAGES.citesNothing),
      error(BRIEF, 'source s1', '', MESSAGES.notCited),
    ]);
    const none = writingFiles();
    b(none).items = [];
    expect(checkBrief(asInput(none), BRIEF).filter((i) => i.field === 'items')).toEqual([error(BRIEF, '', 'items', MESSAGES.noItems)]);
  });

  it('names an id by its position when it has no id form', () => {
    const files = writingFiles();
    b(files).items[0].cites = ['s1', 'Not An Id'];
    expect(checkBrief(asInput(files), BRIEF)).toEqual([error(BRIEF, 'item review-loops', 'cites[1]', MESSAGES.citesUnknown('at position 2'))]);
  });
});

describe('sentinel: no message quotes Writing’s text (contracts/content-files.md *Messages*)', () => {
  const WORD = 'ZqxSentinelWord';

  /** Cases where the sentinel sits in a value the schema refuses, or in the YAML itself. */
  const SCHEMA_CASES: [string, Plant][] = [
    ['a title over its budget', (f) => (b(f).title = `${WORD} ${'made up '.repeat(12)}`.trim())],
    ['a note on two lines', (f) => (f.strand!.note = `Made up\n${WORD} words`)],
    ['happened over its budget', (f) => (b(f).items[0].happened = `${WORD} ${'made up words '.repeat(60)}`.trim())],
    ['a kind outside its list', (f) => (f.sources!.sources[0].kind = WORD)],
    ['a take by someone else', (f) => (b(f).take.by = WORD)],
    ['an item id with no id form', (f) => (b(f).items[0].id = `${WORD} x`)],
    ['a cite with no id form', (f) => (b(f).items[0].cites = ['s1', WORD])],
    ['a quote source with no id form', (f) => (b(f).items[0].quotes = [{ source: WORD, text: 'Made up.' }])],
    ['a followed source id with no id form', (f) => (f.sources!.sources[0].id = WORD)],
    ['an http: address holding the word', (f) => (b(f).sources[0].url = `http://example.com/${WORD}`)],
    ['an id that is not a date', (f) => (b(f).id = 'week-50')],
    ['an unknown key named nothing private, beside text', (f) => (b(f).excerpt = `${WORD} made up`)],
    ['an unresolved alias in prose', (f) => (f.extra = { [BRIEF]: `id: 2026-12-11\nweek: { from: 2026-12-05, to: 2026-12-11 }\ntitle: Made up\nsummary: *${WORD} made up\n` })],
    ['a duplicate key', (f) => (f.extra = { [SECTION]: `title: Writing\ndescription: Made up.\nintro: ${WORD} made up\nintro: ${WORD} again\n` })],
    ['a line break inside a quoted value', (f) => (b(f).summary = `"${WORD}"\n"made up"`)],
  ];

  async function outputs(files: WritingFiles): Promise<string[]> {
    writeWriting(repo.root, files);
    const out: string[] = [];
    out.push(...validateWriting(repo.root).map(formatIssue));
    try {
      new WritingStore(repo.root).load();
    } catch (e) {
      out.push(String((e as Error).message));
    }
    for (const brief of files.briefs) {
      try {
        out.push(...checkBrief(brief as unknown as BriefInput, BRIEF).map(formatIssue));
      } catch (e) {
        out.push(String((e as Error).message));
      }
    }
    try {
      checkWritingBuild(repo.root, (message) => out.push(message));
    } catch (e) {
      out.push(String((e as Error).message));
    }
    // A built brief page with an outside link inside an item, the word in the item and the link's text.
    repo.write(
      'dist/writing/agentic-perspectives/2026-12-11/index.html',
      `<!doctype html><html><head><link rel="canonical" href="https://alexanderwebber.com/writing/"></head><body><article data-writing-item="review-loops"><p>${WORD} made up <a href="https://example.net/elsewhere">${WORD} link</a></p></article></body></html>`,
    );
    try {
      out.push(...checkLinks(join(repo.root, 'dist')).map((issue) => `${issue.file}: ${issue.message}`));
    } catch (e) {
      out.push(String((e as Error).message));
    }
    return out;
  }

  for (const [what, plant] of [...CASES.map(([w, p]) => [w, p] as [string, Plant]), ...SCHEMA_CASES]) {
    it(`never prints the word: ${what}`, async () => {
      const files = writingFiles();
      plant(files);
      const out = await outputs(withSentinel(files, WORD));
      expect(out.length).toBeGreaterThan(0);
      expect(out.join('\n')).not.toContain(WORD);
      expect(out.join('\n').toLowerCase()).not.toContain(WORD.toLowerCase());
    });
  }

  it('plants the word in every text field the helper knows', () => {
    const planted = JSON.stringify(withSentinel(writingFiles(), WORD));
    // section 3, strand 5, two followed names, brief title and summary, the take, 3 items x 3, 3 sources x 2
    expect(planted.split(WORD).length - 1).toBe(3 + 5 + 2 + 2 + 1 + 9 + 6);
  });
});

// The previews (spec 005 T044; preview-state skill): every state passes validateWriting with no error,
// short with exactly its one warning (one item), and generate.ts reproduces the committed files.
describe('the previews', () => {
  it.each(PREVIEW_STATES)('%s passes validateWriting', (state) => {
    const issues = validateWriting(previewRoot(state), { schemaRoot: REPO_ROOT });
    expect(issues.filter((i) => i.severity === 'error').map(formatIssue)).toEqual([]);
    const warnings = issues.filter((i) => i.severity === 'warning').map(formatIssue);
    expect(warnings).toEqual(state === 'short' ? [`${BRIEF}  field items: ${MESSAGES.fewItems(1)}`] : []);
  });

  // Generated into a temporary folder: rewriting the committed tree raced the other files that read it
  // (og.test.ts, feed.test.ts, page.test.ts), which failed with ENOENT mid-rewrite.
  it('generate.ts reproduces the committed files', () => {
    const out = mkdtempSync(join(tmpdir(), 'writing-preview-'));
    try {
      const files = (root: string) => new Map(readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.yaml')).map((e) => join(e.parentPath, e.name)).map((f) => [relative(root, f), readFileSync(f, 'utf8').replace(/\r\n/g, '\n')]));
      const committed = new Map(PREVIEW_STATES.flatMap((s) => [...files(previewRoot(s))].map(([f, text]) => [join(s, f), text] as const)));
      execFileSync(process.execPath, ['tests/fixtures/writing-preview/generate.ts', `--out=${out}`], { cwd: REPO_ROOT });
      const generated = files(out);
      expect([...generated.keys()].toSorted()).toEqual([...committed.keys()].toSorted());
      for (const [file, text] of generated) expect(text, file).toBe(committed.get(file));
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
