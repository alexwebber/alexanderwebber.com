#!/usr/bin/env node
// Prove that checks fail: plant breaks from a plan, run the commands, report which command stopped each
// plant and whether any planted value was printed, then restore every byte.
//
// A new checker, test suite or gate step is only trusted once it has been seen to fail. Doing that by
// hand (break the code in several places, run, read the output, put everything back) is slow and easy to
// get wrong on the way back. This script takes a JSON plan:
//
//   {
//     "commands": [
//       { "name": "boundaries", "run": "npm run check:boundaries" },
//       { "name": "scan", "run": "npm run scan:privacy", "env": { "CI": "1" }, "timeoutSeconds": 600 }
//     ],
//     "plants": [
//       {
//         "name": "an area imports another area",
//         "edits": [ { "file": "src/areas/a/x.ts", "create": "import '../b/y.ts';\n" } ],
//         "expect": ["boundaries"]
//       },
//       {
//         "name": "a made-up private term",
//         "edits": [
//           { "file": ".private-terms", "append": "zorblax-made-up\n" },
//           { "file": "README.md", "find": "## Usage", "replace": "## Usage\n\nzorblax-made-up" }
//         ],
//         "expect": ["scan"],
//         "match": "README\\.md",
//         "mustNotPrint": ["zorblax-made-up"]
//       }
//     ]
//   }
//
// An edit is one of: `create` (a new file; refused if it exists), `find` + `replace` (literal text that
// must occur exactly once at that point), or `append` (creates the file if missing). `\n` in planted text
// follows the file's own line endings; a byte-order mark is kept.
//
// A command runs in the system's shell (cmd on Windows, sh elsewhere), so keep to what both read: an npm
// script, or `node <file>`.
//
// A plant is CAUGHT when every command in `expect` fails and its output matches `match` (a regular
// expression, case ignored; by default any edited file's path, with / or \). The match is what ties a
// failure to its plant when several plants share a run: for a test runner, match the failing test's name.
// A command that times out (`timeoutSeconds`, default 900) is a miss, not a catch. A value in
// `mustNotPrint` found in any command's output is a LEAK, reported by plant and command only, never the
// value.
//
// --mode batch (default) applies every plant, runs each command once and restores: the fast way, since
// each plant is told apart by its match. --mode each applies one plant at a time and runs every command
// for it, to see exactly which steps stop which plant.
//
// Before anything is planted every edit is checked in memory, and the commands run once on the clean tree
// (skip with --skip-baseline): a red baseline makes the result meaningless. Each file is saved to a journal
// in the temp folder before it changes; the files are restored whatever happens (Ctrl+C too), checked by
// hash, and `git status` must match what it was. If a run is killed outright, the next run refuses to start
// until `--restore` puts the journal back.
//
// Command output is not printed (it may carry planted values); --show-output prints each command's last
// lines with planted values masked. Exit code 0: baseline green, every plant caught, nothing leaked,
// everything restored. 1: a plant missed or leaked, or a restore check failed. 2: the plan is wrong or the
// baseline is red.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { isMain, Refusal, runMain } from './cli.mjs';

const USAGE = `node .specify/extensions/house-process/scripts/node/prove-fails.mjs --plan drill.json \\
  [--mode batch|each] [--skip-baseline] [--show-output] [--tail-lines 40] [--validate-only] [--root <folder>]
node .specify/extensions/house-process/scripts/node/prove-fails.mjs --restore [--root <folder>]`;

const planError = (message) => new Refusal(`Plan error: ${message}`, 2);
const isFile = (path) => existsSync(path) && statSync(path).isFile();
const hashOf = (path) => (isFile(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null);

// --- The plan ------------------------------------------------------------------------------------

/** Reads and checks a plan's shape; each plant gets its `pattern`. */
export function parsePlan(text) {
  let plan;
  try {
    plan = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw planError(`it isn't valid JSON: ${error.message}`);
  }
  const commands = plan.commands ?? [];
  const plants = plan.plants ?? [];
  if (!commands.length) throw planError('no commands.');
  if (!plants.length) throw planError('no plants.');
  for (const c of commands) if (!c.name || !c.run) throw planError('every command needs a name and a run.');
  const names = commands.map((c) => c.name);
  if (new Set(names).size !== names.length) throw planError('command names must be unique.');
  for (const p of plants) {
    if (!p.name) throw planError('every plant needs a name.');
    if (!p.edits?.length) throw planError(`plant '${p.name}' has no edits.`);
    if (!p.expect?.length) throw planError(`plant '${p.name}' expects no command to fail.`);
    for (const x of p.expect) if (!names.includes(x)) throw planError(`plant '${p.name}' expects '${x}', which isn't a command.`);
    if (p.match === undefined) continue;
    try {
      new RegExp(p.match, 'i');
    } catch (error) {
      throw planError(`plant '${p.name}': its match isn't a regular expression: ${error.message}`);
    }
  }
  return { commands, plants };
}

/** A plan file's path as one relative to the root with forward slashes, refused outside it or in .git. */
export function relPath(root, file) {
  if (isAbsolute(file)) throw planError(`use a path relative to the repository: ${file}`);
  const rel = relative(root, resolve(root, file));
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw planError(`outside the repository: ${file}`);
  if (/^\.git([\\/]|$)/i.test(rel)) throw planError(`won't plant in .git: ${file}`);
  return rel.replaceAll('\\', '/');
}

/** One planned edit laid on the simulated files (rel path -> { text, bom, nl, exists, changed }), before any write. */
function addEdit(root, sim, plant, edit) {
  const rel = relPath(root, edit.file ?? '');
  if (!sim.has(rel)) {
    const full = join(root, rel);
    const exists = isFile(full);
    const raw = exists ? readFileSync(full, 'utf8') : '';
    const bom = raw.startsWith('\uFEFF');
    sim.set(rel, { text: bom ? raw.slice(1) : raw, bom, nl: raw.includes('\r\n') ? '\r\n' : '\n', exists, changed: false });
  }
  const f = sim.get(rel);
  const fix = (s) => String(s).replaceAll('\r\n', '\n').replaceAll('\n', f.nl);
  const kinds = ['create', 'find', 'append'].filter((k) => edit[k] !== undefined && edit[k] !== null);
  if (kinds.length !== 1) throw planError(`plant '${plant.name}', ${edit.file}: give exactly one of create, find (+ replace) or append.`);
  if (kinds[0] === 'create') {
    if (f.exists || f.changed) throw planError(`plant '${plant.name}': ${edit.file} already exists; use find + replace or append.`);
    f.text = fix(edit.create);
  } else if (kinds[0] === 'find') {
    if (edit.replace === undefined || edit.replace === null) throw planError(`plant '${plant.name}', ${edit.file}: find needs a replace.`);
    const parts = edit.find === '' ? [] : f.text.split(fix(edit.find));
    if (parts.length !== 2) throw planError(`plant '${plant.name}', ${edit.file}: the find text occurs ${Math.max(parts.length - 1, 0)} times at that point (needs exactly 1).`);
    f.text = parts.join(fix(edit.replace));
  } else f.text += fix(edit.append);
  f.changed = true;
  return rel;
}

/** The files after some plants' edits, and each plant's files, all worked out in memory. */
export function simulate(root, plants) {
  const sim = new Map();
  const files = plants.map((plant) => [...new Set(plant.edits.map((edit) => addEdit(root, sim, plant, edit)))]);
  return { sim, files };
}

// --- Planting and restoring ----------------------------------------------------------------------

/** The journal's folder: one per working tree. */
export function journalFor(root) {
  const key = process.platform === 'win32' ? root.toLowerCase() : root;
  return join(tmpdir(), `prove-fails-node-${createHash('sha1').update(key).digest('hex').slice(0, 12)}`);
}

function plant(root, journal, sim) {
  mkdirSync(journal, { recursive: true });
  const changed = [...sim].filter(([, f]) => f.changed);
  const dirs = new Set();
  const files = changed.map(([rel, f], i) => {
    if (f.exists) writeFileSync(join(journal, `${i}.bin`), readFileSync(join(root, rel)));
    for (let d = dirname(rel); d !== '.' && !existsSync(join(root, d)); d = dirname(d)) dirs.add(d);
    return { file: rel, existed: f.exists, hash: hashOf(join(root, rel)), blob: f.exists ? `${i}.bin` : null };
  });
  // The manifest is written last: with it there, every blob it names is there too.
  writeFileSync(join(journal, 'manifest.json'), JSON.stringify({ root, files, dirs: [...dirs] }));
  for (const [rel, f] of changed) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), (f.bom ? '\uFEFF' : '') + f.text);
  }
}

/** Puts the journal's files back; true when each matches its hash from before. Keeps the journal otherwise. */
export function restore(root, journal, log = console.error) {
  const manifest = join(journal, 'manifest.json');
  if (!existsSync(manifest)) return true;
  const { files, dirs } = JSON.parse(readFileSync(manifest, 'utf8'));
  let ok = true;
  for (const e of files) {
    const full = join(root, e.file);
    if (e.existed) writeFileSync(full, readFileSync(join(journal, e.blob)));
    else rmSync(full, { force: true });
    if (hashOf(full) !== e.hash) {
      log(`Restore check failed: ${e.file}`);
      ok = false;
    }
  }
  for (const d of dirs.sort((a, b) => b.length - a.length)) {
    const full = join(root, d);
    if (existsSync(full) && readdirSync(full).length === 0) rmdirSync(full);
  }
  if (ok) rmSync(journal, { recursive: true, force: true });
  return ok;
}

// --- Running commands and judging plants ---------------------------------------------------------

/** The command running now, so an interrupt stops it before the files go back. */
let current;

/** Stops a command and everything it started. */
function killTree(child) {
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch {
    child.kill('SIGKILL');
  }
}

function runCommand(root, c) {
  return new Promise((done) => {
    const chunks = [];
    let timedOut = false;
    const child = spawn(c.run, { cwd: root, shell: true, detached: process.platform !== 'win32', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...c.env } });
    current = child;
    child.stdout.on('data', (d) => chunks.push(d));
    child.stderr.on('data', (d) => chunks.push(d));
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, (c.timeoutSeconds ?? 900) * 1000);
    const finish = (exit) => {
      clearTimeout(timer);
      current = undefined;
      done({ name: c.name, failed: timedOut || exit !== 0, exit: timedOut ? 'timeout' : exit, output: Buffer.concat(chunks).toString('utf8') });
    };
    child.on('error', () => finish(-1));
    child.on('close', (code, signal) => finish(code ?? signal));
  });
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** What one plant's run says. A command that timed out hasn't stopped anything: a hang is a miss. */
export function judge(plant, files, results) {
  const pattern = new RegExp(plant.match ?? files.map((f) => escapeRegExp(f).replaceAll('/', '[\\\\/]')).join('|'), 'i');
  const stopped = results.filter((r) => r.failed && r.exit !== 'timeout' && pattern.test(r.output)).map((r) => r.name);
  const missed = plant.expect.filter((x) => !stopped.includes(x));
  const unmatched = results.filter((r) => r.failed && r.exit !== 'timeout' && missed.includes(r.name)).map((r) => r.name);
  const hung = results.filter((r) => r.exit === 'timeout' && missed.includes(r.name)).map((r) => r.name);
  const values = [plant.mustNotPrint ?? []].flat().filter(Boolean).map(String);
  const leaks = results.filter((r) => values.some((v) => r.output.includes(v))).map((r) => r.name);
  let verdict = missed.length ? 'MISSED' : 'CAUGHT';
  if (unmatched.length) verdict = `MISSED (${unmatched.join(', ')} failed, output didn't match)`;
  if (hung.length) verdict = `MISSED (${hung.join(', ')} timed out)`;
  if (leaks.length) verdict += ', LEAK';
  return { plant: plant.name, expected: plant.expect, stopped, verdict, leaks };
}

/** The result as a Markdown table, for the PR body. */
export function table(report) {
  const cell = (text) => String(text || '-').replaceAll('|', '\\|').replaceAll('\n', ' ');
  return [
    '| Plant | Expected | Stopped by | Verdict | Printed by |',
    '| --- | --- | --- | --- | --- |',
    ...report.map((r) => `| ${[r.plant, r.expected.join(', '), r.stopped.join(', '), r.verdict, r.leaks.join(', ')].map(cell).join(' | ')} |`),
  ].join('\n');
}

export async function proveFails({ root, planText, mode = 'batch', skipBaseline, showOutput, tailLines = 40, validateOnly }) {
  if (mode !== 'batch' && mode !== 'each') throw planError(`--mode is batch or each, not ${mode}.`);
  const journal = journalFor(root);
  if (existsSync(join(journal, 'manifest.json'))) throw planError(`a previous run left planted files in ${root}. Run this script with --restore first.`);
  const { commands, plants } = parsePlan(planText);
  // Each plant alone, and in batch mode all together: every edit is checked before any write.
  const single = plants.map((p) => simulate(root, [p]));
  const rounds = mode === 'batch' ? [{ label: 'Every plant at once:', ...simulate(root, plants), plants }] : plants.map((p, i) => ({ label: `Plant: ${p.name}`, ...single[i], plants: [p] }));
  console.log(`Plan checked: ${plants.length} plant(s), ${commands.length} command(s), mode ${mode}.`);
  if (validateOnly) return 0;

  const secrets = plants.flatMap((p) => [p.mustNotPrint ?? []].flat()).filter(Boolean).map(String);
  const runAll = async (label) => {
    const results = [];
    for (const c of commands) {
      const started = Date.now();
      const r = await runCommand(root, c);
      const state = r.exit === 'timeout' ? 'TIMEOUT' : r.failed ? 'FAIL' : 'pass';
      console.log(`  ${label.padEnd(8)} ${c.name.padEnd(20)} ${state.padEnd(7)} ${String(Math.round((Date.now() - started) / 1000)).padStart(5)}s`);
      if (showOutput) {
        const text = secrets.reduce((t, s) => t.replaceAll(s, '<planted value>'), r.output);
        console.log(`----- ${r.name} (exit ${r.exit}), last ${tailLines} lines -----`);
        for (const line of text.split(/\r?\n/).filter(Boolean).slice(-tailLines)) console.log(`  ${line}`);
      }
      results.push(r);
    }
    return results;
  };

  if (!skipBaseline) {
    console.log('Baseline (clean tree):');
    const red = (await runAll('clean')).filter((r) => r.failed).map((r) => r.name);
    if (red.length) throw new Refusal(`Baseline is red (${red.join(', ')}): fix that first, or pass --skip-baseline.`, 2);
  }

  const status = () => execFileSync('git', ['-C', root, 'status', '--porcelain=v1', '--untracked-files=all'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const before = status();
  const interrupted = () => {
    if (current) killTree(current);
    const ok = restore(root, journal);
    console.error(ok ? 'Interrupted: every file restored.' : 'Interrupted: the restore FAILED, see above.');
    process.exit(1);
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, interrupted);
  const report = [];
  let restored = true;
  try {
    for (const round of rounds) {
      console.log(round.label);
      plant(root, journal, round.sim);
      const results = await runAll('planted');
      restored = restore(root, journal) && restored;
      round.plants.forEach((p, i) => report.push(judge(p, round.files[i], results)));
    }
  } finally {
    restored = restore(root, journal) && restored;
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.removeListener(signal, interrupted);
  }
  if (status() !== before) {
    console.error('git status differs from before the run: check the working tree.');
    restored = false;
  }

  console.log(`\n${table(report)}\n`);
  console.log(restored ? 'Restored: every file matches its hash from before the run, and git status is unchanged.' : 'Restore FAILED: see above.');
  if (!restored || report.some((r) => r.verdict !== 'CAUGHT')) return 1;
  console.log(`All ${plants.length} plant(s) caught; no planted value printed.`);
  return 0;
}

if (isMain(import.meta.url)) {
  const flag = { type: 'boolean' };
  const options = { plan: { type: 'string' }, mode: { type: 'string', default: 'batch' }, root: { type: 'string' }, 'skip-baseline': flag, 'show-output': flag, 'validate-only': flag, restore: flag, 'tail-lines': { type: 'string', default: '40' } };
  await runMain({ usage: USAGE, options }, (o) => {
    let root = o.root;
    try {
      root ??= execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      root = realpathSync(resolve(root));
    } catch {
      throw planError(o.root ? `no folder at ${o.root}.` : 'not inside a git repository; pass --root.');
    }
    const journal = journalFor(root);
    if (o.restore) {
      if (!existsSync(join(journal, 'manifest.json'))) {
        console.log(`Nothing to restore for ${root}.`);
        return 0;
      }
      if (!restore(root, journal)) return 1;
      console.log('Restored every file from the journal.');
      return 0;
    }
    if (!o.plan) throw planError('pass --plan <file.json> (or --restore).');
    if (!isFile(o.plan)) throw planError(`no plan file at ${o.plan}.`);
    return proveFails({
      root,
      planText: readFileSync(o.plan, 'utf8'),
      mode: o.mode.toLowerCase(),
      skipBaseline: o['skip-baseline'],
      showOutput: o['show-output'],
      tailLines: Number(o['tail-lines']),
      validateOnly: o['validate-only'],
    });
  });
}
