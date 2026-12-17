// Writes Writing's preview data (spec 005 T039; contracts/routes.md *Previews*): one data tree per state
// in tests/fixtures/writing-preview/<state>/data/writing/ (WritingStore expects <root>/data/writing/),
// rendered by the SHELL_PREVIEW=1 build at /writing-preview/<state>/ through the real components.
//
// Every word is made up and hand-written here: generic sentences about made-up teams and tools,
// example.com and example.org addresses, titles like "A made-up release note". Nothing comes from any
// real source, person, company or product (tasks.md *Privacy*). Deterministic: sentences are picked by
// a fixed-seed generator, so running it twice changes nothing; its output is committed.
//
// - first: one brief, three items, no quotes, the fewest sources.
// - typical: eight briefs on consecutive Fridays, three to five items each, some quotes, one
//   *What I'm trying*, a site link in the section's intro (it points at the real /writing/ tree, so it
//   resolves on a real build, as the launch drill proves, and not inside a preview).
// - stress: one five-item brief with every text at its budget (title 80, summary 160, headlines 100,
//   happened and matters 700, take 1,200, trying 280, a correction 400), an unbroken word in the title,
//   long unbroken source addresses, many sources per item, quotes at the 30-word limit for two
//   sources, a source title holding `<b>` and `&` (escaped on the page), and 30 followed sources with
//   long names and addresses.
// - short: one one-item brief (its single warning: fewer than three items) with a correction.
//
//   node tests/fixtures/writing-preview/generate.ts [--out=<folder>]
//
// --out writes the states under another folder instead of this one: the unit test that checks this
// script reproduces the committed files generates into a temporary folder, so it never rewrites the
// tree other test files are reading at the same time.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { stringify } from 'yaml';
import { PREVIEW_STATES, type PreviewState } from './store.ts';

type Value = Record<string, any>;

const OUT_ARG = process.argv.slice(2).find((a) => a.startsWith('--out='));
const HERE = OUT_ARG ? resolve(OUT_ARG.slice('--out='.length)) : import.meta.dirname;

/** A fixed-seed generator (an LCG), one per state, so a state's words don't depend on another's. */
function picker(seed: number) {
  let state = seed >>> 0;
  return <T>(list: readonly T[]): T => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return list[state % list.length]!;
  };
}

const SENTENCES = [
  'A made-up team moved its agent’s review step to before the merge rather than after it.',
  'The example toolkit now keeps a log of every tool call, so a reviewer can replay a session step by step.',
  'An invented lab published notes on running agents inside a sandbox with no network access.',
  'A made-up survey of teams found that most still read every line an agent writes before shipping it.',
  'The example runner added a limit on how many turns an agent may take before it stops and asks.',
  'One fictional team wrote up how they test prompts the way they test code, with fixtures and diffs.',
  'A made-up release split one large agent into three small ones, each with a single job.',
  'The example editor plug-in now shows which lines came from an agent and which from a person.',
  'An imaginary engineering blog compared two ways of giving agents access to a repository.',
  'A made-up change made the agent explain its plan before touching any file.',
  'Smaller tasks with clear checks still beat long open-ended sessions in every made-up trial.',
  'This matters because the cost of a wrong change grows with every step nobody reviews.',
  'For teams building with agents, the review step is where trust is earned or lost.',
  'It suggests the useful unit of work is a change a person can read in one sitting.',
  'The pattern is worth copying: make the safe path the default, and the risky one deliberate.',
  'It points to evaluation becoming part of the build, not a separate project.',
  'Engineers can try this on a small repository first and measure what changes.',
  'The trade-off is speed against the time it takes to read and trust each result.',
  'None of this replaces judgement; it gives judgement better material to work with.',
  'It is a reminder that tools & tests shape how agents behave as much as prompts do.',
];

const HEADLINES = [
  'A made-up team moves the review step before the merge',
  'The example toolkit logs every tool call for replay',
  'An invented lab runs agents with no network access',
  'A fictional survey: most teams still read every line',
  'The example runner caps how many turns an agent takes',
  'Testing prompts like code, with fixtures and diffs',
  'One large agent split into three small ones',
  'Showing which lines came from an agent',
  'Two ways to give agents a repository, compared',
  'Agents that explain the plan before editing',
];

const SUMMARIES = [
  'A made-up week: review moves earlier, logs get longer and sandboxes get stricter.',
  'Made-up notes on smaller tasks, clearer checks and agents that ask before acting.',
  'A made-up summary: evaluation joins the build and reviews get easier to read.',
  'An invented week of release notes, survey results and one useful pattern to copy.',
];

const SOURCE_TITLES = ['A made-up release note', 'A made-up changelog entry', 'A made-up essay on review loops', 'A made-up survey write-up', 'A made-up conference talk summary', 'A made-up engineering blog post'];

const QUOTES = ['We read every change before it ships, however small it is.', 'The plan comes first, then the edit, then the test.', 'Smaller steps made the reviews faster, not slower.', 'Logs turned out to be the most useful thing we added.'];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** YYYY-MM-DD, `days` from `date`. */
function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const inWords = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m! - 1]} ${y}`;
};

/** Exactly `n` characters (code points) of `text` repeated, ending in a full stop. */
function fit(text: string, n: number): string {
  let out = text;
  while ([...out].length < n) out = `${out} ${text}`;
  const cut = [...out].slice(0, n - 1);
  if (cut.at(-1) === ' ') cut[cut.length - 1] = 'a';
  return `${cut.join('')}.`;
}

function prose(pick: ReturnType<typeof picker>, sentences: number): string {
  return Array.from({ length: sentences }, () => pick(SENTENCES)).join(' ');
}

interface StateFiles {
  section: Value;
  strand: Value;
  sources: Value;
  briefs: Value[];
}

const section = (intro: string): Value => ({ title: 'Writing', description: 'Made-up writing for the preview: weekly briefs on building software with agents.', intro });

const strand = (pick: ReturnType<typeof picker>): Value => ({
  title: 'Agentic Perspectives',
  description: 'A made-up weekly brief on what changed for engineers building with agents.',
  intro: `${prose(pick, 2)}\n\n${prose(pick, 2)}`,
  how_made: `Made-up words: each week an agent reads the *followed sources* below and drafts a brief. ${prose(pick, 1)} The owner edits it, writes the take and approves it before it is published.`,
  note: 'Made-up note: an AI agent drafted this brief from the listed sources; the owner edited and approved it.',
});

const followed = (id: string, name: string, kind: string, homepage: string): Value => ({ id, name, kind, homepage, read: 'feed', checked: '2026-12-08' });

const SOURCES_FEW = [
  followed('example-labs', 'Example Labs news', 'lab-or-tool', 'https://example.com/labs/'),
  followed('example-tools', 'Example Tools changelog', 'lab-or-tool', 'https://example.com/tools/'),
  followed('a-writer', 'A. Writer', 'writer', 'https://example.org/a-writer/'),
  followed('b-writer', 'B. Writer’s notes', 'writer', 'https://example.org/b-writer/'),
  followed('example-digest', 'An example digest', 'other', 'https://example.net/digest/'),
];

const FROM = ['example-labs', 'example-tools', 'a-writer', 'b-writer', 'hand-in'];

function cited(pick: ReturnType<typeof picker>, id: string, date: string, n: number): Value {
  const from = FROM[n % FROM.length]!;
  return { id, title: pick(SOURCE_TITLES), url: `https://example.com/${from}/${date}-${id}`, author: from === 'a-writer' ? 'A. Writer' : from === 'b-writer' ? 'B. Writer' : 'Example Labs', date: addDays(date, -(n % 6)), from };
}

/** A made-up brief for Friday `id`, `items` long; `quotes` adds a quote to the first item. */
function brief(pick: ReturnType<typeof picker>, id: string, items: number, extra: Value = {}, quotes = false): Value {
  const sources = Array.from({ length: items + 1 }, (_, n) => cited(pick, `s${n + 1}`, id, n));
  // Distinct headlines within a brief: consecutive ones from a picked start.
  const start = HEADLINES.indexOf(pick(HEADLINES));
  const list = Array.from({ length: items }, (_, n) => ({
    id: `item-${n + 1}`,
    headline: HEADLINES[(start + n) % HEADLINES.length]!,
    happened: prose(pick, 2),
    matters: prose(pick, 2),
    // Each item cites its own source; the first also cites the last, so one item shows two sources.
    cites: n === 0 ? ['s1', `s${items + 1}`] : [`s${n + 1}`],
    ...(quotes && n === 0 ? { quotes: [{ source: 's1', text: pick(QUOTES) }] } : {}),
  }));
  return {
    id,
    week: { from: addDays(id, -6), to: id },
    title: `Agentic Perspectives: the week to ${inWords(id)}`,
    summary: pick(SUMMARIES),
    items: list,
    take: { by: 'owner', text: `Made-up take. ${prose(pick, 3)}` },
    sources,
    ...extra,
  };
}

const LAST = '2026-12-11';

function first(): StateFiles {
  const pick = picker(5001);
  return { section: section(`Made-up words: ${prose(pick, 2)}`), strand: strand(pick), sources: { generated: '2026-12-10', sources: SOURCES_FEW.slice(0, 3) }, briefs: [brief(pick, LAST, 3)] };
}

function typical(): StateFiles {
  const pick = picker(6001);
  const counts = [3, 4, 5, 3, 4, 5, 4, 5];
  const briefs = counts.map((items, n) => {
    const id = addDays(LAST, -7 * (counts.length - 1 - n));
    const extra = n === counts.length - 1 ? { trying: `Made-up line: ${prose(pick, 1)}` } : {};
    return brief(pick, id, items, extra, n % 2 === 0);
  });
  const intro = `Made-up words: ${prose(pick, 2)} The weekly brief is [Agentic Perspectives](/writing/agentic-perspectives/).`;
  return { section: section(intro), strand: strand(pick), sources: { generated: '2026-12-10', sources: SOURCES_FEW }, briefs };
}

function stress(): StateFiles {
  const pick = picker(7001);
  const long = (n: number) => `https://example.com/${'a-very-long-unbroken-path-segment-'.repeat(3)}${n}?with=a-long-query-string-and-no-break-points-${n}`;
  const sources = Array.from({ length: 12 }, (_, n) => ({
    id: `s${n + 1}`,
    title: n === 0 ? 'A made-up note on <b>bold</b> claims & caveats, with a title long enough to wrap twice on a narrow phone screen' : fit(`${pick(SOURCE_TITLES)} with a very long made-up title`, 160),
    url: long(n + 1),
    author: n % 3 === 0 ? 'A made-up author with a long name, and a co-author, and their team' : 'Example Labs',
    date: addDays(LAST, -(n % 7)),
    from: FROM[n % FROM.length]!,
  }));
  // Quotes at the 30-word limit: s1 across two items (12 + 18 words), s2 in one quote (30 words).
  const words = (n: number) => fit(prose(pick, 6), 400).split(' ').slice(0, n).join(' ').replace(/[.,;:]$/, '');
  const items = Array.from({ length: 5 }, (_, n) => ({
    id: `item-${n + 1}`,
    headline: fit(`${HEADLINES[n * 2]!}, and a made-up headline long enough to reach its budget`, 100),
    happened: fit(prose(pick, 6), 700),
    matters: fit(prose(pick, 6), 700),
    cites: [`s${n + 1}`, `s${n + 6}`, ...(n === 0 ? ['s11', 's2'] : [])],
    ...(n === 0 ? { quotes: [{ source: 's1', text: words(12) }, { source: 's2', text: words(30) }] } : {}),
    ...(n === 1 ? { cites: ['s2', 's7', 's12', 's1'], quotes: [{ source: 's1', text: words(18) }] } : {}),
  }));
  // 80 characters, with a 46-character word that can only wrap anywhere.
  const title = 'Agentic Perspectives: Exampleagentorchestrationframeworkreleasenotes in one week';
  const brief = {
    id: LAST,
    week: { from: addDays(LAST, -6), to: LAST },
    title,
    summary: fit(`Made-up summary. ${prose(pick, 3)}`, 160),
    items,
    take: { by: 'owner', text: fit(`Made-up take. ${prose(pick, 6)}\n\n${prose(pick, 6)}`, 1200) },
    trying: fit(`Made-up line: ${prose(pick, 3)}`, 280),
    sources,
    corrections: [{ date: '2026-12-12', text: fit(`Made-up correction: ${prose(pick, 4)}`, 400) }],
  };
  const kinds = ['lab-or-tool', 'writer', 'other'];
  const followedSources = Array.from({ length: 30 }, (_, n) =>
    followed(`source-${String(n + 1).padStart(2, '0')}`, n % 5 === 0 ? `A made-up source with a very long name that goes on and on, number ${n + 1}` : `Made-up source ${n + 1}`, kinds[n % 3]!, `https://example.org/${'an-unbroken-homepage-path-'.repeat(2)}${n + 1}/`),
  );
  return { section: section(fit(`Made-up words: ${prose(pick, 4)}`, 500)), strand: strand(pick), sources: { generated: '2026-12-10', sources: followedSources }, briefs: [brief] };
}

function short(): StateFiles {
  const pick = picker(8001);
  const one = brief(pick, LAST, 1, { corrections: [{ date: '2026-12-13', text: `Made-up correction: ${prose(pick, 1)}` }] });
  return { section: section(`Made-up words: ${prose(pick, 2)}`), strand: strand(pick), sources: { generated: '2026-12-10', sources: SOURCES_FEW.slice(0, 2) }, briefs: [one] };
}

const BUILDERS: Record<PreviewState, () => StateFiles> = { first, typical, stress, short };

const yaml = (value: unknown) => stringify(value, { lineWidth: 0 });

function write(root: string, path: string, value: unknown): void {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, yaml(value));
}

for (const state of PREVIEW_STATES) {
  const root = join(HERE, state);
  rmSync(root, { recursive: true, force: true });
  const files = BUILDERS[state]();
  write(root, 'data/writing/section.yaml', files.section);
  write(root, 'data/writing/agentic-perspectives/strand.yaml', files.strand);
  write(root, 'data/writing/agentic-perspectives/sources.yaml', files.sources);
  for (const b of files.briefs) write(root, `data/writing/agentic-perspectives/briefs/${b.id}.yaml`, b);
  console.log(`writing-preview: ${state} (${files.briefs.length} brief${files.briefs.length === 1 ? '' : 's'})`);
}
