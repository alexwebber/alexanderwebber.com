// Shared helpers for the house process scripts (session-start, pr-ready, after-merge). Node 22 or
// later and `git` and `gh` on the PATH, nothing else: no npm packages of their own (the project's
// `yaml` is borrowed for its YAML files), no PowerShell, no Windows paths, and GitHub over REST only
// (`gh api`), since `gh pr` and `gh issue` fail in a cloud session (CLOUD.md, gap 1).
//
// What belongs to one project (its live address, build, packages, holds, extra sections) comes from
// its hooks file, `process/hooks.ts` (or `.mjs`): see templates/process/hooks.ts. Pure functions are
// exported for lib.test.mjs (`node --test`).
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** A cloud session (Claude Code on the web, or a scheduled run): some sections can't run there. */
export const CLOUD = Boolean(process.env.CLAUDE_CODE_REMOTE);

// --- Running things ------------------------------------------------------------------------------

export function firstLine(text) {
  return String(text).split(/\r?\n/, 1)[0] ?? '';
}

/** Runs a command and returns its stdout. Throws with the command's first stderr line on failure. */
export function run(cmd, args, cwd) {
  try {
    return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 });
  } catch (error) {
    const stderr = String(error.stderr ?? '').trim();
    throw new Error(`${cmd} ${args[0] ?? ''} failed: ${firstLine(stderr) || error.message}`);
  }
}

/** Whether a command can be started at all (on the PATH). */
export function has(cmd, args = ['--version']) {
  const result = spawnSync(cmd, args, { stdio: 'ignore' });
  return !result.error;
}

/** The environment for a child: `base` with `extra` laid over it, and keys set to undefined removed. */
export function mergeEnv(base, ...extras) {
  const env = { ...base };
  for (const extra of extras) {
    for (const [key, value] of Object.entries(extra ?? {})) {
      if (value === undefined || value === null) delete env[key];
      else env[key] = String(value);
    }
  }
  return env;
}

/** "owner/name" from a remote URL: https, ssh, or the cloud's proxy (`http://...@127.0.0.1:port/git/owner/name`). */
export function repoFromRemote(url) {
  const match = /[/:]([^/:]+)\/([^/]+?)(?:\.git)?\/?$/.exec(String(url).trim());
  if (!match) throw new Error(`can't read owner/name from the remote ${url}`);
  return `${match[1]}/${match[2]}`;
}

/** `~` is the home folder; a relative path is from the repository's root. */
export function expandPath(path, root) {
  if (path === '~' || path.startsWith('~/') || path.startsWith('~\\')) return join(homedir(), path.slice(1));
  return isAbsolute(path) ? path : resolve(root, path);
}

// --- GitHub over REST ----------------------------------------------------------------------------

/** One REST call through `gh api` (GET unless fields say otherwise), parsed. */
export function ghApi(path) {
  return JSON.parse(run('gh', ['api', path]));
}

/** Every page of a list route (up to `maxPages` of 100). `key` names the list in a wrapped answer. */
export function ghApiAll(path, { maxPages = 5, key } = {}) {
  const out = [];
  for (let page = 1; page <= maxPages; page++) {
    const sep = path.includes('?') ? '&' : '?';
    const answer = ghApi(`${path}${sep}per_page=100&page=${page}`);
    const items = key ? answer[key] : answer;
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

// --- The context every script starts from ----------------------------------------------------------

const HOOK_FILES = ['process/hooks.ts', 'process/hooks.mjs', 'process/hooks.js'];

/** The project's hooks (its `process/hooks.*` default export), or {} with the reason. */
export async function loadHooks(root) {
  for (const file of HOOK_FILES) {
    const path = join(root, file);
    if (!existsSync(path)) continue;
    const module = await import(pathToFileURL(path).href);
    return { hooks: module.default ?? {}, file };
  }
  return { hooks: {}, file: undefined };
}

/**
 * The repository root, its GitHub name, the hooks and the helpers each section gets. The root is the
 * working tree the script was started in (a worktree is its own root).
 */
export async function loadContext() {
  const root = run('git', ['rev-parse', '--show-toplevel']).trim();
  const { hooks, file } = await loadHooks(root);
  const repo = hooks.repo ?? repoFromRemote(run('git', ['remote', 'get-url', 'origin'], root));
  const git = (...args) => run('git', args, root).trim();
  return { root, repo, hooks, hooksFile: file, cloud: CLOUD, git, ghApi, ghApiAll, run };
}

/** Reads a YAML file with the project's own `yaml` package (every house project has it). */
export function readYaml(root, file) {
  let yaml;
  try {
    yaml = createRequire(join(root, 'package.json'))('yaml');
  } catch {
    throw new Error(`reading ${file} needs the yaml package in this project (npm i -D yaml)`);
  }
  return yaml.parse(readFileSync(join(root, file), 'utf8'), { version: '1.2', schema: 'core' }) ?? [];
}

// --- The report ----------------------------------------------------------------------------------

/**
 * Lines and sections. A line needing action starts with "!", and `attention` remembers there was
 * one, so the script exits 1. A section that throws prints UNAVAILABLE with the reason, and the rest
 * carry on.
 */
export function makeReport() {
  const report = {
    attention: false,
    flag(ok, text) {
      if (!ok) report.attention = true;
      console.log(`${ok ? ' ' : '!'} ${text}`);
      return ok;
    },
    /** A "!" line that doesn't fail the run (session-start's reminders). */
    note(ok, text) {
      console.log(`${ok ? ' ' : '!'} ${text}`);
    },
    async section(title, body) {
      console.log(`\n## ${title}`);
      try {
        await body();
      } catch (error) {
        console.log(`  UNAVAILABLE: ${firstLine(error.message)}`);
      }
    },
  };
  return report;
}

/**
 * The built-in sections with the project's own laid in: each extra goes after the built-in section
 * whose title starts with its `after`, or at the end. Extras keep their order.
 */
export function withExtras(builtIns, extras = []) {
  const out = [...builtIns];
  for (const extra of extras) {
    const at = extra.after ? out.findIndex((s) => s.title.startsWith(extra.after)) : -1;
    if (at < 0) out.push(extra);
    else {
      let i = at + 1;
      while (i < out.length && out[i].extraOf === extra.after) i++;
      out.splice(i, 0, { ...extra, extraOf: extra.after });
    }
  }
  return out;
}

// --- PR confirmation boxes -----------------------------------------------------------------------

/** The task-list boxes in a PR body, outside code fences. */
export function checkboxes(body) {
  const boxes = { ticked: [], unticked: [] };
  let fenced = false;
  for (const line of String(body ?? '').split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const match = /^\s*[-*] \[([ xX])\] (.*)$/.exec(line);
    if (match) (match[1] === ' ' ? boxes.unticked : boxes.ticked).push(match[2].trim());
  }
  return boxes;
}

// --- Dated triggers (process/triggers.yaml) and skill candidates ---------------------------------

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** process/triggers.yaml, parsed: a list of `due` (YYYY-MM-DD) and `task`. */
export function parseTriggers(data) {
  if (!Array.isArray(data)) throw new Error('process/triggers.yaml must be a list');
  return data.map((entry, i) => {
    if (typeof entry?.due !== 'string' || !DATE.test(entry.due)) throw new Error(`trigger ${i + 1}: "due" must be a YYYY-MM-DD date`);
    if (typeof entry.task !== 'string' || entry.task.trim() === '') throw new Error(`trigger ${i + 1}: "task" is missing`);
    return { due: entry.due, task: entry.task.trim() };
  });
}

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Triggers due on or before `today`, and those due within `aheadDays` after it. */
export function dueTriggers(triggers, today, aheadDays) {
  const horizon = addDays(today, aheadDays);
  const sorted = [...triggers].sort((a, b) => a.due.localeCompare(b.due));
  return { due: sorted.filter((t) => t.due <= today), soon: sorted.filter((t) => t.due > today && t.due <= horizon) };
}

/** Today's date (YYYY-MM-DD) in a time zone, the owner's rather than the machine's (a cloud runs on UTC). */
export function todayIn(timeZone, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/**
 * process/skill-candidates.yaml, parsed: tasks done by hand without a skill. `home` is where the
 * skill would live (free text), `next` the work that next needs it, `built` the day it was built.
 */
export function parseCandidates(data) {
  if (!Array.isArray(data)) throw new Error('process/skill-candidates.yaml must be a list');
  return data.map((entry, i) => {
    if (typeof entry?.task !== 'string' || entry.task.trim() === '') throw new Error(`candidate ${i + 1}: "task" is missing`);
    if (!Number.isInteger(entry.times) || entry.times < 1) throw new Error(`candidate ${i + 1}: "times" must be a whole number, at least 1`);
    if (typeof entry.home !== 'string' || entry.home.trim() === '') throw new Error(`candidate ${i + 1}: "home" is missing`);
    if (entry.next !== undefined && (typeof entry.next !== 'string' || entry.next.trim() === '')) throw new Error(`candidate ${i + 1}: "next" must be text`);
    if (entry.built !== undefined && (typeof entry.built !== 'string' || !DATE.test(entry.built))) throw new Error(`candidate ${i + 1}: "built" must be a YYYY-MM-DD date`);
    return {
      task: entry.task.trim(),
      times: entry.times,
      home: entry.home.trim(),
      ...(entry.next ? { next: entry.next.trim() } : {}),
      ...(entry.built ? { built: entry.built } : {}),
    };
  });
}

// --- main's commits ------------------------------------------------------------------------------

export const MAIN_LOG_FORMAT = '--format=%x1e%H%x1f%P%x1f%ae%x1f%ce%x1f%cs%x1f%s';

/** The commits from `git log --first-parent --name-only` with MAIN_LOG_FORMAT. */
export function parseMainLog(text) {
  return text
    .split('\x1e')
    .filter((block) => block.trim())
    .map((block) => {
      const [head = '', ...rest] = block.split('\n');
      const [sha = '', parents = '', authorEmail = '', committerEmail = '', date = '', subject = ''] = head.trim().split('\x1f');
      return { sha, parents: parents ? parents.split(' ') : [], authorEmail, committerEmail, date, subject, files: rest.map((f) => f.trim()).filter(Boolean) };
    });
}

/** GitHub's merge of a pull request. */
export function isPrMerge(commit) {
  return commit.parents.length === 2 && commit.committerEmail === 'noreply@github.com' && /^Merge pull request #\d+ /.test(commit.subject);
}

/**
 * The commits on main that came neither through a PR nor as the parentless first commit, nor are in
 * `allowed` (shas), nor pass the project's `allow` (a bot's data commit, say).
 */
export function directCommits(commits, allowed = [], allow = () => false) {
  const shas = new Set(allowed);
  return commits.filter((c) => c.parents.length > 0 && !shas.has(c.sha) && !isPrMerge(c) && !allow(c));
}

// --- Branches and worktrees ----------------------------------------------------------------------

/** `git worktree list --porcelain`, as path, branch and head. */
export function parseWorktrees(text) {
  return text
    .split(/\r?\n\r?\n/)
    .filter((block) => block.trim())
    .map((block) => {
      const lines = block.split(/\r?\n/);
      const value = (key) => lines.find((l) => l.startsWith(`${key} `))?.slice(key.length + 1);
      const branch = value('branch')?.replace(/^refs\/heads\//, '');
      return { path: value('worktree') ?? '', head: value('HEAD') ?? '', ...(branch ? { branch } : {}) };
    });
}

/**
 * Whether a branch's tip is merged, new or unmerged. A tip a merged PR had is merged. A tip on main's
 * own first-parent line is a branch made from main with no commits yet: new (a session starting),
 * never merged, so it is kept. Otherwise a tip that is an ancestor of origin/main is merged.
 */
export function branchState(tip, { mergedTips, mainLine, isAncestor }) {
  if (mergedTips.has(tip)) return 'merged';
  if (mainLine.has(tip)) return 'new';
  return isAncestor(tip) ? 'merged' : 'unmerged';
}

// --- Pull requests and their checks --------------------------------------------------------------

/**
 * The PR for a branch from `pulls?head=owner:branch&state=all`: the open one, or one merged at this
 * very commit (the owner can merge while its checks still run: its checks still count). A closed or
 * merged PR from an earlier use of the same branch name says nothing about this branch.
 */
export function choosePr(pulls, headSha) {
  const open = pulls.find((p) => p.state === 'open');
  if (open) return { pr: open, mergedHere: false };
  const merged = pulls.find((p) => p.merged_at && p.head?.sha === headSha);
  return merged ? { pr: merged, mergedHere: true } : { pr: undefined, mergedHere: false };
}

const GREEN = new Set(['success', 'skipped', 'neutral']);

/**
 * A commit's checks from REST: check runs (`commits/<sha>/check-runs`) and commit statuses
 * (`commits/<sha>/status`). A re-run check counts only its latest run.
 */
export function rollup(checkRuns = [], statuses = []) {
  const latest = new Map();
  for (const c of [...checkRuns].sort((a, b) => b.id - a.id)) {
    const key = `${c.app?.slug ?? ''}/${c.name}`;
    if (!latest.has(key)) latest.set(key, c);
  }
  const checks = [
    ...[...latest.values()].map((c) => ({
      name: c.name,
      state: c.status !== 'completed' ? 'pending' : GREEN.has(c.conclusion) ? 'green' : 'bad',
      detail: c.status !== 'completed' ? c.status : c.conclusion,
    })),
    ...statuses.map((s) => ({ name: s.context, state: s.state === 'pending' ? 'pending' : s.state === 'success' ? 'green' : 'bad', detail: s.state })),
  ];
  return { checks, pending: checks.filter((c) => c.state === 'pending'), bad: checks.filter((c) => c.state === 'bad') };
}

/** A commit's checks, read over REST. */
export function commitChecks(repo, sha) {
  const runs = ghApiAll(`repos/${repo}/commits/${sha}/check-runs`, { key: 'check_runs', maxPages: 3 });
  const statuses = ghApi(`repos/${repo}/commits/${sha}/status`).statuses ?? [];
  return rollup(runs, statuses);
}

/** Whether a check's name matches the project's setting (a RegExp, or a name). */
export function nameMatches(pattern, name) {
  return pattern instanceof RegExp ? pattern.test(name) : name === pattern;
}

/**
 * after-merge follows a chain of workflows for the merge commit (Gate, then a deploy on
 * `workflow_run`). A later one isn't expected when the one before didn't pass; none yet is waited for
 * until `graceMs` after the one before finished, then it's missing; a run still going is waited for.
 */
export function followVerdict({ previous, run, sinceMs, graceMs }) {
  if (previous !== undefined && previous !== 'success') return 'not_expected';
  if (run === undefined) return previous === undefined || sinceMs < graceMs ? 'wait' : 'missing';
  if (run.status !== 'completed') return 'wait';
  return run.conclusion === 'success' ? 'passed' : 'failed';
}

// --- Private terms -------------------------------------------------------------------------------

/** One term per line; blank lines and `#` comments skipped. */
export function parseTerms(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Case-insensitive, and not inside a longer word ("Ann" misses "Annual"); spaces match any run of spaces. */
export function termMatchers(terms) {
  return terms.map((term) => new RegExp(`(?<![\\p{L}\\p{N}_])${term.split(/\s+/).map(escapeRegExp).join('\\s+')}(?![\\p{L}\\p{N}_])`, 'iu'));
}

/**
 * The project's private terms: the PRIVATE_TERMS variable (one per line), else the file
 * PRIVATE_TERMS_FILE names, else the hooks' `privateTerms.file`. Returns the terms and where they came
 * from (never the terms in any output), or `missing` with the path looked for.
 */
export function readTerms(hooks, root, env = process.env) {
  if (env.PRIVATE_TERMS) return { terms: parseTerms(env.PRIVATE_TERMS), source: 'the PRIVATE_TERMS variable' };
  const setting = env.PRIVATE_TERMS_FILE ?? hooks.privateTerms?.file;
  if (!setting) return { missing: '(no file set: hooks privateTerms.file, or PRIVATE_TERMS_FILE)' };
  const path = expandPath(setting, root);
  if (!existsSync(path)) return { missing: path };
  return { terms: parseTerms(readFileSync(path, 'utf8')), source: 'the term file' };
}

/** The added lines of a unified diff, with their line numbers in the new file. */
export function addedLines(diff) {
  const out = [];
  let file = '';
  let line = 0;
  for (const raw of diff.split('\n')) {
    const text = raw.replace(/\r$/, '');
    if (text.startsWith('+++ ')) {
      file = text.startsWith('+++ b/') ? text.slice(6) : text.slice(4);
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (hunk) {
      line = Number(hunk[1]);
      continue;
    }
    if (text.startsWith('+')) out.push({ file, line: line++, text: text.slice(1) });
    else if (text.startsWith(' ')) line++;
  }
  return out;
}

/**
 * Where each term appears in `places` ({where, text, file?}), as "<where>: term <n>": the term's
 * number in the list only, never its text or a mask of it, so the report is safe in a transcript.
 * `skip(file)` passes over files the project doesn't own (generated from upstream).
 */
export function findTerms(terms, places, skip = () => false) {
  const matchers = termMatchers(terms);
  const found = [];
  for (const place of places) {
    if (place.file !== undefined && skip(place.file)) continue;
    matchers.forEach((re, i) => {
      if (re.test(place.text)) found.push(`${place.where}: term ${i + 1}`);
    });
  }
  return found;
}

// --- Build output and lockfile comparisons -------------------------------------------------------

/** sha256 of every file under `dir`, keyed by its path relative to `dir` (with forward slashes). */
export function hashTree(dir) {
  const hashes = new Map();
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const full = join(entry.parentPath ?? entry.path, entry.name);
    const rel = full.slice(dir.length + 1).replaceAll('\\', '/');
    hashes.set(rel, createHash('sha256').update(readFileSync(full)).digest('hex'));
  }
  return hashes;
}

export function diffTrees(before, after) {
  const diff = { added: [], removed: [], changed: [], same: 0 };
  for (const [path, hash] of after) {
    const old = before.get(path);
    if (old === undefined) diff.added.push(path);
    else if (old === hash) diff.same++;
    else diff.changed.push(path);
  }
  for (const path of before.keys()) if (!after.has(path)) diff.removed.push(path);
  for (const list of [diff.added, diff.removed, diff.changed]) list.sort();
  return diff;
}

/**
 * Pairs an added file with a removed one of the same content, folder and name but for the hash in it
 * (`start.Ab12.js`, `start.Cd34.js`): a bundler's hash can depend on the folder it built in. The pairs move
 * from `added` and `removed` to `renamed`; a file that could pair with two others stays where it is.
 */
export function pairRenamed(diff, before, after) {
  const key = (path, hash) => `${path.replace(/[^/]*$/, (name) => name.replace(/[.-][\w-]{6,}(?=\.\w+$)/, ''))} ${hash}`;
  const group = (paths, tree) => Map.groupBy(paths, (path) => key(path, tree.get(path)));
  const [old, fresh] = [group(diff.removed, before), group(diff.added, after)];
  const renamed = [...fresh].filter(([k, to]) => to.length === 1 && old.get(k)?.length === 1).map(([k, [to]]) => ({ from: old.get(k)[0], to }));
  const [from, to] = [new Set(renamed.map((r) => r.from)), new Set(renamed.map((r) => r.to))];
  return { ...diff, added: diff.added.filter((p) => !to.has(p)), removed: diff.removed.filter((p) => !from.has(p)), renamed };
}

/**
 * A checkout's own path taken out of a built file's text, however it was written (either slash, a JSON
 * string's doubled backslashes, any case on Windows), so two checkouts' builds compare equal. `roots` are
 * the paths that mean "this checkout"; the longest is replaced first.
 */
export function maskRoots(text, roots, { windows = process.platform === 'win32' } = {}) {
  let out = text;
  for (const root of [...roots].sort((a, b) => b.length - a.length)) {
    const pattern = root.split(/[\\/]+/).map(escapeRegExp).join('[\\\\/]+');
    out = out.replace(new RegExp(`${pattern}(?![\\p{L}\\p{N}_-])`, windows ? 'giu' : 'gu'), '<root>');
  }
  return out;
}

/** A JSON file's text with every object's keys sorted, so key order doesn't count; other text as it is. */
export function sortedJson(text) {
  const sort = (value) =>
    Array.isArray(value) ? value.map(sort) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sort(value[key])])) : value;
  try {
    return JSON.stringify(sort(JSON.parse(text)));
  } catch {
    return text;
  }
}

/**
 * The changed files of a diffTrees that are the same once each side's text is normalised, moved from
 * `changed` to `masked`. `before(path)` and `after(path)` give a file's bytes; `normalise.before` and
 * `.after` change its text. A binary file (a NUL byte in it) is never normalised.
 */
export function settleChanged(diff, { before, after, normalise }) {
  const text = (bytes) => (bytes.includes(0) ? undefined : bytes.toString('utf8'));
  const masked = diff.changed.filter((path) => {
    const [a, b] = [text(before(path)), text(after(path))];
    return a !== undefined && b !== undefined && normalise.before(a, path) === normalise.after(b, path);
  });
  return { ...diff, changed: diff.changed.filter((path) => !masked.includes(path)), masked };
}

/** Up to `limit` paths listed, then a count by extension. */
export function summarisePaths(paths, limit) {
  if (paths.length <= limit) return paths;
  const byExt = new Map();
  for (const path of paths) {
    const ext = /\.[^./]+$/.exec(path)?.[0] ?? '(none)';
    byExt.set(ext, (byExt.get(ext) ?? 0) + 1);
  }
  const counts = [...byExt].sort((a, b) => b[1] - a[1]).map(([ext, n]) => `${n} ${ext}`);
  return [...paths.slice(0, limit), `... and ${paths.length - limit} more (all: ${counts.join(', ')})`];
}

/**
 * Two package-lock.json texts' `packages`, compared entry by entry. Removed and changed entries count,
 * not only added: an install and removal once pruned a transitive dependency unseen.
 */
export function diffLockfiles(baseText, headText) {
  const entries = (text) => new Map(Object.entries(JSON.parse(text).packages ?? {}).filter(([path]) => path !== ''));
  const before = entries(baseText);
  const after = entries(headText);
  const label = (path, version) => `${path.replace(/^.*node_modules\//, '')}@${version ?? '?'} (${path})`;
  const diff = { added: [], removed: [], changed: [] };
  for (const [path, entry] of after) {
    const old = before.get(path);
    if (!old) diff.added.push(label(path, entry.version));
    else if (old.version !== entry.version || old.resolved !== entry.resolved || old.integrity !== entry.integrity)
      diff.changed.push(`${label(path, old.version)} -> ${entry.version ?? '?'}`);
  }
  for (const [path, entry] of before) if (!after.has(path)) diff.removed.push(label(path, entry.version));
  for (const list of [diff.added, diff.removed, diff.changed]) list.sort();
  return diff;
}

// --- Tests and suites ----------------------------------------------------------------------------

/** The last `count` non-blank lines of a command's output, for a failure report. */
export function tail(text, count) {
  return text.split(/\r?\n/).filter((line) => line.trim() !== '').slice(-count);
}

/** Counts per Playwright project from its JSON reporter: "phone: 389 passed, 0 failed, 16 skipped". */
export function playwrightCounts(report) {
  const counts = new Map();
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const name = test.projectName ?? '(no project)';
        const c = counts.get(name) ?? { passed: 0, failed: 0, skipped: 0, flaky: 0 };
        if (test.status === 'expected') c.passed++;
        else if (test.status === 'flaky') (c.passed++, c.flaky++);
        else if (test.status === 'skipped') c.skipped++;
        else c.failed++;
        counts.set(name, c);
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  };
  for (const suite of report.suites ?? []) visit(suite);
  return [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, c]) => `${name}: ${c.passed} passed, ${c.failed} failed, ${c.skipped} skipped${c.flaky ? ` (${c.flaky} flaky)` : ''}`);
}

/** Whether a file matches a suite's `when`: a RegExp over the repo-relative path, or a function. */
export function matchesWhen(when, file) {
  return typeof when === 'function' ? Boolean(when(file)) : when.test(file);
}

/** The project's suites (hooks `suites`) a branch that changed `files` needs, in their order. */
export function suitesFor(suites = [], files) {
  return suites.filter((s) => files.some((file) => matchesWhen(s.when, file)));
}

/** The changed files `vitest related` takes by default: code and tests, not docs or tool folders. */
export function codeFiles(files) {
  return files.filter((f) => /\.(ts|tsx|js|jsx|mjs|cjs|svelte|astro|vue|json|sql)$/.test(f) && !/^\.(specify|claude|github)\//.test(f));
}

// --- Record PRs that merge themselves (self-merge.mjs) -------------------------------------------

/**
 * The files a record PR may change by default: a new decision (no session edits another's), and a
 * lesson added to or removed from `upstream-candidates/` (the harvest removes them). The folders'
 * README.md files are rules. A project widens or narrows this with hooks `selfMerge.paths`.
 */
export const RECORD_PATHS = [
  { match: /^decisions\/[^/]+\.md$/, statuses: ['added'] },
  { match: /^upstream-candidates\/[^/]+\.md$/, statuses: ['added', 'removed'] },
];
const RULE_FILES = /(^|\/)README\.md$/;

/** The label every self-merged PR gets, so session-start and the owner's reviews can find them. */
export const SELF_MERGED_LABEL = 'self-merged';

/** Labels that keep a PR for the owner: a background run's (its acceptance is the start gate's streak), a draft slice. */
export const REFUSED_LABELS = ['background', 'draft-slice'];

/**
 * Why a PR isn't a record PR the agent may merge itself: [] when it is. `pr` is GitHub's pull request,
 * `files` its files (`filename`, `status`, `previous_filename`). A renamed file needs both its names
 * allowed with the status `renamed`. Unticked boxes are questions for the owner, so they keep it too.
 */
export function recordProblems(pr, files, { repo, paths = RECORD_PATHS, refuseLabels = REFUSED_LABELS } = {}) {
  const problems = [];
  if (pr.state !== 'open') problems.push(`it is ${pr.merged_at ? 'merged' : pr.state} already`);
  if (pr.draft) problems.push('it is a draft');
  if (pr.base?.ref !== 'main') problems.push(`its base is ${pr.base?.ref}, not main`);
  if (repo && pr.head?.repo?.full_name !== repo) problems.push('its branch is in another repository');
  for (const label of refuseLabels) {
    if ((pr.labels ?? []).some((l) => l.name === label)) problems.push(`it is labelled ${label}`);
  }
  const { unticked } = checkboxes(pr.body);
  if (unticked.length > 0) problems.push(`${unticked.length} unticked box(es): the owner's to answer`);

  const allowed = (path, status) =>
    !RULE_FILES.test(path) && paths.some((rule) => matchesWhen(rule.match, path) && (rule.statuses ?? ['added', 'modified', 'removed']).includes(status));
  for (const f of files) {
    for (const path of f.previous_filename ? [f.previous_filename, f.filename] : [f.filename]) {
      if (!allowed(path, f.status)) problems.push(`${path} (${f.status}) isn't a record`);
    }
  }
  if (files.length === 0) problems.push('it changes no file');
  return problems;
}

/** What keeps a record PR's checks from counting as green: [] when every one passed. No checks at all isn't green. */
export function checkProblems({ checks, pending, bad }) {
  if (checks.length === 0) return ['no checks have run on its head'];
  return [...pending.map((c) => `${c.name}: still ${c.detail}`), ...bad.map((c) => `${c.name}: ${c.detail}`)];
}
