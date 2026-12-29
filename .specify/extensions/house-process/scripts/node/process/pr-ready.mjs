#!/usr/bin/env node
// The PR routine's checks for the current branch (speckit.house-process.pr-ready): a private-term
// search, a lockfile comparison, the tests for the files the branch touched (or the project's whole
// suites), a comparison of the build output with the branch's base on main, the project's own
// sections, and the PR's own checks once it exists.
//
//   node .specify/extensions/house-process/scripts/node/process/pr-ready.mjs [--suites[=all]] [--no-build-diff] [--reuse-build]
//
// Private terms: the PRIVATE_TERMS variable, else the file PRIVATE_TERMS_FILE or the hooks'
// `privateTerms.file` names (kept outside the repo). Added lines, changed file names, commit messages
// and the PR body are searched; a match prints its place and the term's number, never the term. With
// no term list in a cloud session (no secrets there, by design), CI's term check decides: the hooks'
// `privateTerms.ciCheck` names it, and this reads it on the PR. Anywhere else a missing list fails.
//
// Tests: by default the touched files' only (the hooks' `touchedTests`, else `vitest related` over the
// changed code); the PR's checks run the full suites. --suites runs the hooks' `suites` that the
// branch's changes call for instead (=all runs every one).
//
// Build output: the base commit (merge-base with origin/main) is built in a temporary worktree under
// .process/base/ (kept out of git through .git/info/exclude), the branch in place (kept with
// --reuse-build if no suite ran), and every file under the hooks' `build.output` compared. A text file
// that differs only by its checkout's own path, by a file name's hash that follows from it, by a JSON file's key order, or by what the
// hooks' `build.normalise` takes out, counts as identical, and the count says how many did.
//
// Exits 1 when something needs action. With no PR yet it says "no PR checks yet", never "checks green".
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix, resolve } from 'node:path';
import {
  addedLines,
  choosePr,
  codeFiles,
  commitChecks,
  diffLockfiles,
  diffTrees,
  findTerms,
  hashTree,
  loadContext,
  makeReport,
  maskRoots,
  mergeEnv,
  nameMatches,
  pairRenamed,
  playwrightCounts,
  readTerms,
  settleChanged,
  sortedJson,
  suitesFor,
  summarisePaths,
  tail,
  withExtras,
} from './lib.mjs';

const ctx = await loadContext();
const { root, repo, hooks, git, ghApi, cloud } = ctx;
const report = makeReport();
const args = new Set(process.argv.slice(2));
const LIST_LIMIT = 15;
/** Above this many files, `vitest related` gives way to the whole unit suite (a shell line's length). */
const RELATED_LIMIT = 150;
const WORKTREE = join(root, '.process', 'base');

git('fetch', '--quiet');
const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
const head = git('rev-parse', 'HEAD');
const base = git('merge-base', 'HEAD', 'origin/main');
const changed = git('diff', '--name-only', base, 'HEAD').split('\n').filter(Boolean);
console.log(`# ${branch}: ${git('rev-list', '--count', `${base}..HEAD`)} commit(s) on ${base.slice(0, 7)}${cloud ? ' (cloud session)' : ''}`);
if (git('status', '--porcelain') !== '') report.flag(false, 'Uncommitted changes: they are not checked. Commit first.');

const owner = repo.split('/')[0];
const { pr, mergedHere } = choosePr(ghApi(`repos/${repo}/pulls?head=${owner}:${encodeURIComponent(branch)}&state=all&per_page=20`), head);

/** How the private terms were checked: here, by CI's check, or not at all. */
let terms = 'here';
/** The last step's output, for a summary line read from it. */
let lastOutput = '';

/** Runs a shell command; prints pass or fail, and the output's tail on failure. */
function step({ label, command, cwd = root, env }) {
  const started = Date.now();
  const result = spawnSync(command, { cwd, env: mergeEnv(process.env, hooks.env, env), shell: true, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  lastOutput = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  const ok = result.status === 0;
  report.flag(ok, `${label}: ${ok ? 'passed' : `failed (exit ${result.status ?? result.signal})`}, ${Math.round((Date.now() - started) / 1000)} s`);
  if (!ok) for (const line of tail(lastOutput, 15)) console.log(`      ${line}`);
  return ok;
}

/** Runs steps in order, stopping at the first that fails; a Playwright step prints its counts. */
function steps(list) {
  for (const s of list) {
    if (!s.playwright) {
      if (!step(s)) return false;
      continue;
    }
    const reportFile = join(tmpdir(), `pr-ready-playwright-${process.pid}.json`);
    rmSync(reportFile, { force: true });
    const ok = step({ ...s, env: { ...s.env, PLAYWRIGHT_JSON_OUTPUT_FILE: reportFile } });
    if (existsSync(reportFile)) for (const line of playwrightCounts(JSON.parse(readFileSync(reportFile, 'utf8')))) console.log(`      ${line}`);
    if (!ok) return false;
  }
  return true;
}

/**
 * The hooks' `prepare` steps (generated types, `svelte-kit sync`), once, before any test: a fresh
 * clone or worktree has none of the generated files, and a test run without them fails to load
 * (a private project's, 18 Dec). False when one fails, so no test runs on a broken footing.
 */
let preparedOk;
function prepared() {
  preparedOk ??= (hooks.prepare ?? []).length === 0 || steps(hooks.prepare);
  return preparedOk;
}

const suitesArg = [...args].find((a) => a === '--suites' || a.startsWith('--suites='));
const suites = !suitesArg ? [] : suitesArg === '--suites=all' ? (hooks.suites ?? []) : suitesFor(hooks.suites, changed);
const sectionCtx = { ...ctx, report, base, head, branch, changed, pr, step, steps };

const builtIns = [
  {
    title: 'Private terms',
    run: () => {
      const list = readTerms(hooks, root);
      if (!list.terms) {
        if (cloud && hooks.privateTerms?.ciCheck) {
          terms = 'ci';
          console.log("  No term list in a cloud session (no secrets there): CI's check decides, read under PR checks.");
        } else {
          terms = 'missing';
          report.flag(false, `No term list at ${list.missing}: set PRIVATE_TERMS_FILE, or run where the list is. Not checked.`);
        }
        return;
      }
      const places = [
        ...addedLines(git('diff', '--no-color', '--unified=0', base, 'HEAD')).map((l) => ({ where: `${l.file}:${l.line}`, text: l.text, file: l.file })),
        ...changed.map((file) => ({ where: `file name ${file}`, text: file })),
      ];
      for (const record of git('log', '--format=%h%x00%B%x1e', `${base}..HEAD`).split('\x1e')) {
        const [hash, message] = record.trim().split('\0');
        if (hash && message) message.split('\n').forEach((text, i) => places.push({ where: `commit ${hash} message line ${i + 1}`, text }));
      }
      if (pr) String(pr.body ?? '').split('\n').forEach((text, i) => places.push({ where: `PR #${pr.number} body line ${i + 1}`, text }));
      const found = findTerms(list.terms, places, hooks.privateTerms?.skip);
      for (const line of found) report.flag(false, line);
      report.flag(found.length === 0, `${list.terms.length} terms from ${list.source}, over ${places.length} lines: ${found.length} match(es)`);
    },
  },
  {
    title: 'Lockfile (against the base on main)',
    run: () => {
      if (!changed.includes('package-lock.json')) {
        console.log('  package-lock.json unchanged.');
        return;
      }
      const diff = diffLockfiles(git('show', `${base}:package-lock.json`), git('show', 'HEAD:package-lock.json'));
      for (const [title, list] of [['Added', diff.added], ['Removed', diff.removed], ['Changed', diff.changed]]) {
        if (list.length === 0) continue;
        console.log(`  ${title}:`);
        for (const line of summarisePaths(list, LIST_LIMIT)) console.log(`    ${line}`);
      }
      // A removal or change is sometimes meant (an upgrade): flagged so the PR says why.
      report.flag(
        diff.removed.length + diff.changed.length === 0,
        `${diff.added.length} added, ${diff.removed.length} removed, ${diff.changed.length} changed${diff.removed.length + diff.changed.length ? ': say why in the PR, or rebuild from main\'s lockfile' : ''}`,
      );
    },
  },
  suitesArg
    ? {
        title: 'Suites',
        run: () => {
          console.log(`  For this branch's changes: ${suites.map((s) => s.name).join(', ') || 'none'}`);
          if (suites.length > 0 && !prepared()) return;
          for (const suite of suites) steps(suite.steps);
        },
      }
    : {
        title: "Touched files' tests",
        run: () => {
          const present = changed.filter((file) => existsSync(join(root, file)));
          const own = hooks.touchedTests?.(present, sectionCtx);
          /** Whether any test ran, for the Node version note. */
          let ran = false;
          if (own) {
            ran = own.length > 0;
            if (ran && !prepared()) console.log('  Tests not run: a preparation step failed.');
            else if (ran) steps(own);
          } else {
            const files = codeFiles(present);
            const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs');
            ran = files.length > 0 && existsSync(vitest);
            if (files.length === 0) console.log('  No code changed: nothing to run.');
            else if (!existsSync(vitest)) console.log('  No Vitest here and no touchedTests hook: the PR\'s checks decide.');
            else if (!prepared()) console.log('  Tests not run: a preparation step failed.');
            else if (files.length > RELATED_LIMIT) step({ label: `npm test (${files.length} files changed)`, command: 'npm test' });
            else if (step({ label: 'vitest related', command: `node "${vitest}" related --run ${files.map((f) => `"${f}"`).join(' ')}` })) {
              const summary = /Test Files\s+(.+)/.exec(lastOutput)?.[1] ?? (/No test files found|No affected test files/.test(lastOutput) ? 'no test files' : undefined);
              if (summary) console.log(`      ${summary.trim()}`);
            }
          }
          const nvmrc = join(root, '.nvmrc');
          if (ran && existsSync(nvmrc) && process.versions.node.split('.')[0] !== readFileSync(nvmrc, 'utf8').trim().replace(/^v/, '').split('.')[0]) {
            console.log(`  Node ${process.versions.node} here, ${readFileSync(nvmrc, 'utf8').trim()} in .nvmrc: the PR's checks decide.`);
          }
          const covered = new Set(hooks.touchedSuites ?? ['unit']);
          const left = suitesFor(hooks.suites, changed).filter((s) => !covered.has(s.name));
          if (left.length > 0) console.log(`  Left to the PR's checks: ${left.map((s) => s.name).join(', ')} (--suites runs them here).`);
        },
      },
  {
    title: `Build output against ${base.slice(0, 7)}`,
    run: () => {
      if (args.has('--no-build-diff')) {
        console.log('  Skipped (--no-build-diff).');
        return;
      }
      if (!hooks.build?.command || !hooks.build?.output) {
        console.log('  No build to compare (hooks build.command and build.output).');
        return;
      }
      // The base is built inside the repo, so it finds the project's node_modules by walking up.
      const exclude = join(resolve(root, git('rev-parse', '--git-common-dir')), 'info', 'exclude');
      mkdirSync(join(exclude, '..'), { recursive: true });
      if (!existsSync(exclude) || !readFileSync(exclude, 'utf8').split(/\r?\n/).includes('/.process/')) appendFileSync(exclude, '\n/.process/\n');
      if (existsSync(WORKTREE)) git('worktree', 'remove', '--force', WORKTREE);
      git('worktree', 'add', '--detach', '--quiet', WORKTREE, base);
      try {
        const build = { label: 'build', command: hooks.build.command, env: hooks.build.env };
        // With the branch's node_modules, a dependency bump read "269 identical" while the bundle had
        // changed: when the lockfile changed, the base gets its own install first (found before the
        // repo's by the walk up).
        const lockfileChanged = changed.includes('package-lock.json');
        if (lockfileChanged && maskRoots(hooks.build.command, [root]).includes('<root>')) {
          report.flag(false, "build.command names a tool by its path in this checkout, so both sides build with this branch's version: name it from the folder the build runs in (process/hooks.ts).");
        }
        if (lockfileChanged && !step({ label: `npm ci for ${base.slice(0, 7)} (the lockfile changed)`, command: 'npm ci --no-audit --no-fund --loglevel=error', cwd: WORKTREE })) return;
        if (!step({ ...build, label: `build of ${base.slice(0, 7)}`, cwd: WORKTREE })) return;
        const reuse = args.has('--reuse-build') && suites.length === 0 && existsSync(join(root, hooks.build.output));
        if (!reuse && !step({ ...build, label: 'build of this branch' })) return;
        const [was, now] = [join(WORKTREE, hooks.build.output), join(root, hooks.build.output)];
        const own = (text, path) => {
          const out = hooks.build.normalise?.(text, path) ?? text;
          return path.endsWith('.json') ? sortedJson(out) : out;
        };
        const [wasTree, nowTree] = [hashTree(was), hashTree(now)];
        const paired = pairRenamed(diffTrees(wasTree, nowTree), wasTree, nowTree);
        const renames = (text) => paired.renamed.reduce((t, r) => t.replaceAll(posix.basename(r.from), posix.basename(r.to)), text);
        const diff = settleChanged(paired, {
          before: (path) => readFileSync(join(was, path)),
          after: (path) => readFileSync(join(now, path)),
          normalise: {
            // The base finds the repo's node_modules two folders up; its paths there mean the same place.
            before: (text, path) => own(renames(maskRoots(text, [WORKTREE, root]).replaceAll('../../node_modules/', 'node_modules/')), path),
            after: (text, path) => own(maskRoots(text, [root]), path),
          },
        });
        const settled = diff.masked.length + diff.renamed.length;
        const how = settled ? ` (${settled} of them but for the build folder's path or key order${hooks.build.normalise ? ' or what build.normalise takes out' : ''})` : '';
        console.log(`  ${diff.same + settled} identical${how}, ${diff.changed.length} changed, ${diff.added.length} added, ${diff.removed.length} removed`);
        for (const [label, paths] of [['Changed', diff.changed], ['Added', diff.added], ['Removed', diff.removed]]) {
          if (paths.length === 0) continue;
          console.log(`  ${label}:`);
          for (const line of summarisePaths(paths, LIST_LIMIT)) console.log(`    ${line}`);
        }
      } finally {
        git('worktree', 'remove', '--force', WORKTREE);
        rmSync(WORKTREE, { recursive: true, force: true });
      }
    },
  },
  {
    title: 'PR checks',
    run: () => {
      if (!pr) {
        console.log(`  No PR for this branch yet, so no PR checks yet: run again once it's open, until every check is green.${terms === 'ci' ? " CI's term check is read then." : ''}`);
        return;
      }
      if (mergedHere) console.log(`  #${pr.number} is already merged at this commit; its checks still count:`);
      else if (pr.head.sha !== head) report.flag(false, `#${pr.number}'s head is ${pr.head.sha.slice(0, 7)}, this branch is at ${head.slice(0, 7)}: push, then run again.`);
      const { checks, pending, bad } = commitChecks(repo, pr.head.sha);
      if (checks.length === 0) {
        report.flag(false, `#${pr.number}: no checks yet (just pushed?): run again in a minute.`);
        return;
      }
      report.flag(bad.length === 0 && pending.length === 0, `#${pr.number}: ${checks.length} checks, ${pending.length} pending, ${bad.length} not green`);
      for (const c of [...pending, ...bad]) console.log(`    - ${c.name}: ${c.detail}`);
      if (terms === 'ci') {
        const term = checks.filter((c) => nameMatches(hooks.privateTerms.ciCheck, c.name));
        if (term.length === 0) report.flag(false, `No check matching ${hooks.privateTerms.ciCheck} on #${pr.number}: the private terms are unchecked.`);
        else report.flag(term.every((c) => c.state === 'green'), `Private terms, by CI's check: ${term.map((c) => `${c.name} ${c.detail}`).join(', ')}`);
      }
    },
  },
];

for (const s of withExtras(builtIns, hooks.sections?.['pr-ready'])) {
  await report.section(s.title, () => s.run(sectionCtx));
}

const termsWord = { here: 'no private terms', ci: pr ? "private terms passed CI's check" : "private terms left to CI's check (no PR yet)", missing: 'private terms NOT checked' }[terms];
const checksWord = pr ? 'PR checks green' : 'local checks passed; no PR checks yet';
console.log(report.attention ? '\n! Something needs action (lines starting with "!").' : `\nReady: ${termsWord}, ${checksWord}.`);
process.exit(report.attention ? 1 : 0);
