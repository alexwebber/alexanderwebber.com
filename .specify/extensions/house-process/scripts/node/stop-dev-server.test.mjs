import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { test } from 'node:test';
import { alive, ancestors, netstatListeners, procNetListeners, serverTree } from './stop-dev-server.mjs';
import { folder, script, write } from './testing.mjs';

test('reads netstat, whatever its language', () => {
  const text = '  Proto  Local Address  Foreign Address  State  PID\r\n  TCP    127.0.0.1:8787   0.0.0.0:0   ABHÖREN   41\r\n  TCP    [::1]:8787   [::]:0   LISTENING   42\r\n  TCP    127.0.0.1:8787   127.0.0.1:50000   ESTABLISHED   43\r\n  TCP    0.0.0.0:18787   0.0.0.0:0   LISTENING   44\r\n';
  assert.deepEqual(netstatListeners(text, 8787), [41, 42]);
});
test('reads /proc/net/tcp', () => {
  const text = '  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode\n   0: 0100007F:2253 00000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 777 1\n   1: 0100007F:2253 0100007F:C350 01 00000000:00000000 00:00000000 00000000  1000        0 778 1\n';
  assert.deepEqual(procNetListeners(text, 8787), ['777']);
});

const processes = (...rows) => new Map(rows.map(([pid, parent, name, command = name, started]) => [pid, { pid, parent, name, command, started }]));
const WRANGLER = [
  [10, 1, 'bash'],
  [20, 10, 'node', 'node npm run dev'],
  [30, 20, 'node', 'node wrangler dev'],
  [40, 30, 'workerd'],
  [41, 30, 'workerd'],
  [42, 30, 'esbuild'],
  [50, 10, 'node', 'node vite'],
];
test('stops wrangler from its top, and never the shell or the npm above it', () => {
  assert.deepEqual(serverTree(processes(...WRANGLER), 40, { protectedPids: new Set() }).stop.map((p) => p.pid), [30, 40, 41, 42]);
});
test('refuses its own ancestors and anything that is no dev server', () => {
  const table = processes(...WRANGLER, [60, 1, 'postgres']);
  assert.match(serverTree(table, 60, { protectedPids: new Set() }).refused, /doesn't look like a dev server/);
  assert.match(serverTree(table, 40, { protectedPids: ancestors(table, 40) }).refused, /runs this script/);
  assert.deepEqual([...ancestors(table, 42)], [42, 30, 20, 10]);
});
test("a reused id isn't a parent", () => {
  const table = processes([10, 1, 'node', 'node vite', 200], [20, 10, 'node', 'node vite', 100]);
  assert.deepEqual(serverTree(table, 20, { protectedPids: new Set() }).stop.map((p) => p.pid), [20]);
  assert.deepEqual(serverTree(table, 10, { protectedPids: new Set() }).stop.map((p) => p.pid), [10]);
});

const freePort = () => new Promise((done) => {
  const server = createServer().listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => done(port));
  });
});
const SERVER = "import { createServer } from 'node:net';\ncreateServer().listen(Number(process.argv[2]), '127.0.0.1', () => console.log('up'));\n";

test('stops a real server with its parent and its other child, and frees the port', async () => {
  const dir = folder();
  write(dir, {
    'serve.mjs': SERVER,
    'idle.mjs': 'setInterval(() => {}, 1000);\n',
    'fake-vite.mjs': "import { spawn } from 'node:child_process';\nconst idle = spawn(process.execPath, ['idle.mjs']);\nconst s = spawn(process.execPath, ['serve.mjs', process.argv[2], 'vite']);\ns.stdout.on('data', () => console.log(JSON.stringify([idle.pid, s.pid])));\nsetInterval(() => {}, 1000);\n",
  });
  const port = await freePort();
  const parent = spawn(process.execPath, ['fake-vite.mjs', String(port)], { cwd: dir, stdio: ['ignore', 'pipe', 'inherit'] });
  const gone = new Promise((done) => parent.on('exit', done));
  const children = JSON.parse(await new Promise((done) => parent.stdout.once('data', (d) => done(String(d)))));
  const r = script('stop-dev-server.mjs', ['--port', String(port)], dir);
  assert.equal(r.code, 0, r.out + r.err);
  assert.match(r.out, /the port is free/);
  await gone;
  for (const pid of children) assert.equal(alive(pid), false);
  assert.match(script('stop-dev-server.mjs', ['--port', String(port)], dir).out, /nothing listening/);
});
test('leaves a server that is no dev server running', async () => {
  const dir = folder();
  write(dir, { 'serve.mjs': SERVER });
  const port = await freePort();
  const child = spawn(process.execPath, ['serve.mjs', String(port)], { cwd: dir, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((done) => child.stdout.once('data', done));
  const r = script('stop-dev-server.mjs', ['--port', String(port)], dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /Not stopped/);
  process.kill(child.pid, 0);
  child.kill('SIGKILL');
  await new Promise((done) => child.on('exit', done));
});
