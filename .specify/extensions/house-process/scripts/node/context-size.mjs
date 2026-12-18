#!/usr/bin/env node
// Prints the current Claude Code session's context size, read from the session's own log, and
// says when it has reached the hand-off point (the norm *Wrap up at about 200k context*): from there
// the session finishes the step in hand to a commit or a PR, then hands off.
//
//   node .specify/extensions/house-process/scripts/node/context-size.mjs [--limit 200000] [--file <log.jsonl>] [--total]
//
// --total adds the session's whole usage so far (every reply once, its subagents' logs included):
// how a cloud run reports its own cost, in its PR, since its logs never reach the laptop that
// usage.mjs reads.
//
// The session is found by CLAUDE_CODE_SESSION_ID, as <id>.jsonl under the projects folder of
// CLAUDE_CONFIG_DIR (default ~/.claude). --file reads another log, such as a subagent's from
// <id>/subagents/. The size is what the last reply's request carried (input, cache reads and cache
// writes) plus the reply itself: what the next request will start from. Prints one line, and a
// second starting HANDOFF DUE at or past the limit. Exit 0 either way; exit 2 if no log is found.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { addInto, emptyTotal, short, sumLog } from './usage.mjs';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const limit = Number(opt('--limit') ?? 200000);

function findLog() {
  const given = opt('--file');
  if (given) return existsSync(given) ? given : null;
  const id = process.env.CLAUDE_CODE_SESSION_ID;
  if (!id) return null;
  const projects = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects');
  if (!existsSync(projects)) return null;
  for (const dir of readdirSync(projects)) {
    const file = join(projects, dir, `${id}.jsonl`);
    if (existsSync(file)) return file;
  }
  return null;
}

const file = findLog();
if (!file) {
  console.log(
    opt('--file')
      ? `context: no file at ${opt('--file')}`
      : 'context: no session log found (CLAUDE_CODE_SESSION_ID unset, or no <id>.jsonl under the projects folder); pass --file <log.jsonl>',
  );
  process.exit(2);
}

let usage = null;
for (const line of readFileSync(file, 'utf8').split('\n')) {
  if (!line.includes('"usage"')) continue;
  let e;
  try {
    e = JSON.parse(line);
  } catch {
    continue; // a line still being written
  }
  // A session's own log skips sidechain lines; a subagent's log (--file) is all sidechain.
  if (e.type === 'assistant' && (!e.isSidechain || opt('--file')) && e.message?.usage) usage = e.message.usage;
}
if (!usage) {
  console.log('context: no reply in the log yet');
  process.exit(0);
}

const size =
  (usage.input_tokens || 0) +
  (usage.cache_read_input_tokens || 0) +
  (usage.cache_creation_input_tokens || 0) +
  (usage.output_tokens || 0);
const k = (n) => `${Math.round(n / 1000)}k`;
console.log(`context: ${k(size)} tokens, ${Math.round((100 * size) / limit)}% of the ${k(limit)} hand-off point`);
if (args.includes('--total')) {
  const total = addInto(emptyTotal(), sumLog(readFileSync(file, 'utf8')));
  const subagents = join(dirname(file), basename(file, '.jsonl'), 'subagents');
  if (existsSync(subagents)) {
    for (const sub of readdirSync(subagents).filter((f) => f.endsWith('.jsonl'))) addInto(total, sumLog(readFileSync(join(subagents, sub), 'utf8')));
  }
  console.log(
    `session total: ${short(total.output)} output, ${short(total.input + total.cacheRead + total.cacheWrite)} in (${short(total.cacheRead)} of it cache reads), over ${total.replies} replies`,
  );
}
if (size >= limit) {
  console.log(
    'HANDOFF DUE: finish the step in hand to a commit or a PR and start no new one, then write the hand-off and give the owner a ready-to-paste line for a fresh session',
  );
}
