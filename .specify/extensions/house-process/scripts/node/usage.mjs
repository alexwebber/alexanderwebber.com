#!/usr/bin/env node
// A brief's usage on this machine (gap 2 of the end state): how many Claude Code sessions worked on
// this project, and the tokens they used, from the sessions' own logs. The lesson harvest copies the
// figures into the brief's *Record* and software-factory's solutions/records/ once the brief is live.
//
//   node .specify/extensions/house-process/scripts/node/usage.mjs --since <YYYY-MM-DD> [--until <YYYY-MM-DD>] [--root <path>]
//
// Every session started in the project's folder, or in a worktree beside it named after it
// (`<project>-<topic>`), counts: Claude Code keeps each folder's logs under
// <CLAUDE_CONFIG_DIR or ~/.claude>/projects/<the folder's path, each character that isn't a letter or
// digit made "-">/. A session counts when its first line falls within the dates (UTC); its subagents'
// logs count towards its tokens. A reply is logged once per content block with the same usage, so
// replies are counted once each, by message id. These are the laptop's sessions: a cloud run's logs
// aren't here, and it reports its own total with context-size.mjs --total.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** Claude Code's folder name for a working folder. */
export function logFolderName(path) {
  return path.replace(/[^A-Za-z0-9]/g, '-');
}

/** The usage of one log's replies, each counted once (by message id), with the model and first timestamp. */
export function sumLog(text) {
  const seen = new Set();
  const total = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, replies: 0, byModel: {} };
  let first;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      continue; // a line still being written
    }
    if (first === undefined && e.timestamp) first = e.timestamp;
    // Claude Code's own placeholder replies (model "<synthetic>") used no tokens.
    const usage = e.type === 'assistant' && e.message?.model !== '<synthetic>' ? e.message?.usage : undefined;
    if (!usage) continue;
    const id = e.message.id ?? e.requestId ?? e.uuid;
    if (seen.has(id)) continue;
    seen.add(id);
    const add = (t) => {
      t.input += usage.input_tokens ?? 0;
      t.output += usage.output_tokens ?? 0;
      t.cacheRead += usage.cache_read_input_tokens ?? 0;
      t.cacheWrite += usage.cache_creation_input_tokens ?? 0;
      t.replies++;
    };
    add(total);
    const model = e.message.model ?? 'unknown';
    total.byModel[model] ??= { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, replies: 0 };
    add(total.byModel[model]);
  }
  return { ...total, first };
}

/** Adds one total into another (in place). */
export function addInto(into, from) {
  for (const key of ['input', 'output', 'cacheRead', 'cacheWrite', 'replies']) into[key] += from[key];
  for (const [model, t] of Object.entries(from.byModel ?? {})) {
    into.byModel[model] ??= { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, replies: 0 };
    for (const key of ['input', 'output', 'cacheRead', 'cacheWrite', 'replies']) into.byModel[model][key] += t[key];
  }
  return into;
}

export const emptyTotal = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0, replies: 0, byModel: {} });

/** "1.2M" or "350k". */
export function short(n) {
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}k`;
}

function main() {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const since = opt('--since');
  const until = opt('--until') ?? '9999-12-31';
  if (!since || !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
    console.error('Usage: usage.mjs --since <YYYY-MM-DD> [--until <YYYY-MM-DD>] [--root <path>]');
    process.exit(2);
  }
  const root = resolve(opt('--root') ?? execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim());
  // A worktree's root is named after the project's; the project's own folder is the main worktree's.
  const main = resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: root, encoding: 'utf8' }).trim(), '..');
  const prefix = logFolderName(main).toLowerCase();
  const projects = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects');
  if (!existsSync(projects)) {
    console.log(`usage: no session logs at ${projects}`);
    process.exit(2);
  }
  const folders = readdirSync(projects).filter((d) => d.toLowerCase() === prefix || d.toLowerCase().startsWith(`${prefix}-`));
  const total = emptyTotal();
  let sessions = 0;
  for (const folder of folders) {
    const dir = join(projects, folder);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.jsonl'))) {
      const log = sumLog(readFileSync(join(dir, file), 'utf8'));
      const day = log.first?.slice(0, 10);
      if (!day || day < since || day > until) continue;
      sessions++;
      addInto(total, log);
      const subagents = join(dir, basename(file, '.jsonl'), 'subagents');
      if (existsSync(subagents)) {
        for (const sub of readdirSync(subagents).filter((f) => f.endsWith('.jsonl'))) addInto(total, sumLog(readFileSync(join(subagents, sub), 'utf8')));
      }
    }
  }
  console.log(`${basename(main)}, ${since} to ${until === '9999-12-31' ? 'now' : until}: ${sessions} session(s) on this machine, in ${folders.length} folder(s)`);
  console.log(`  tokens: ${short(total.input)} input, ${short(total.output)} output, ${short(total.cacheRead)} cache read, ${short(total.cacheWrite)} cache write, over ${total.replies} replies`);
  for (const [model, t] of Object.entries(total.byModel).sort((a, b) => b[1].output - a[1].output)) {
    console.log(`  ${model}: ${short(t.output)} output, ${short(t.input + t.cacheRead + t.cacheWrite)} in (cache included), ${t.replies} replies`);
  }
  console.log(`For the brief's Record: laptop sessions ${sessions}; usage ${short(total.output)} output, ${short(total.input + total.cacheRead + total.cacheWrite)} in`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
