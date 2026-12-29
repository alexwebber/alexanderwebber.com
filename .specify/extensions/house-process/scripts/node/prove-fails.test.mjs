import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { judge, parsePlan, relPath, simulate } from './prove-fails.mjs';
import { HERE, folder, git, repo, script, write } from './testing.mjs';

// A checker that fails on the word BAD anywhere, naming the file; `loud` prints the line as well.
const CHECK = `import { readdirSync, readFileSync } from 'node:fs';
let bad = false;
for (const e of readdirSync('src', { recursive: true, withFileTypes: true })) {
if (!e.isFile()) continue;
const file = (e.parentPath + '/' + e.name).replaceAll('\\\\', '/');
for (const line of readFileSync(file, 'utf8').split('\\n')) if (line.includes('BAD')) { bad = true; console.log(file + (process.env.LOUD ? ': ' + line : '')); }
}
process.exit(bad ? 1 : 0);
`;
const FILES = { 'check.mjs': CHECK, 'src/a.txt': '\uFEFFone\r\ntwo\r\n', 'src/b.txt': 'fine\n' };
const COMMANDS = [{ name: 'check', run: 'node check.mjs' }];
const PLANTS = [
  { name: 'in a file', edits: [{ file: 'src/a.txt', find: 'two', replace: 'two\nBAD' }], expect: ['check'], mustNotPrint: ['BAD'] },
  { name: 'a new file', edits: [{ file: 'src/new/deep/c.txt', create: 'BAD' }], expect: ['check'] },
];
const drill = (dir, plan, ...args) => {
  const file = join(folder(), 'plan.json');
  writeFileSync(file, JSON.stringify(plan));
  return script('prove-fails.mjs', ['--plan', file, ...args], dir);
};

for (const mode of ['batch', 'each']) {
  test(`catches each plant and restores every byte (${mode})`, () => {
    const dir = repo(FILES);
    const r = drill(dir, { commands: COMMANDS, plants: PLANTS }, '--mode', mode);
    assert.equal(r.code, 0, r.out + r.err);
    assert.match(r.out, /\| in a file \| check \| check \| CAUGHT \| - \|/);
    assert.equal(readFileSync(join(dir, 'src/a.txt'), 'utf8'), FILES['src/a.txt']);
    assert.ok(!existsSync(join(dir, 'src/new')));
    assert.equal(git(dir, 'status', '--porcelain'), '');
  });
}
test('a leak and a miss exit 1, and the value is never printed', () => {
  const dir = repo(FILES);
  const plan = { commands: [{ ...COMMANDS[0], env: { LOUD: '1' } }], plants: [PLANTS[0], { name: 'harmless', edits: [{ file: 'src/b.txt', append: 'ok\n' }], expect: ['check'] }] };
  const r = drill(dir, plan, '--show-output');
  assert.equal(r.code, 1);
  assert.match(r.out, /\| in a file \| check \| check \| CAUGHT, LEAK \| check \|/);
  assert.match(r.out, /\| harmless \| check \| - \| MISSED \(check failed, output didn't match\) \|/);
  assert.ok(!r.out.includes('BAD'));
});
test('a hang is a miss, and is stopped', () => {
  const dir = repo({ ...FILES, 'hang.mjs': "import { existsSync } from 'node:fs';\nif (existsSync('src/hang')) { console.log('src/hang'); setInterval(() => {}, 1000); }\n" });
  const started = Date.now();
  const r = drill(dir, { commands: [{ name: 'hang', run: 'node hang.mjs', timeoutSeconds: 2 }], plants: [{ name: 'h', edits: [{ file: 'src/hang', create: '' }], expect: ['hang'] }] });
  assert.equal(r.code, 1);
  assert.match(r.out, /MISSED \(hang timed out\)/);
  assert.ok(Date.now() - started < 20_000);
});
test('a red baseline and a wrong plan exit 2, with nothing planted', () => {
  const dir = repo({ ...FILES, 'src/b.txt': 'BAD\n' });
  assert.match(drill(dir, { commands: COMMANDS, plants: PLANTS }).err, /Baseline is red \(check\)/);
  const wrong = (edits) => drill(dir, { commands: COMMANDS, plants: [{ name: 'w', edits, expect: ['check'] }] });
  for (const [edits, message] of [
    [[{ file: 'src/b.txt', create: '' }], /already exists/],
    [[{ file: 'src/b.txt', find: 'nope', replace: '' }], /occurs 0 times/],
    [[{ file: '../x', create: '' }], /outside the repository/],
    [[{ file: '.git/config', append: '' }], /won't plant in \.git/],
  ]) {
    const r = wrong(edits);
    assert.equal(r.code, 2);
    assert.match(r.err, message);
  }
  assert.equal(git(dir, 'status', '--porcelain'), '');
});
test('a killed run is refused next time, then restored', async () => {
  const dir = repo({ ...FILES, 'slow.mjs': "import { existsSync } from 'node:fs';\nif (existsSync('src/slow')) setTimeout(() => {}, 4000);\n" });
  const file = join(folder(), 'plan.json');
  writeFileSync(file, JSON.stringify({ commands: [{ name: 'slow', run: 'node slow.mjs' }], plants: [{ name: 's', edits: [{ file: 'src/slow', create: '' }, { file: 'src/b.txt', append: 'x' }], expect: ['slow'] }] }));
  const child = spawn(process.execPath, [join(HERE, 'prove-fails.mjs'), '--plan', file, '--skip-baseline'], { cwd: dir, stdio: 'ignore' });
  for (let i = 0; i < 100 && readFileSync(join(dir, 'src/b.txt'), 'utf8') === FILES['src/b.txt']; i++) await sleep(50);
  child.kill('SIGKILL');
  await new Promise((done) => child.on('exit', done));
  assert.equal(readFileSync(join(dir, 'src/b.txt'), 'utf8'), 'fine\nx');
  assert.match(script('prove-fails.mjs', ['--plan', file], dir).err, /previous run left planted files/);
  assert.equal(script('prove-fails.mjs', ['--restore'], dir).code, 0);
  assert.equal(git(dir, 'status', '--porcelain'), '');
});
test('Ctrl+C restores', { skip: process.platform === 'win32' && 'Node on Windows cannot send itself an interrupt' }, async () => {
  const dir = repo({ ...FILES, 'slow.mjs': 'setTimeout(() => {}, 20000);\n' });
  const file = join(folder(), 'plan.json');
  writeFileSync(file, JSON.stringify({ commands: [{ name: 'slow', run: 'node slow.mjs' }], plants: [{ name: 's', edits: [{ file: 'src/b.txt', append: 'x' }], expect: ['slow'] }] }));
  const child = spawn(process.execPath, [join(HERE, 'prove-fails.mjs'), '--plan', file, '--skip-baseline'], { cwd: dir, stdio: 'ignore' });
  for (let i = 0; i < 100 && readFileSync(join(dir, 'src/b.txt'), 'utf8') === FILES['src/b.txt']; i++) await sleep(50);
  child.kill('SIGINT');
  assert.equal(await new Promise((done) => child.on('exit', done)), 1);
  assert.equal(git(dir, 'status', '--porcelain'), '');
});

test('the default match takes either slash; an unknown command and a bad pattern are refused', () => {
  const failed = (output) => [{ name: 'check', failed: true, exit: 1, output }];
  const plant = { name: 'p', expect: ['check'] };
  assert.equal(judge(plant, ['src/a.txt'], failed('at SRC\\a.txt:1')).verdict, 'CAUGHT');
  assert.match(judge(plant, ['src/a.txt'], failed('src/aXtxt')).verdict, /^MISSED/);
  assert.throws(() => parsePlan(JSON.stringify({ commands: COMMANDS, plants: [{ ...PLANTS[0], expect: ['x'] }] })), /isn't a command/);
  assert.throws(() => parsePlan(JSON.stringify({ commands: COMMANDS, plants: [{ ...PLANTS[0], match: '(' }] })), /isn't a regular expression/);
});
test('edits in one plan build on each other, in the file\'s own line endings', () => {
  const dir = folder();
  write(dir, { 'a.txt': 'one\r\n' });
  const { sim } = simulate(dir, [{ name: 'p', edits: [{ file: 'a.txt', append: 'two\n' }, { file: './a.txt', find: 'two', replace: '$& three' }] }]);
  assert.equal(sim.get('a.txt').text, 'one\r\n$& three\r\n');
  assert.equal(relPath(dir, './x/../a.txt'), 'a.txt');
});
