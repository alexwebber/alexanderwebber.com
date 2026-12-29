import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { localImports, parseLives, resolveItem, splitItems } from './resolve-lives.mjs';
import { folder, git, repo, script, write } from './testing.mjs';

const FILES = ['src/layout/Base.astro', 'src/layout/nav.ts', 'src/layout/Menu.astro', 'src/lib/walk.ts', 'package.json'];
test('splits items outside brackets', () => {
  assert.deepEqual(splitItems('a/ (B, C), d.ts (x; y); Principle VII'), ['a/ (B, C)', 'd.ts (x; y)', 'Principle VII']);
});
test('reads a lives: line', () => {
  assert.deepEqual(parseLives('x', '---\r\nlives: site: a.ts, b/\r\n---'), { project: 'site', items: ['a.ts', 'b/'] });
  assert.deepEqual(parseLives('x', 'lives: site (the whole site)'), { project: 'site', items: [], note: 'the whole site' });
  assert.throws(() => parseLives('x', 'level: app'), /no lives: line/);
});
test('a file, a folder, a narrowed folder, a note and a missing path', () => {
  const kind = (item) => {
    const r = resolveItem(FILES, item);
    return [r.kind, r.files.length];
  };
  assert.deepEqual(kind('package.json (the scripts)'), ['file', 1]);
  assert.deepEqual(kind('src/layout/'), ['dir', 3]);
  assert.deepEqual(kind('src/layout'), ['dir', 3]);
  assert.deepEqual(kind('src/layout/ (Base, Nav)'), ['dir (named)', 2]);
  assert.deepEqual(kind('src/layout/ (Base, somethingElse)'), ['dir', 3]);
  assert.deepEqual(kind('Principle VII'), ['note', 0]);
  assert.deepEqual(kind('src/gone.ts'), ['missing', 0]);
});
test('follows relative imports only', () => {
  assert.deepEqual(localImports(FILES, 'src/layout/nav.ts', "import a from '../lib/walk.ts';\nconst b = await import('./Menu.astro');\nimport c from 'vite';"), ['src/lib/walk.ts', 'src/layout/Menu.astro']);
});
test('resolves at the commit, not the working tree, and exports the bytes', () => {
  const root = folder();
  const site = repo({ 'src/a.ts': "import './b.ts';\r\n", 'src/b.ts': 'export {};\n' }, join(root, 'site'));
  git(site, 'branch', 'released');
  write(site, { 'src/a.ts': 'dirty' });
  const factory = join(root, 'software-factory');
  write(factory, { 'solutions/README.md': '', 'solutions/one.md': 'lives: site: src/a.ts\n', 'solutions/two.md': 'lives: site: src/gone.ts\n' });
  const run = (...args) => script('resolve-lives.mjs', ['--ref', 'released', '--factory', factory, '--source-root', root, ...args], root);
  const one = run('--entry', 'one', '--json', '--export', join(root, 'out'));
  assert.equal(one.code, 0, one.err);
  const json = JSON.parse(one.out);
  assert.deepEqual(json.entries[0].unlistedImports, ['src/b.ts']);
  assert.equal(json.projects[0].dirty, 1);
  assert.equal(readFileSync(join(root, 'out/site/src/a.ts'), 'utf8'), "import './b.ts';\r\n");
  assert.ok(existsSync(join(root, 'out/site/src/b.ts')));
  const both = run('--entry', 'one,two', '--tasks');
  assert.equal(both.code, 2);
  assert.match(both.out, /`two`: src\/gone\.ts is missing at site@/);
  assert.match(run('--entry', 'three').err, /No catalogue entry 'three'/);
});
