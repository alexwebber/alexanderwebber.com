// The home page's refusals (spec 006 T018, T019, T020's checks, T017; contracts/guards.md): job-seeking
// phrases, private terms, unpublished links, and the build hook's and validate-data's use of them. Made-up
// text and terms only; every message names file, entry and field, never the text or the term.
import { afterEach, describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { DataValidationError, formatIssue } from '../../../src/shared/storage/index.ts';
import { NO_LIST, NO_LIST_WARNING } from '../../../src/shared/privacy/private-terms.ts';
import { checkHomeText, JOB_SEEKING_PHRASES, saysLookingForWork } from '../../../src/home/guards/job-seeking.ts';
import { checkLinks, publishedPaths } from '../../../src/home/guards/links.ts';
import { checkHomeBuild, homeRoutes, NO_TEXT } from '../../../src/home/integration.ts';
import { validateHome } from '../../../src/home/validate.ts';
import { approved, madeUpHomeText, writeHome } from '../../helpers/home.ts';
import { tempRepo, type TempRepo } from '../../helpers/temp-repo.ts';
import { brief, writeWriting, writingFiles } from '../../helpers/writing.ts';

let repo: TempRepo;
afterEach(() => repo?.cleanup());

const TERM = 'Zelphorin';
const NO_FILE = { PRIVATE_TERMS_FILE: 'C:\\no\\such\\terms-file.txt' };
const WITH_TERMS = { PRIVATE_TERMS: `Other Term\n${TERM}\n` };

describe('job-seeking phrases (FR-018)', () => {
  it('finds each phrase and its close forms, in any case, across spaces and hyphens', () => {
    for (const phrase of JOB_SEEKING_PHRASES) expect(saysLookingForWork(`Lorem ${phrase.toUpperCase()} ipsum.`), phrase).toBe(true);
    for (const text of ['Open-to-work.', 'now  looking   for work', '#OpenToWork', 'Job-hunting, lorem.', 'Available for hire!']) expect(saysLookingForWork(text), text).toBe(true);
  });
  it("doesn't fire inside other words or on harmless phrases", () => {
    for (const text of ['Reopen to workers', 'Open to working groups', 'I work in the open', 'Looking for workarounds', 'Building tools for work']) {
      expect(saysLookingForWork(text), text).toBe(false);
    }
  });
  it('reports each field that says it, by entry and field, never the text', () => {
    const text = approved(madeUpHomeText());
    text.coming.items[0]!.text = 'Lorem, open to work, ipsum.';
    text.hero.cv_label = 'Hire me';
    expect(checkHomeText(text).map(formatIssue)).toEqual([
      'data/home/page.yaml  field hero.cv_label: says the owner is looking for work (FR-018)',
      'data/home/page.yaml  coming.writing  field text: says the owner is looking for work (FR-018)',
    ]);
  });
});

describe('private terms (FR-016)', () => {
  it('reports each field holding a term, never the term; nothing without a list', () => {
    const text = approved(madeUpHomeText());
    text.building.items[1]!.text = `Lorem ${TERM.toLowerCase()} ipsum.`;
    text.description = `Lorem ipsum ${TERM}.`;
    const issues = checkHomeText(text, ['Other Term', TERM]);
    expect(issues.map(formatIssue)).toEqual([
      'data/home/page.yaml  field description: holds a private term (FR-016)',
      'data/home/page.yaml  building.factory  field text: holds a private term (FR-016)',
    ]);
    expect(JSON.stringify(issues)).not.toContain(TERM);
    expect(checkHomeText(text)).toEqual([]);
  });
});

describe('links (FR-013, FR-014)', () => {
  it('publishes the home page and Running always, /cv/ while listed, /writing/ while live, nothing else', () => {
    const unlisted = publishedPaths({ listed: false, writingLive: false });
    const live = publishedPaths({ listed: true, writingLive: true });
    expect(['/', '/running/', '/running/races/'].every(unlisted)).toBe(true);
    expect(['/cv/', '/writing/', '/writing/agentic-perspectives/', '/blog/'].some(unlisted)).toBe(false);
    expect(['/cv/', '/writing/', '/writing/agentic-perspectives/'].every(live)).toBe(true);
    expect(live('/blog/')).toBe(false);
  });
  it('refuses an item linking to a page the build will not publish, naming list and item', () => {
    const text = approved(madeUpHomeText());
    text.building.items[1]!.link = '/writing/';
    text.coming.items[1]!.link = '/cv/';
    expect(checkLinks(text, publishedPaths({ listed: false, writingLive: false })).map(formatIssue)).toEqual([
      "data/home/page.yaml  building.factory  field link: points at a page this build doesn't publish",
      "data/home/page.yaml  coming.race  field link: points at a page this build doesn't publish",
    ]);
    expect(checkLinks(text, publishedPaths({ listed: true, writingLive: true }))).toEqual([]);
  });
});

/** A made-up CV page.yaml: just what cvHomeSettings reads. The CV's own hook checks the rest. */
function writeCv(listed: boolean, headline = 'Lorem ipsum dolor'): void {
  repo.write('data/cv/page.yaml', stringify({ name: 'Ada Example', headline, listed }));
}
const warnings: string[] = [];
const warn = (m: string) => warnings.push(m);
afterEach(() => warnings.splice(0));

describe("the build's first hook (T020)", () => {
  it('does nothing while the CV is unlisted or absent, whatever data/home/ holds', () => {
    repo = tempRepo();
    repo.write('data/home/notes.txt', 'made up');
    expect(() => checkHomeBuild(repo.root, warn, { PRIVATE_TERMS_REQUIRED: '1', ...NO_FILE })).not.toThrow();
    writeCv(false);
    expect(() => checkHomeBuild(repo.root, warn, { PRIVATE_TERMS_REQUIRED: '1', ...NO_FILE })).not.toThrow();
    expect(warnings).toEqual([]);
  });

  it('passes a listed build with approved, clean text', () => {
    repo = tempRepo();
    writeCv(true);
    writeHome(repo.root, madeUpHomeText());
    expect(() => checkHomeBuild(repo.root, warn, WITH_TERMS)).not.toThrow();
    expect(warnings).toEqual([]);
  });

  it('stops a listed build with no text', () => {
    repo = tempRepo();
    writeCv(true);
    expect(() => checkHomeBuild(repo.root, warn, WITH_TERMS)).toThrow(`data/home/page.yaml: ${NO_TEXT}`);
  });

  it('stops a listed build on unapproved text, a phrase, a term or an unpublished link, naming each', () => {
    repo = tempRepo();
    writeCv(true);
    const text = madeUpHomeText();
    text.coming.items[0]!.text = `Lorem ${TERM}, open to work.`;
    text.building.items[0]!.link = '/writing/';
    writeHome(repo.root, text);
    let error: unknown;
    try {
      checkHomeBuild(repo.root, warn, WITH_TERMS);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(DataValidationError);
    expect((error as Error).message.split('\n')).toEqual([
      'data/home/page.yaml  coming.writing  field text: says the owner is looking for work (FR-018)',
      'data/home/page.yaml  coming.writing  field text: holds a private term (FR-016)',
      "data/home/page.yaml  building.site  field link: points at a page this build doesn't publish",
    ]);
    expect((error as Error).message).not.toContain(TERM);
  });

  it("checks the share image's words, the CV's name and headline", () => {
    repo = tempRepo();
    writeCv(true, `Lorem ${TERM} ipsum, available for work`);
    writeHome(repo.root, madeUpHomeText());
    expect(() => checkHomeBuild(repo.root, warn, WITH_TERMS)).toThrow(
      [
        'data/cv/page.yaml  the home share image  field headline: says the owner is looking for work (FR-018)',
        'data/cv/page.yaml  the home share image  field headline: holds a private term (FR-016)',
      ].join('\n'),
    );
  });

  it("lets a list link to /writing/ only once Writing is live, by Writing's own state (T039)", () => {
    repo = tempRepo();
    writeCv(true);
    const text = madeUpHomeText();
    text.building.items[0]!.link = '/writing/';
    writeHome(repo.root, text);
    expect(() => checkHomeBuild(repo.root, warn, WITH_TERMS)).toThrow("data/home/page.yaml  building.site  field link: points at a page this build doesn't publish");
    writeWriting(repo.root, { ...writingFiles(), briefs: [brief({ take: { by: 'agent', text: 'A made-up take the owner has not made his own.' } })] });
    expect(() => checkHomeBuild(repo.root, warn, WITH_TERMS)).toThrow("field link: points at a page this build doesn't publish");
    writeWriting(repo.root, writingFiles());
    expect(() => checkHomeBuild(repo.root, warn, WITH_TERMS)).not.toThrow();
  });

  it('fails a listed deploy build with no list, and warns on any other', () => {
    repo = tempRepo();
    writeCv(true);
    writeHome(repo.root, madeUpHomeText());
    expect(() => checkHomeBuild(repo.root, warn, { PRIVATE_TERMS_REQUIRED: '1', ...NO_FILE })).toThrow(NO_LIST);
    expect(() => checkHomeBuild(repo.root, warn, NO_FILE)).not.toThrow();
    expect(warnings).toEqual([NO_LIST_WARNING]);
  });
});

describe('the switch (T028; decision 8)', () => {
  it("injects the stub's page and card while unlisted, the new page's once listed", () => {
    expect(homeRoutes(false)).toEqual([
      { pattern: '/', entrypoint: './src/home/routes/stub.astro' },
      { pattern: '/og/site.png', entrypoint: './src/home/routes/stub-card.ts' },
    ]);
    expect(homeRoutes(true)).toEqual([
      { pattern: '/', entrypoint: './src/home/routes/index.astro' },
      { pattern: '/og/site.png', entrypoint: './src/home/routes/card.ts' },
    ]);
  });
});

describe('validate-data over data/home/ (T017)', () => {
  it('is empty with no data/home/, and checks the text, phrases and terms while unlisted', () => {
    repo = tempRepo();
    expect(validateHome(repo.root, NO_FILE)).toEqual([]);
    const text = madeUpHomeText();
    text.title = `Lorem ${TERM}`;
    text.description = 'Looking for work, lorem.';
    writeHome(repo.root, text);
    expect(validateHome(repo.root, WITH_TERMS).map(formatIssue)).toEqual([
      'data/home/page.yaml  field title: holds a private term (FR-016)',
      'data/home/page.yaml  field description: says the owner is looking for work (FR-018)',
    ]);
  });
  it('warns, not fails, with no list; and reports a refused text as errors', () => {
    repo = tempRepo();
    writeHome(repo.root, madeUpHomeText());
    expect(validateHome(repo.root, NO_FILE)).toEqual([{ file: 'data/home/page.yaml', entry: '', field: '', message: NO_LIST_WARNING, severity: 'warning' }]);
    repo.write('data/home/page.yaml', stringify({ ...approved(madeUpHomeText()), title: 'Changed' }));
    expect(validateHome(repo.root, NO_FILE).map((i) => i.severity)).toEqual(['error']);
  });
});
