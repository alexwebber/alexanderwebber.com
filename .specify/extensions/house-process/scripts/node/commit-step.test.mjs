import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { git, repo, script, write } from './testing.mjs';

const ME = 'A Model <noreply@example.com>';
const commit = (dir, paths, more = []) => script('commit-step.mjs', ['--message', 'plan(001): x', '--paths', paths, '--co-author', ME, ...more], dir);

test('commits only the paths named, with the trailer', () => {
  const dir = repo({ 'a.txt': '1', 'gone.txt': '1', 'other.txt': '1' });
  write(dir, { 'a.txt': '2', 'other.txt': '2', 'new/b.txt': '1' });
  rmSync(join(dir, 'gone.txt'));
  mkdirSync(join(dir, 'sub'));
  // From a subfolder too: paths are from the root.
  const r = script('commit-step.mjs', ['-m', 'plan(001): x', '--paths', 'a.txt,new', '--paths', 'gone.txt', '--co-author', ME], join(dir, 'sub'));
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(git(dir, 'show', '--no-renames', '--name-only', '--format=', 'HEAD').split('\n'), ['a.txt', 'gone.txt', 'new/b.txt']);
  assert.match(r.out, /Committed 3 file\(s\):\n  a\.txt\n  gone\.txt\n  new\/b\.txt\n/);
  assert.equal(git(dir, 'log', '-1', '--format=%B'), `plan(001): x\n\nCo-Authored-By: ${ME}`);
  assert.equal(git(dir, 'status', '--porcelain'), 'M other.txt');
});
test('takes brackets literally', () => {
  const dir = repo({ 'pages/[state].astro': '1', 'pages/s.astro': '1' });
  write(dir, { 'pages/[state].astro': '2', 'pages/s.astro': '2' });
  assert.equal(commit(dir, 'pages/[state].astro').code, 0);
  assert.equal(git(dir, 'show', '--name-only', '--format=', 'HEAD'), 'pages/[state].astro');
});
test('refuses when something is staged, a path is missing or the co-author is wrong', () => {
  const dir = repo({ 'a.txt': '1' });
  write(dir, { 'a.txt': '2' });
  assert.match(commit(dir, 'a.txt,nope.txt').err, /No such path: nope\.txt/);
  assert.match(script('commit-step.mjs', ['-m', 'x', '--paths', 'a.txt', '--co-author', 'A Model'], dir).err, /Name <email>/);
  git(dir, 'add', 'a.txt');
  const r = commit(dir, 'a.txt');
  assert.equal(r.code, 1);
  assert.match(r.err, /already staged \(1 file/);
  assert.equal(git(dir, 'rev-list', '--count', 'HEAD'), '1');
});
test('says when there is nothing to commit', () => {
  const r = commit(repo({ 'a.txt': '1' }), 'a.txt');
  assert.equal(r.code, 0);
  assert.match(r.out, /Nothing to commit under: a\.txt/);
});
test('a commit a hook refuses fails, and leaves nothing staged', () => {
  const dir = repo({ 'a.txt': '1' });
  write(dir, { 'a.txt': '2', '.git/hooks/pre-commit': '#!/bin/sh\necho no thanks >&2\nexit 1\n' });
  chmodSync(join(dir, '.git/hooks/pre-commit'), 0o755);
  const r = commit(dir, 'a.txt');
  assert.equal(r.code, 1);
  assert.match(r.err, /no thanks/);
  assert.equal(git(dir, 'diff', '--cached', '--name-only'), '');
  assert.equal(readFileSync(join(dir, 'a.txt'), 'utf8'), '2');
});
