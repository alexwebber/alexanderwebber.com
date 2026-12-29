// Tests for lib.mjs and usage.mjs's pure functions: `node --test "extensions/house-process/scripts/node/**/*.test.mjs"`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  addedLines,
  branchState,
  checkboxes,
  checkProblems,
  choosePr,
  codeFiles,
  diffLockfiles,
  diffTrees,
  directCommits,
  dueTriggers,
  expandPath,
  findTerms,
  followVerdict,
  maskRoots,
  mergeEnv,
  pairRenamed,
  parseCandidates,
  parseMainLog,
  parseTerms,
  parseTriggers,
  parseWorktrees,
  playwrightCounts,
  readTerms,
  recordProblems,
  repoFromRemote,
  rollup,
  settleChanged,
  sortedJson,
  suitesFor,
  summarisePaths,
  todayIn,
  withExtras,
} from './lib.mjs';
import * as lib from './lib.mjs';
import { logFolderName, sumLog } from '../usage.mjs';

test('repoFromRemote reads https, ssh and the cloud proxy', () => {
  assert.equal(repoFromRemote('https://github.com/acme/site.git'), 'acme/site');
  assert.equal(repoFromRemote('git@github.com:acme/site.git'), 'acme/site');
  assert.equal(repoFromRemote('http://local_proxy@127.0.0.1:41297/git/acme/my.site'), 'acme/my.site');
});

test('expandPath: ~ is home, relative is from the root', () => {
  assert.match(expandPath('~/terms.txt', '/repo'), /terms\.txt$/);
  assert.ok(!expandPath('~/terms.txt', '/repo').startsWith('~'));
  assert.match(expandPath('process/x', '/repo').replaceAll('\\', '/'), /\/repo\/process\/x$/);
});

test('mergeEnv lays extras over the base and removes undefined keys', () => {
  assert.deepEqual(mergeEnv({ A: '1', B: '2' }, { B: undefined, C: 3 }), { A: '1', C: '3' });
});

test('checkboxes skips fenced blocks', () => {
  const body = '- [x] done\n- [ ] todo\n```\n- [ ] in a fence\n```\n* [X] also done';
  assert.deepEqual(checkboxes(body), { ticked: ['done', 'also done'], unticked: ['todo'] });
  assert.deepEqual(checkboxes(null), { ticked: [], unticked: [] });
});

test('triggers: parsed, due and coming', () => {
  const triggers = parseTriggers([{ due: '2026-12-01', task: ' a ' }, { due: '2026-12-20', task: 'b' }, { due: '2027-02-01', task: 'c' }]);
  assert.deepEqual(dueTriggers(triggers, '2026-12-17', 14), { due: [{ due: '2026-12-01', task: 'a' }], soon: [{ due: '2026-12-20', task: 'b' }] });
  assert.throws(() => parseTriggers([{ due: '1 Dec', task: 'x' }]), /YYYY-MM-DD/);
  assert.throws(() => parseTriggers({}), /must be a list/);
});

test('todayIn uses the owner\'s zone, not the machine\'s', () => {
  const lateUtc = new Date('2026-06-30T23:30:00Z');
  assert.equal(todayIn('Europe/London', lateUtc), '2026-07-01');
  assert.equal(todayIn('UTC', lateUtc), '2026-06-30');
});

test('skill candidates: free-text home, next and built', () => {
  const [a, b] = parseCandidates([
    { task: 'x', times: 2, home: 'house-process tips', next: 'slice D' },
    { task: 'y', times: 1, home: 'project', built: '2026-12-01' },
  ]);
  assert.equal(a.next, 'slice D');
  assert.equal(b.built, '2026-12-01');
  assert.throws(() => parseCandidates([{ task: 'z', times: 0, home: 'p' }]), /whole number/);
});

test("main's commits: PR merges, the first commit, allowed shas and a project's allow pass", () => {
  const log =
    '\x1eaaa\x1fp1 p2\x1fme@x\x1fnoreply@github.com\x1f2026-12-01\x1fMerge pull request #5 from acme/b\n' +
    '\x1ebbb\x1fp1\x1fbot@x\x1fbot@x\x1f2026-12-02\x1fdata: publish\ndata/published/a.json\n' +
    '\x1eccc\x1fp1\x1fme@x\x1fme@x\x1f2026-12-03\x1fa direct push\nsrc/a.ts\n' +
    '\x1eddd\x1f\x1fme@x\x1fme@x\x1f2026-09-01\x1finitial\n';
  const commits = parseMainLog(log);
  assert.equal(commits.length, 4);
  assert.deepEqual(commits[1].files, ['data/published/a.json']);
  assert.deepEqual(directCommits(commits).map((c) => c.sha), ['bbb', 'ccc']);
  const allow = (c) => c.authorEmail === 'bot@x' && c.files.every((f) => f.startsWith('data/published/'));
  assert.deepEqual(directCommits(commits, ['ccc'], allow), []);
});

test('worktrees parse, and a new branch is not a merged one', () => {
  const list = parseWorktrees('worktree /r\nHEAD aaa\nbranch refs/heads/main\n\nworktree /r-x\nHEAD bbb\ndetached\n');
  assert.deepEqual(list, [{ path: '/r', head: 'aaa', branch: 'main' }, { path: '/r-x', head: 'bbb' }]);
  const facts = { mergedTips: new Set(['m']), mainLine: new Set(['n', 'm2']), isAncestor: (tip) => tip === 'old' };
  assert.equal(branchState('m', facts), 'merged');
  assert.equal(branchState('n', facts), 'new');
  assert.equal(branchState('old', facts), 'merged');
  assert.equal(branchState('work', facts), 'unmerged');
});

test('choosePr: the open PR, or one merged at this commit, never an old one of the same name', () => {
  const old = { number: 1, state: 'closed', merged_at: '2026-11-01', head: { sha: 'old' } };
  assert.equal(choosePr([old], 'new').pr, undefined);
  assert.deepEqual(choosePr([old], 'old'), { pr: old, mergedHere: true });
  const open = { number: 2, state: 'open', head: { sha: 'new' } };
  assert.deepEqual(choosePr([old, open], 'new'), { pr: open, mergedHere: false });
});

test('rollup: latest run per check, statuses, pending and bad', () => {
  const runs = [
    { id: 1, name: 'test', status: 'completed', conclusion: 'failure', app: { slug: 'github-actions' } },
    { id: 2, name: 'test', status: 'completed', conclusion: 'success', app: { slug: 'github-actions' } },
    { id: 3, name: 'e2e', status: 'in_progress', conclusion: null, app: { slug: 'github-actions' } },
    { id: 4, name: 'lint', status: 'completed', conclusion: 'skipped', app: { slug: 'github-actions' } },
  ];
  const { checks, pending, bad } = rollup(runs, [{ context: 'deploy/preview', state: 'failure' }]);
  assert.equal(checks.length, 4);
  assert.deepEqual(pending.map((c) => c.name), ['e2e']);
  assert.deepEqual(bad.map((c) => c.name), ['deploy/preview']);
  assert.equal(rollup().checks.length, 0);
});

test('followVerdict: a later workflow waits for its grace, then is missing', () => {
  assert.equal(followVerdict({ previous: undefined, run: undefined, sinceMs: 1e9, graceMs: 1 }), 'wait');
  assert.equal(followVerdict({ previous: 'failure', run: undefined, sinceMs: 0, graceMs: 1 }), 'not_expected');
  assert.equal(followVerdict({ previous: 'success', run: undefined, sinceMs: 0, graceMs: 10 }), 'wait');
  assert.equal(followVerdict({ previous: 'success', run: undefined, sinceMs: 11, graceMs: 10 }), 'missing');
  assert.equal(followVerdict({ previous: 'success', run: { status: 'queued' }, sinceMs: 99, graceMs: 10 }), 'wait');
  assert.equal(followVerdict({ previous: 'success', run: { status: 'completed', conclusion: 'success' }, sinceMs: 0, graceMs: 1 }), 'passed');
  assert.equal(followVerdict({ previous: undefined, run: { status: 'completed', conclusion: 'cancelled' }, sinceMs: 0, graceMs: 1 }), 'failed');
});

test('private terms: whole words, phrases, numbers only, skipped files', () => {
  const terms = parseTerms('# a comment\nAnn\n\nRed  Lion\n');
  assert.deepEqual(terms, ['Ann', 'Red  Lion']);
  const places = [
    { where: 'a.md:1', text: 'Annual report', file: 'a.md' },
    { where: 'a.md:2', text: 'met ann at the red\tlion', file: 'a.md' },
    { where: 'gen.md:1', text: 'Ann', file: 'gen.md' },
    { where: 'commit abc message line 1', text: 'for Ann.' },
  ];
  assert.deepEqual(findTerms(terms, places, (file) => file === 'gen.md'), ['a.md:2: term 1', 'a.md:2: term 2', 'commit abc message line 1: term 1']);
});

test('readTerms: the variable, then the file setting, else missing (never the terms in the source)', () => {
  assert.deepEqual(readTerms({}, '/r', { PRIVATE_TERMS: 'a\nb' }), { terms: ['a', 'b'], source: 'the PRIVATE_TERMS variable' });
  assert.match(readTerms({}, '/r', {}).missing, /no file set/);
  assert.match(readTerms({ privateTerms: { file: 'nope/terms.txt' } }, '/r', {}).missing, /terms\.txt$/);
});

test('addedLines numbers the new file', () => {
  const diff = '+++ b/a.ts\n@@ -1,0 +3,2 @@\n+one\n+two\n+++ b/b.ts\n@@ -5 +5 @@\n-old\n+new\n';
  assert.deepEqual(addedLines(diff), [
    { file: 'a.ts', line: 3, text: 'one' },
    { file: 'a.ts', line: 4, text: 'two' },
    { file: 'b.ts', line: 5, text: 'new' },
  ]);
});

test('diffTrees and summarisePaths', () => {
  const diff = diffTrees(new Map([['a', '1'], ['b', '2'], ['c', '3']]), new Map([['a', '1'], ['b', '9'], ['d', '4']]));
  assert.deepEqual(diff, { added: ['d'], removed: ['c'], changed: ['b'], same: 1 });
  assert.deepEqual(summarisePaths(['a.js', 'b.js', 'c.css'], 2), ['a.js', 'b.js', '... and 1 more (all: 2 .js, 1 .css)']);
});

test('diffLockfiles counts removed and changed, not only added', () => {
  const base = JSON.stringify({ packages: { '': {}, 'node_modules/a': { version: '1.0.0' }, 'node_modules/b': { version: '1.0.0' } } });
  const head = JSON.stringify({ packages: { '': {}, 'node_modules/a': { version: '1.1.0' }, 'node_modules/c': { version: '2.0.0' } } });
  assert.deepEqual(diffLockfiles(base, head), {
    added: ['c@2.0.0 (node_modules/c)'],
    removed: ['b@1.0.0 (node_modules/b)'],
    changed: ['a@1.0.0 (node_modules/a) -> 1.1.0'],
  });
});

test('suites: picked by the changed files, in their order', () => {
  const suites = [
    { name: 'unit', when: /^src\// },
    { name: 'e2e', when: (f) => f.startsWith('src/pages/') || f === 'playwright.config.ts' },
    { name: 'py', when: /^ingest\// },
  ];
  assert.deepEqual(suitesFor(suites, ['src/pages/a.astro']).map((s) => s.name), ['unit', 'e2e']);
  assert.deepEqual(suitesFor(undefined, ['x']), []);
  assert.deepEqual(codeFiles(['src/a.ts', 'README.md', '.github/workflows/x.yml', '.specify/x.json', 'package.json']), ['src/a.ts', 'package.json']);
});

test('playwrightCounts per project', () => {
  const report = { suites: [{ specs: [{ tests: [{ projectName: 'phone', status: 'expected' }, { projectName: 'phone', status: 'flaky' }, { projectName: 'desktop', status: 'unexpected' }] }], suites: [{ specs: [{ tests: [{ projectName: 'desktop', status: 'skipped' }] }] }] }] };
  assert.deepEqual(playwrightCounts(report), ['desktop: 0 passed, 1 failed, 1 skipped', 'phone: 2 passed, 0 failed, 0 skipped (1 flaky)']);
});

test('withExtras lays project sections after the named built-in, in order', () => {
  const builtIns = [{ title: 'Git' }, { title: "main's workflows" }, { title: 'Versions' }];
  const out = withExtras(builtIns, [{ title: 'Live freshness', after: "main's" }, { title: 'Evals', after: "main's" }, { title: 'Last' }]);
  assert.deepEqual(out.map((s) => s.title), ['Git', "main's workflows", 'Live freshness', 'Evals', 'Versions', 'Last']);
});

test('usage: each reply counted once, by model, with the first timestamp', () => {
  const line = (id, model, out) => JSON.stringify({ type: 'assistant', timestamp: '2026-12-10T09:00:00Z', message: { id, model, usage: { input_tokens: 10, output_tokens: out, cache_read_input_tokens: 100, cache_creation_input_tokens: 5 } } });
  const text = [JSON.stringify({ type: 'user', timestamp: '2026-12-10T08:59:00Z' }), line('m1', 'opus', 50), line('m1', 'opus', 50), line('m2', 'fable', 20), '{"partial'].join('\n');
  const sum = sumLog(text);
  assert.equal(sum.first, '2026-12-10T08:59:00Z');
  assert.equal(sum.replies, 2);
  assert.equal(sum.output, 70);
  assert.equal(sum.cacheRead, 200);
  assert.equal(sum.byModel.opus.output, 50);
  assert.equal(logFolderName('C:\\Projects\\alexanderwebber.com-home'), 'C--Projects-alexanderwebber-com-home');
});

const recordPr = (over = {}) => ({
  state: 'open',
  draft: false,
  base: { ref: 'main' },
  head: { ref: 'chore/record', repo: { full_name: 'acme/site' } },
  labels: [],
  body: 'Records the after-merge.\n\n- [x] Its own small PR.',
  ...over,
});

test('recordProblems passes a new decision and lessons added or removed', () => {
  const files = [
    { filename: 'decisions/2026-12-20-after-merge-9.md', status: 'added' },
    { filename: 'upstream-candidates/2026-12-20-a-lesson.md', status: 'added' },
    { filename: 'upstream-candidates/2026-12-01-harvested.md', status: 'removed' },
  ];
  assert.deepEqual(recordProblems(recordPr(), files, { repo: 'acme/site' }), []);
});

test('recordProblems keeps edits, rules, code and the project memory for the owner', () => {
  const files = [
    { filename: 'decisions/2026-12-01-old.md', status: 'modified' },
    { filename: 'decisions/README.md', status: 'added' },
    { filename: 'PROJECT_MEMORY.md', status: 'modified' },
    { filename: 'src/page.ts', status: 'modified' },
    { filename: 'decisions/sub/x.md', status: 'added' },
    { filename: 'upstream-candidates/b.md', previous_filename: 'upstream-candidates/a.md', status: 'renamed' },
  ];
  const problems = recordProblems(recordPr(), files, { repo: 'acme/site' });
  assert.equal(problems.length, 7);
  assert.ok(problems.every((p) => p.endsWith("isn't a record")));
});

test('recordProblems refuses drafts, labels, unticked boxes, other bases, forks and empty PRs', () => {
  const pr = recordPr({
    draft: true,
    base: { ref: 'next' },
    head: { ref: 'x', repo: { full_name: 'someone/fork' } },
    labels: [{ name: 'background' }],
    body: '- [ ] Is this right?',
  });
  const problems = recordProblems(pr, [], { repo: 'acme/site' });
  assert.deepEqual(problems, [
    'it is a draft',
    'its base is next, not main',
    'its branch is in another repository',
    'it is labelled background',
    "1 unticked box(es): the owner's to answer",
    'it changes no file',
  ]);
  assert.deepEqual(recordProblems(recordPr({ state: 'closed', merged_at: '2026-12-20' }), [{ filename: 'decisions/a.md', status: 'added' }]), ['it is merged already']);
});

test('recordProblems takes a project\'s own rules, still never a README', () => {
  const paths = [{ match: (p) => p === 'PROJECT_MEMORY.md', statuses: ['modified'] }, { match: /^notes\//, statuses: ['added'] }];
  const files = [
    { filename: 'PROJECT_MEMORY.md', status: 'modified' },
    { filename: 'notes/x.md', status: 'added' },
    { filename: 'notes/README.md', status: 'added' },
  ];
  assert.deepEqual(recordProblems(recordPr(), files, { paths }), ['notes/README.md (added) isn\'t a record']);
});

test('checkProblems: every check green, and at least one', () => {
  assert.deepEqual(checkProblems(rollup([{ id: 1, name: 'gate', status: 'completed', conclusion: 'success' }])), []);
  assert.deepEqual(checkProblems(rollup()), ['no checks have run on its head']);
  assert.deepEqual(
    checkProblems(rollup([
      { id: 1, name: 'gate', status: 'in_progress', conclusion: null },
      { id: 2, name: 'terms', status: 'completed', conclusion: 'failure' },
    ])),
    ['gate: still in_progress', 'terms: failure'],
  );
});

test('lib.d.mts declares exactly what lib.mjs exports', () => {
  const types = readFileSync(new URL('./lib.d.mts', import.meta.url), 'utf8');
  const declared = [...types.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
  assert.deepEqual(declared.sort(), Object.keys(lib).sort());
});

test('maskRoots takes a checkout path out, however it is written', () => {
  const roots = ['C:\\Projects\\app\\.process\\base', 'C:\\Projects\\app'];
  const mask = (text) => maskRoots(text, roots, { windows: true });
  assert.equal(mask('"C:\\\\Projects\\\\app\\\\.process\\\\base\\\\src" c:/projects/app/src'), '"<root>\\\\src" <root>/src');
  assert.equal(mask('C:/Projects/app-two C:/Projects/app'), 'C:/Projects/app-two <root>');
  assert.equal(maskRoots('/home/me/app/x /home/ME/app/x', ['/home/me/app'], { windows: false }), '<root>/x /home/ME/app/x');
});

test('pairRenamed pairs the same content under another hash, and nothing doubtful', () => {
  const before = new Map([['js/start.Ab12Cd34.js', 'h1'], ['js/x.Ab12Cd34.js', 'h2'], ['js/two.aaaaaaaa.js', 'h3'], ['js/two.bbbbbbbb.js', 'h3'], ['a/old.js', 'h4']]);
  const after = new Map([['js/start.Zz98Yy76.js', 'h1'], ['js/x.Zz98Yy76.js', 'changed'], ['js/two.cccccccc.js', 'h3'], ['b/old.js', 'h4']]);
  const diff = pairRenamed(diffTrees(before, after), before, after);
  assert.deepEqual(diff.renamed, [{ from: 'js/start.Ab12Cd34.js', to: 'js/start.Zz98Yy76.js' }]);
  assert.deepEqual(diff.added, ['b/old.js', 'js/two.cccccccc.js', 'js/x.Zz98Yy76.js']);
  assert.equal(diff.removed.length, 4);
});

test('sortedJson ignores key order, never list order', () => {
  assert.equal(sortedJson('{"b":{"y":1,"x":[2,1]},"a":1}'), sortedJson('{ "a": 1, "b": { "x": [2, 1], "y": 1 } }'));
  assert.notEqual(sortedJson('[1,2]'), sortedJson('[2,1]'));
  assert.equal(sortedJson('not json'), 'not json');
});

test('settleChanged moves only files equal once normalised, and no binary one', () => {
  const before = { 'a.js': 'at BASE', 'b.js': 'one', 'c.png': 'BASE\0' };
  const after = { 'a.js': 'at HERE', 'b.js': 'two', 'c.png': 'HERE\0' };
  const from = (files) => (path) => Buffer.from(files[path]);
  const diff = settleChanged({ added: ['x'], removed: [], changed: ['a.js', 'b.js', 'c.png'], same: 3 }, { before: from(before), after: from(after), normalise: { before: (t) => t.replace('BASE', 'R'), after: (t) => t.replace('HERE', 'R') } });
  assert.deepEqual(diff, { added: ['x'], removed: [], changed: ['b.js', 'c.png'], same: 3, masked: ['a.js'] });
});
