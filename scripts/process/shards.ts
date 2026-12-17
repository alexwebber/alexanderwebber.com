/**
 * Splits the page tests into CI's shards by expected duration, not by count.
 *
 * Playwright's own `--shard` cuts the test list into equal counts in project order, so the first shard
 * took nearly every slow phone axe test (186 s against 83 s for the last, on the same 4 workers). Here
 * each shard job lists the tests (`playwright test --list --reporter=json`), and every job computes the
 * same split from `tests/shard-timings.json` (the average time of a test, per file and project, from
 * CI's reports) and runs its part with `--test-list`. A file the timings don't know weighs its
 * project's average.
 *
 *   node scripts/process/shards.ts plan <list.json> <k>/<n> <out.txt>   write shard k's test list
 *   node scripts/process/shards.ts check <list.json> <out.txt>          the listing of that test list
 *                                                                       holds exactly the planned tests
 *   node scripts/process/shards.ts timings <report.json>...             rewrite tests/shard-timings.json
 *                                                                       from CI's shard reports
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const TIMINGS_PATH = 'tests/shard-timings.json';
const SEP = ' › ';

export interface ListedTest {
  project: string;
  file: string;
  titles: string[];
  /** Milliseconds, from a report; absent in a `--list` listing. */
  ms?: number;
  skipped?: boolean;
}

interface Suite {
  title: string;
  file?: string;
  suites?: Suite[];
  specs?: { title: string; tests: { projectName: string; results?: { duration: number; status: string }[] }[] }[];
}

/** Every test in a Playwright JSON listing or report, with its title path below the file. */
export function readTests(report: { suites: Suite[] }): ListedTest[] {
  const out: ListedTest[] = [];
  const walk = (suite: Suite, file: string, titles: string[]) => {
    for (const spec of suite.specs ?? [])
      for (const t of spec.tests) {
        const r = t.results?.at(-1);
        out.push({ project: t.projectName, file, titles: [...titles, spec.title], ms: r?.duration, skipped: r?.status === 'skipped' });
      }
    for (const child of suite.suites ?? []) walk(child, file, [...titles, child.title]);
  };
  for (const s of report.suites) walk(s, s.file!, []);
  return out;
}

export const lineOf = (t: ListedTest) => `[${t.project}]${SEP}${t.file}${SEP}${t.titles.join(SEP)}`;

/**
 * `files`: the average milliseconds of a test, by project and file, skipped tests included (they take
 * next to nothing, and a file skipped on one project should weigh nothing there). `slow`: each test of
 * SLOW_MS or more by its own time, since a file's few slow tests (an axe sweep, a chart page) would
 * otherwise land in one shard by chance; the file's average leaves them out.
 */
export interface Timings {
  files: Record<string, number>;
  slow: Record<string, number>;
}
export const SLOW_MS = 3000;
const fileKey = (t: ListedTest) => `${t.project} ${t.file}`;
const round = (ms: number) => Math.round(ms / 10) * 10;
const sorted = (entries: [string, number][]) => Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));

export function timingsFrom(tests: ListedTest[]): Timings {
  const sums: Record<string, { ms: number; n: number }> = {};
  const slow: [string, number][] = [];
  for (const t of tests) {
    if (t.ms === undefined) continue;
    if (t.ms >= SLOW_MS) slow.push([lineOf(t), round(t.ms)]);
    else {
      const s = (sums[fileKey(t)] ??= { ms: 0, n: 0 });
      s.ms += t.ms;
      s.n++;
    }
  }
  return { files: sorted(Object.entries(sums).map(([k, s]) => [k, round(s.ms / s.n)])), slow: sorted(slow) };
}

/**
 * Splits the tests into `n` shards of about equal expected time. A `--test-list` line selects every test
 * whose title path starts with its own, so tests whose paths are equal or one a prefix of another go to
 * the same shard. Deterministic: every shard job computes the same split.
 */
export function plan(tests: ListedTest[], timings: Timings, n: number): ListedTest[][] {
  for (const t of tests)
    if (t.titles.some((title) => title.includes('›')))
      throw new Error(`a title holds "›", which --test-list reads as a separator: ${lineOf(t)}`);
  const projectAverage: Record<string, number> = {};
  for (const project of new Set(tests.map((t) => t.project))) {
    const known = Object.entries(timings.files).filter(([k]) => k.startsWith(`${project} `)).map(([, ms]) => ms);
    projectAverage[project] = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1000;
  }
  const weight = (t: ListedTest) => timings.slow[lineOf(t)] ?? timings.files[fileKey(t)] ?? projectAverage[t.project];

  // Group by line; then fold in any group whose line is a prefix of another's.
  const groups = new Map<string, ListedTest[]>();
  for (const t of tests) groups.set(lineOf(t), [...(groups.get(lineOf(t)) ?? []), t]);
  const lines = [...groups.keys()].sort();
  for (let i = lines.length - 1; i >= 0; i--) {
    const longer = lines[i];
    const prefix = lines.find((l) => l !== longer && longer.startsWith(l + SEP));
    if (prefix && groups.has(longer)) {
      groups.set(prefix, [...groups.get(prefix)!, ...groups.get(longer)!]);
      groups.delete(longer);
    }
  }

  const ordered = [...groups.entries()]
    .map(([line, ts]) => ({ line, ts, ms: ts.reduce((a, t) => a + weight(t), 0) }))
    .sort((a, b) => b.ms - a.ms || a.line.localeCompare(b.line));
  const shards = Array.from({ length: n }, () => ({ ms: 0, tests: [] as ListedTest[] }));
  for (const g of ordered) {
    const least = shards.reduce((min, s) => (s.ms < min.ms ? s : min));
    least.ms += g.ms;
    least.tests.push(...g.ts);
  }
  return shards.map((s) => s.tests);
}

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

function main(args: string[]) {
  const [mode, ...rest] = args;
  if (mode === 'plan') {
    const [listPath, shard, out] = rest;
    const m = /^(\d+)\/(\d+)$/.exec(shard ?? '');
    if (!listPath || !m || !out) throw new Error('usage: shards.ts plan <list.json> <k>/<n> <out.txt>');
    const [k, n] = [Number(m[1]), Number(m[2])];
    const all = readTests(read(listPath));
    const shards = plan(all, read(TIMINGS_PATH), n);
    const mine = shards[k - 1];
    writeFileSync(out, [...new Set(mine.map(lineOf))].join('\n') + '\n');
    const timings: Timings = read(TIMINGS_PATH);
    const unknown = new Set(all.filter((t) => timings.files[fileKey(t)] === undefined).map(fileKey));
    console.log(`shard ${k}/${n}: ${mine.length} of ${all.length} tests (sizes ${shards.map((s) => s.length).join(', ')})`);
    if (unknown.size) console.log(`not in ${TIMINGS_PATH}, so weighed at their project's average: ${[...unknown].join(', ')}`);
  } else if (mode === 'check') {
    const [listPath, out] = rest;
    if (!listPath || !out) throw new Error('usage: shards.ts check <list.json> <out.txt>');
    const want = new Set(readFileSync(out, 'utf8').split('\n').filter(Boolean));
    const got = readTests(read(listPath)).map(lineOf);
    const extra = got.filter((l) => !want.has(l));
    const missing = [...want].filter((l) => !got.includes(l));
    if (extra.length || missing.length) {
      for (const l of missing) console.error(`planned but not selected: ${l}`);
      for (const l of extra) console.error(`selected but not planned: ${l}`);
      process.exit(1);
    }
    console.log(`check: the test list selects exactly its ${got.length} planned tests`);
  } else if (mode === 'timings') {
    if (!rest.length) throw new Error('usage: shards.ts timings <report.json>...');
    const timings = timingsFrom(rest.flatMap((p) => readTests(read(p))));
    writeFileSync(TIMINGS_PATH, JSON.stringify(timings, null, 2) + '\n');
    console.log(`${TIMINGS_PATH}: ${Object.keys(timings.files).length} file and project averages, ${Object.keys(timings.slow).length} slow tests`);
  } else {
    throw new Error('usage: shards.ts plan|check|timings ... (see the comment at the top)');
  }
}

// Run from the command line, not when a test imports it.
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/process/shards.ts')) main(process.argv.slice(2));
