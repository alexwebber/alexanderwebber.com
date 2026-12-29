#!/usr/bin/env node
// Commit a Spec Kit step's output: only the paths named, with the Co-Authored-By trailer.
//
// The git extension's auto-commit is off by default, and when on it stages everything (git add .),
// which in a checkout shared with the main conversation would sweep in unrelated edits. This stages
// only the paths given, refuses if anything else is already staged, and appends the trailer. A path is
// taken literally, so `[state].astro` is a file's name and not a pattern. If the commit fails (a hook,
// say), what it staged is unstaged again.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isMain, list, Refusal, runMain } from './cli.mjs';

const USAGE = `node .specify/extensions/house-process/scripts/node/commit-step.mjs \\
  --message "plan(001): research and design" --paths specs/001-example-feature,PROJECT_MEMORY.md \\
  --co-author "Claude Opus 5.6 <noreply@anthropic.com>"

Paths are from the repository's root. --paths can be repeated (a path holding a comma can't be named).`;

export function checkCoAuthor(coAuthor) {
  if (!/^.+ <[^<>@\s]+@[^<>\s]+>$/.test(coAuthor ?? '')) {
    throw new Refusal("--co-author must look like 'Name <email>', e.g. 'Claude Opus 5.6 <noreply@anthropic.com>'.");
  }
}

/** Stages and commits; returns { files, summary }, with no files when there was nothing to commit. */
export function commitStep({ cwd = process.cwd(), message, paths, coAuthor }) {
  if (!message?.trim()) throw new Refusal('--message is missing.');
  if (paths.length === 0) throw new Refusal('--paths is missing.');
  checkCoAuthor(coAuthor);
  const git = (args, { input, dir = root } = {}) => {
    try {
      return execFileSync('git', args, { cwd: dir, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, env: { ...process.env, GIT_LITERAL_PATHSPECS: '1' } });
    } catch (error) {
      throw new Refusal(`git ${args[0]} failed: ${`${error.stderr ?? ''}${error.stdout ?? ''}`.trim() || error.message}`);
    }
  };
  const root = git(['rev-parse', '--show-toplevel'], { dir: cwd }).trim();
  const names = (args) => git([...args, '-z']).split('\0').filter(Boolean);

  const already = names(['diff', '--cached', '--no-renames', '--name-only']);
  if (already.length > 0) throw new Refusal(`Something is already staged (${already.length} file(s)): unstage it first. Nothing committed.`);
  for (const p of paths) {
    if (!existsSync(join(root, p)) && names(['ls-files', '--', p]).length === 0) throw new Refusal(`No such path: ${p}. Nothing committed.`);
  }
  git(['add', '-A', '--', ...paths]);
  const files = names(['diff', '--cached', '--no-renames', '--name-only']);
  if (files.length === 0) return { files };
  try {
    git(['commit', '-q', '-F', '-'], { input: `${message}\n\nCo-Authored-By: ${coAuthor}\n` });
  } catch (error) {
    git(['reset', '-q']);
    throw new Refusal(`${error.message}\nNothing committed; the paths are unstaged again.`);
  }
  return { files, summary: git(['log', '-1', '--format=%h %s']).trim() };
}

if (isMain(import.meta.url)) {
  const options = { message: { type: 'string', short: 'm' }, paths: { type: 'string', multiple: true }, 'co-author': { type: 'string' } };
  await runMain({ usage: USAGE, options }, (o) => {
    const paths = list(o.paths);
    const { files, summary } = commitStep({ message: o.message, paths, coAuthor: o['co-author'] });
    if (files.length === 0) {
      console.log(`Nothing to commit under: ${paths.join(', ')}`);
      return;
    }
    console.log(`Committed ${files.length} file(s):`);
    for (const file of files) console.log(`  ${file}`);
    console.log(summary);
  });
}
