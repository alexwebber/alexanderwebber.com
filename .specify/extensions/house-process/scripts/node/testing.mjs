// What the script tests share: throwaway folders and repositories, and running a script for real.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
const folders = [];
after(() => folders.forEach((dir) => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })));
export const folder = () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'house-scripts-')));
  folders.push(dir);
  return dir;
};
export const write = (dir, files) => {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
};
export const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
/** A repository with its files committed. */
export const repo = (files, dir = folder()) => {
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  for (const [key, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['core.autocrlf', 'false'], ['commit.gpgsign', 'false']]) git(dir, 'config', key, value);
  write(dir, files);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'first');
  return dir;
};
export const script = (name, args, cwd, env) => {
  const r = spawnSync(process.execPath, [join(HERE, name), ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
