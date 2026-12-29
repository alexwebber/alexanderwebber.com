#!/usr/bin/env node
// Tick tasks in a Spec Kit tasks.md, and optionally add a note under a task, keeping the file's line
// endings, encoding and every other byte as they were.
//
// Ticking `- [ ] T017` by hand, or with sed or a one-off script, kept going wrong on Windows checkouts
// (CRLF files gaining LF lines, a byte-order mark appearing). This flips `- [ ]` to `- [X]` on each task
// named, and with --note adds an indented `  - <note>` line under the first task named, after any note
// lines already there. It refuses an id it can't find, and says which were already ticked.
import { readFileSync, writeFileSync } from 'node:fs';
import { isMain, list, Refusal, runMain } from './cli.mjs';

const USAGE = `node .specify/extensions/house-process/scripts/node/tick-tasks.mjs \\
  --file specs/001-example/tasks.md --tasks T011,T012 [--note "Slice A: gate.yml written"] [--no-tick]`;

const BOM = '\uFEFF';

/** The new text of a tasks file, with what was ticked and what already was. Nothing else changes. */
export function tickTasks(text, { tasks, note, tick = true, name = 'the file' }) {
  const ids = tasks.map((t) => t.toUpperCase());
  if (ids.length === 0) throw new Refusal('--tasks is missing.');
  for (const id of ids) if (!/^T\d{3,}$/.test(id)) throw new Refusal(`Not a task id: '${id}' (expected e.g. T017).`);

  // Split keeping each line's own ending, so a file with mixed endings keeps them line by line.
  const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const find = (id) => {
    const at = lines.findIndex((line) => new RegExp(`^\\uFEFF?\\s*- \\[[ xX]\\] ${id}\\b`).test(line));
    if (at < 0) throw new Refusal(`No task ${id} in ${name}. Nothing changed.`);
    return at;
  };
  const ticked = [];
  const already = [];
  for (const id of ids) {
    const at = find(id);
    if (!tick) continue;
    if (/^\uFEFF?\s*- \[[xX]\]/.test(lines[at])) already.push(id);
    else {
      lines[at] = lines[at].replace('- [ ]', '- [X]');
      ticked.push(id);
    }
  }
  if (note?.trim()) {
    const first = find(ids[0]);
    const indent = `${/^\uFEFF?(\s*)/.exec(lines[first])[1]}  `;
    let at = first + 1;
    while (at < lines.length && lines[at].startsWith(`${indent}- `)) at++;
    // After a last line with no ending, the note takes the last place and the ending moves up.
    const open = !lines[at - 1].endsWith('\n');
    if (open) lines[at - 1] += nl;
    lines.splice(at, 0, `${indent}- ${note.trim()}${open ? '' : nl}`);
  }
  return { text: lines.join(''), ticked, already, nl, bom: text.startsWith(BOM) };
}

if (isMain(import.meta.url)) {
  const options = { file: { type: 'string' }, tasks: { type: 'string', multiple: true }, note: { type: 'string' }, 'no-tick': { type: 'boolean' } };
  await runMain({ usage: USAGE, options }, (o) => {
    if (!o.file) throw new Refusal('--file is missing.');
    let before;
    try {
      before = readFileSync(o.file, 'utf8');
    } catch {
      throw new Refusal(`No file at ${o.file}.`);
    }
    const tasks = list(o.tasks);
    const done = tickTasks(before, { tasks, note: o.note, tick: !o['no-tick'], name: o.file });
    if (done.text !== before) writeFileSync(o.file, done.text);
    if (done.ticked.length) console.log(`Ticked: ${done.ticked.join(', ')}`);
    if (done.already.length) console.log(`Already ticked: ${done.already.join(', ')}`);
    if (o.note?.trim()) console.log(`Note added under ${tasks[0].toUpperCase()}.`);
    console.log(`Line endings kept: ${done.nl === '\r\n' ? 'CRLF' : 'LF'}${done.bom ? ', with BOM' : ''}.`);
  });
}
