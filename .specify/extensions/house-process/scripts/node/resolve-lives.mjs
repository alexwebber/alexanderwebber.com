#!/usr/bin/env node
// Resolve solutions-catalogue entries' `lives:` lines to the exact files at a pinned commit of the project
// they live in: for copy and port tasks, and for the `reused-by` record.
//
// A catalogue entry's `lives:` line says where its code is today, in prose:
//   lives: <project>: <path>, <dir>/ (A, B), <path> (a note); <path>, Principle VII
// This reads the entries named, finds each project's checkout beside software-factory, and resolves every
// path against a commit (default origin/main), never the working tree, so a stale or dirty sibling checkout
// can't leak into a copy. Directories expand to their tracked files; a parenthetical list of names narrows a
// directory to those files. Items that aren't paths ("Principle VII", "the R2 run-ID map") are shown as
// notes. A path missing at that commit means the `lives:` line is out of date: it is reported and the script
// exits 2.
//
// Output (combinable with --export):
//   (default)  a readable listing per entry, with a provenance line for the PR body
//   --tasks    Markdown task lines, one per item, for a tasks.md copy-and-port group
//   --json     the resolution as JSON, for scripts
//   --export   also writes the resolved files, at the pinned commit, under <dir>/<project>/<path>, for a
//              port to read from (read-only source; nothing is written to the sibling)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { isMain, list, Refusal, runMain } from './cli.mjs';

const USAGE = `node .specify/extensions/house-process/scripts/node/resolve-lives.mjs --entry build-gate,privacy-scan --fetch \\
  [--export <folder>] [--tasks | --json] [--ref origin/main] [--factory <software-factory>] [--source-root <folder>]

The factory is --factory, else SOFTWARE_FACTORY_DIR, else this repository if it has solutions/, else the
software-factory folder beside it. The projects are read from the folder the factory's main checkout is in.`;

const gitRaw = (dir, args) => execFileSync('git', ['-C', dir, ...args], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 });
const git = (dir, ...args) => gitRaw(dir, args).toString('utf8').trim();
const tryGit = (dir, ...args) => {
  try {
    return git(dir, ...args);
  } catch {
    return '';
  }
};

/** Files whose imports are followed. */
const CODE = /\.(ts|mts|js|mjs|cjs|svelte|astro|tsx|jsx)$/;

/** The files' bytes at a commit, exactly as committed, through one git process: path -> Buffer. */
export function readBlobs(dir, sha, files) {
  const blobs = new Map();
  if (files.length === 0) return blobs;
  const out = execFileSync('git', ['-C', dir, 'cat-file', '--batch'], { input: files.map((f) => `${sha}:${f}\n`).join(''), stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1024 * 1024 * 1024 });
  let at = 0;
  for (const file of files) {
    const end = out.indexOf(10, at);
    const [, type, size] = out.toString('utf8', at, end).split(' ');
    // A submodule's commit isn't in this repository: nothing to read.
    if (type !== 'blob') {
      at = end + 1;
      continue;
    }
    blobs.set(file, out.subarray(end + 1, end + 1 + Number(size)));
    at = end + 1 + Number(size) + 1;
  }
  return blobs;
}

// --- Reading an entry ----------------------------------------------------------------------------

/** Splits on , and ; outside brackets. */
export function splitItems(text) {
  const items = [];
  let depth = 0;
  let item = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if ((ch === ',' || ch === ';') && depth === 0) {
      items.push(item);
      item = '';
    } else item += ch;
  }
  return [...items, item].map((i) => i.trim()).filter(Boolean);
}

/** An entry's `lives:` line as { project, items, note }: no items means the whole repository. */
export function parseLives(id, text) {
  const line = text.split(/\r?\n/).find((l) => /^lives:/.test(l));
  if (!line) throw new Refusal(`Entry '${id}' has no lives: line.`);
  const rest = line.slice('lives:'.length).trim();
  const listed = /^([^\s:()]+)\s*:\s*(.*)$/.exec(rest);
  if (listed) return { project: listed[1], items: splitItems(listed[2]) };
  const whole = /^([^\s:()]+)\s*(?:\(([^)]*)\))?$/.exec(rest);
  if (whole) return { project: whole[1], items: [], note: whole[2] };
  throw new Refusal(`Entry '${id}': can't read its lives: line ('${rest}').`);
}

/** One item of a `lives:` line against a commit's files: { item, kind, path, hint, files }. */
export function resolveItem(files, item) {
  const hinted = /^(\S+)\s*\((.*)\)$/.exec(item);
  const path = hinted ? hinted[1] : item;
  const hint = hinted ? hinted[2].trim() : null;
  if (/\s/.test(path) || !/[/.]/.test(path)) return { item, kind: 'note', path: null, hint: null, files: [] };
  if (!path.endsWith('/') && files.includes(path)) return { item, kind: 'file', path, hint, files: [path] };
  const under = files.filter((f) => f.startsWith(`${path.replace(/\/+$/, '')}/`));
  if (under.length === 0) return { item, kind: 'missing', path, hint, files: [] };
  // A hint that is a list of names narrows the directory to them (Base -> Base.astro). Names that aren't
  // all files (an export like "ogEndpoint") leave the whole directory, the hint as a note.
  const names = hint?.split(',').map((n) => n.trim()) ?? [];
  if (names.length > 0 && names.every((n) => /^[\w.-]+$/.test(n))) {
    // Case ignored: the list is prose ("Nav" for nav.ts).
    const picked = names.map((n) => n.toLowerCase()).map((n) => under.filter((f) => [posix.basename(f), posix.parse(f).name].some((leaf) => leaf.toLowerCase() === n)));
    if (picked.every((p) => p.length > 0)) return { item, kind: 'dir (named)', path, hint, files: [...new Set(picked.flat())] };
  }
  return { item, kind: 'dir', path, hint, files: under };
}

/** A code file's relative imports that resolve to a file in the repository ("./lib/walk.ts" etc.). */
export function localImports(files, file, text) {
  if (!CODE.test(file)) return [];
  const found = new Set();
  for (const [, target] of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const base = posix.join(posix.dirname(file), target);
    const hit = [base, `${base}.ts`, `${base}.js`, `${base}.mjs`, `${base}/index.ts`, `${base}/index.js`].find((f) => files.includes(f));
    if (hit) found.add(hit);
  }
  return [...found];
}

// --- Finding the checkouts -----------------------------------------------------------------------

function findFactory(given) {
  const here = tryGit(process.cwd(), 'rev-parse', '--show-toplevel') || process.cwd();
  const factory = resolve(given ?? process.env.SOFTWARE_FACTORY_DIR ?? (existsSync(join(here, 'solutions', 'README.md')) ? here : join(dirname(resolve(here)), 'software-factory')));
  if (!existsSync(join(factory, 'solutions'))) throw new Refusal(`No solutions/ under '${factory}'. Pass --factory or set SOFTWARE_FACTORY_DIR.`);
  return factory;
}

function readRepo(sourceRoot, project, { ref, fetch }) {
  const dir = join(sourceRoot, project);
  if (!existsSync(join(dir, '.git'))) throw new Refusal(`No checkout of '${project}' at ${dir}. Clone it there or pass --source-root.`);
  if (fetch) {
    try {
      git(dir, 'fetch', '--quiet', '--prune', 'origin');
    } catch {
      throw new Refusal(`git fetch failed in ${dir}.`);
    }
  }
  const sha = tryGit(dir, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`);
  if (!sha) throw new Refusal(`'${ref}' doesn't name a commit in ${dir}.`);
  return {
    project,
    dir,
    sha,
    short: sha.slice(0, 7),
    commitDate: git(dir, 'show', '-s', '--format=%cs', sha),
    branch: git(dir, 'rev-parse', '--abbrev-ref', 'HEAD'),
    headIsRef: git(dir, 'rev-parse', 'HEAD') === sha,
    dirty: git(dir, 'status', '--porcelain').split('\n').filter(Boolean).length,
    behind: Number(git(dir, 'rev-list', '--count', `HEAD..${sha}`)),
    files: gitRaw(dir, ['ls-tree', '-r', '-z', '--name-only', sha]).toString('utf8').split('\0').filter(Boolean),
  };
}

/** Every entry resolved: { repos, results }. */
export function resolveLives({ entries, factory, sourceRoot, ref = 'origin/main', fetch = false }) {
  // Sibling checkouts sit beside the main software-factory checkout, also when run from a worktree.
  const common = tryGit(factory, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  const root = sourceRoot ? resolve(sourceRoot) : dirname(common ? dirname(common) : factory);
  const repos = new Map();
  const results = entries.map((id) => {
    const file = join(factory, 'solutions', `${id}.md`);
    if (!existsSync(file)) throw new Refusal(`No catalogue entry '${id}' (${file}).`);
    const lives = parseLives(id, readFileSync(file, 'utf8'));
    if (!repos.has(lives.project)) repos.set(lives.project, readRepo(root, lives.project, { ref, fetch }));
    const repo = repos.get(lives.project);
    const items = lives.items.length
      ? lives.items.map((item) => resolveItem(repo.files, item))
      : [{ item: lives.note ?? 'the whole repository', kind: 'whole repo', path: '', hint: null, files: repo.files }];
    // Files the entry's own files import that its lives: line doesn't list: a copy would break without them.
    const listed = new Set(lives.items.length ? items.flatMap((i) => i.files) : []);
    const code = readBlobs(repo.dir, repo.sha, [...listed].filter((f) => CODE.test(f)));
    const imports = [...code].flatMap(([f, bytes]) => localImports(repo.files, f, bytes.toString('utf8')));
    const unlisted = new Set(imports.filter((f) => !listed.has(f)));
    return { entry: id, repo, items, unlisted: [...unlisted] };
  });
  return { repos: [...repos.values()], results };
}

// --- Printing ------------------------------------------------------------------------------------

const s = (n) => (n === 1 ? '' : 's');

export function taskLines({ results }) {
  return results.flatMap(({ entry, repo, items, unlisted }) => {
    const at = `${repo.project}@${repo.short}`;
    return [
      ...items.map((it) => {
        if (it.kind === 'note') return `- [ ] Follow \`${entry}\`: ${it.item} (no file to copy)`;
        if (it.kind === 'missing') return `- [ ] \`${entry}\`: ${it.path} is missing at ${at}: fix the entry's lives: line first`;
        const names = it.files.slice(0, 6).map((f) => posix.basename(f)).join(', ');
        const what = it.kind === 'file' ? `\`${it.path}\`` : `\`${it.path}\` (${it.files.length} file${s(it.files.length)}: ${names}${it.files.length > 6 ? ', ...' : ''})`;
        return `- [ ] Copy or port ${what} from ${at} (\`${entry}\`)`;
      }),
      ...unlisted.map((u) => `- [ ] Copy or port \`${u}\` from ${at} (imported by \`${entry}\`'s files; not in its lives: line)`),
    ];
  });
}

function listing({ repos, results }, { ref, fetch, exportTo }) {
  const out = [];
  const hint = (it) => (it.hint ? `  (${it.hint})` : '');
  for (const r of repos) {
    out.push(`${r.project}: ${ref} = ${r.short} (${r.commitDate}), checkout on ${r.branch}${r.headIsRef ? '' : `, HEAD differs from ${ref} (${r.behind} behind)`}${r.dirty ? `, ${r.dirty} uncommitted change(s)` : ''}`);
    if (!fetch) out.push(`  (not fetched: pass --fetch to resolve against the latest ${ref})`);
  }
  for (const { entry, repo, items, unlisted } of results) {
    out.push('', `${entry}  [${repo.project}@${repo.short}]`);
    for (const it of items) {
      if (it.kind === 'note') out.push(`  note     ${it.item}`);
      else if (it.kind === 'missing') out.push(`  MISSING  ${it.path}${hint(it)}`);
      else if (it.kind === 'file') out.push(`  file     ${it.path}${hint(it)}`);
      else out.push(`  ${it.kind.padEnd(8)} ${it.path}  ${it.files.length} file(s)${it.kind === 'dir' ? hint(it) : ''}`, ...it.files.map((f) => `             ${f}`));
    }
    for (const u of unlisted) out.push(`  IMPORTED ${u}  (imported by these files, not in lives:: a helper to copy too, or project code the port replaces)`);
  }
  out.push('', "Provenance for the PR body (the harvest's reused-by lines come from it):");
  for (const { entry, repo } of results) out.push(`  - ${entry}: from ${repo.project}@${repo.short} (${repo.commitDate})`);
  if (exportTo) out.push('', `Exported to ${exportTo} (read-only copies at the pinned commit).`);
  return out;
}

if (isMain(import.meta.url)) {
  const text = { type: 'string' };
  const flag = { type: 'boolean' };
  const options = { entry: { type: 'string', multiple: true }, factory: text, 'source-root': text, ref: { type: 'string', default: 'origin/main' }, fetch: flag, export: text, tasks: flag, json: flag };
  await runMain({ usage: USAGE, options }, (o) => {
    const entries = list(o.entry);
    if (entries.length === 0) throw new Refusal('--entry is missing.');
    const found = resolveLives({ entries, factory: findFactory(o.factory), sourceRoot: o['source-root'], ref: o.ref, fetch: o.fetch });
    const { repos, results } = found;
    const missing = results.flatMap((r) => r.items).filter((it) => it.kind === 'missing').length;
    const unlisted = results.reduce((n, r) => n + r.unlisted.length, 0);

    if (o.export) {
      for (const { repo, items, unlisted: more } of results) {
        for (const [f, bytes] of readBlobs(repo.dir, repo.sha, [...new Set([...items.flatMap((it) => it.files), ...more])])) {
          const dest = join(o.export, repo.project, f);
          mkdirSync(dirname(dest), { recursive: true });
          writeFileSync(dest, bytes);
        }
      }
    }

    if (o.json) {
      const projects = repos.map(({ files, short, ...r }) => r);
      const rows = results.map((r) => ({ entry: r.entry, project: r.repo.project, sha: r.repo.sha, items: r.items, unlistedImports: r.unlisted }));
      console.log(JSON.stringify({ ref: o.ref, projects, entries: rows, missing }, null, 2));
    } else console.log((o.tasks ? taskLines(found) : listing(found, { ref: o.ref, fetch: o.fetch, exportTo: o.export })).join('\n'));

    if (unlisted && !o.json) console.error(`${unlisted} imported file(s) not in a lives: line (shown as IMPORTED${o.export ? '; exported too' : ''}). Copy each helper too (and add it to the entry), or replace project code in the port.`);
    if (missing) {
      console.error(`${missing} lives: path(s) missing at ${o.ref}: the entry is out of date. Fix its lives: line in software-factory.`);
      return 2;
    }
  });
}
