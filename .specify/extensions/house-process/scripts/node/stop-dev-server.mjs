#!/usr/bin/env node
// Stop a dev server the agent started (wrangler dev, vite, astro), found by its port.
//
// Stopping `wrangler dev` means stopping `workerd`, which holds the port, and the `node` process running
// wrangler above it; stop only one and the other lingers or restarts it. `pkill -f` from an agent shell
// can match and kill the agent's own shell. This finds the process listening on each port, checks it is a
// dev server, walks up through its `node` and `workerd` parents while their command lines match --match,
// and stops the top one and everything under it (wrangler also runs a second `workerd` and an `esbuild`
// service), top first. It never stops a shell or any process this script runs under, and refuses a port
// held by something that isn't a dev server. It prints names and process ids only, never command lines
// (they can carry file paths and flags).
//
// Windows reads netstat and one CIM query (through the powershell.exe every Windows has); Linux reads
// /proc and ps (a cloud image may have no lsof); macOS uses lsof and ps.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { isMain, list, Refusal, runMain } from './cli.mjs';

const USAGE = `node .specify/extensions/house-process/scripts/node/stop-dev-server.mjs --port 8787[,5173] \\
  [--match "wrangler|workerd|miniflare|vite|svelte-kit|astro"] [--timeout 15]`;

/** A process counts as part of the dev server if its name or command line matches this. */
export const DEV_SERVER = 'wrangler|workerd|miniflare|vite|svelte-kit|astro';
/** Only these may be stopped as a server's parents: never a shell or a terminal. */
const PARENT = /^(node|workerd|bun)(\.exe)?$/i;

// --- Reading the machine -------------------------------------------------------------------------

/** The pids listening on `port`, from `netstat -ano -p TCP[v6]`. The state word is translated on some machines, so a listener is told by its empty foreign address. */
export function netstatListeners(text, port) {
  const pids = new Set();
  for (const line of text.split(/\r?\n/)) {
    const [proto, local, foreign, ...rest] = line.trim().split(/\s+/);
    if (proto !== 'TCP' || !/^(0\.0\.0\.0|\[::\]):0$/.test(foreign ?? '')) continue;
    if (local.slice(local.lastIndexOf(':') + 1) === String(port)) pids.add(Number(rest.at(-1)));
  }
  return [...pids].filter((pid) => pid > 0);
}

/** The socket inodes listening on `port`, from /proc/net/tcp or tcp6 (state 0A; the port in hex). */
export function procNetListeners(text, port) {
  const hex = port.toString(16).toUpperCase().padStart(4, '0');
  return text
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter((f) => f[3] === '0A' && f[1]?.split(':')[1] === hex)
    .map((f) => f[9]);
}

const quiet = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  } catch (error) {
    if (error.code === 'ENOENT') throw new Refusal(`${cmd} isn't on this machine: can't look for the server.`);
    return String(error.stdout ?? '');
  }
};
const attempt = (read, otherwise) => {
  try {
    return read();
  } catch {
    return otherwise;
  }
};

export function listenerPids(port) {
  if (process.platform === 'win32') return netstatListeners(`${quiet('netstat', ['-ano', '-p', 'TCP'])}\n${quiet('netstat', ['-ano', '-p', 'TCPv6'])}`, port);
  if (process.platform !== 'linux') return [...new Set(quiet('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t']).split('\n').filter(Boolean).map(Number))];
  const inodes = new Set(['tcp', 'tcp6'].flatMap((f) => procNetListeners(attempt(() => readFileSync(`/proc/net/${f}`, 'utf8'), ''), port)).map((i) => `socket:[${i}]`));
  if (inodes.size === 0) return [];
  return readdirSync('/proc')
    .filter((d) => /^\d+$/.test(d))
    .filter((pid) => attempt(() => readdirSync(`/proc/${pid}/fd`), []).some((fd) => inodes.has(attempt(() => readlinkSync(`/proc/${pid}/fd/${fd}`), ''))))
    .map(Number);
}

const leaf = (path) => path.replace(/ \(deleted\)$/, '').split('/').at(-1);

/** Every process: pid -> { pid, parent, name, command, started? }. */
export function processTable() {
  const table = new Map();
  if (process.platform === 'win32') {
    const query = "[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-CimInstance Win32_Process | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; parent = $_.ParentProcessId; name = $_.Name; command = $_.CommandLine; started = $(if ($_.CreationDate) { $_.CreationDate.Ticks } else { 0 }) } } | ConvertTo-Json -Compress";
    for (const p of JSON.parse(quiet('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', query]))) table.set(p.pid, { ...p, command: p.command ?? '' });
    return table;
  }
  for (const line of quiet('ps', ['-eo', 'pid=,ppid=,args=']).split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(line);
    if (!m) continue;
    const pid = Number(m[1]);
    // The program's file, not `ps -o comm`: recent Node names its main thread "MainThread" there.
    const exe = process.platform === 'linux' ? attempt(() => leaf(readlinkSync(`/proc/${pid}/exe`)), '') : '';
    table.set(pid, { pid, parent: Number(m[2]), name: exe || leaf(m[3].split(' ')[0]), command: m[3] });
  }
  return table;
}

// --- Choosing what to stop -----------------------------------------------------------------------

/** A process's parent, unless the id has been reused since (Windows keeps a dead parent's id). */
function parentOf(table, p) {
  const up = table.get(p.parent);
  return !up || up.pid === p.pid || (up.started && p.started && up.started > p.started) ? undefined : up;
}

/** This script's own ancestors (the agent's shell, the agent), itself included: never stopped. */
export function ancestors(table, pid) {
  const out = new Set();
  for (let p = table.get(pid) ?? { pid }; p && !out.has(p.pid); p = parentOf(table, p)) out.add(p.pid);
  return out;
}

/**
 * The processes to stop for one listener, top first so a parent can't restart what was just stopped,
 * or { refused } with the reason. Everything under the top of the chain goes too.
 */
export function serverTree(table, pid, { protectedPids, match = DEV_SERVER }) {
  const re = new RegExp(match, 'i');
  const isServer = (p) => re.test(p.name) || re.test(p.command);
  const info = table.get(pid);
  if (!info) return { stop: [] };
  if (protectedPids.has(pid)) return { stop: [], refused: `held by ${info.name} (${pid}), which runs this script. Not stopped.` };
  if (!isServer(info)) return { stop: [], refused: `held by ${info.name} (${pid}), which doesn't look like a dev server (--match '${match}'). Not stopped.` };
  let top = info;
  for (let up = parentOf(table, top); up && !protectedPids.has(up.pid) && PARENT.test(up.name) && isServer(up); up = parentOf(table, top)) top = up;
  const stop = [top];
  for (let i = 0; i < stop.length; i++) {
    for (const child of table.values()) {
      if (parentOf(table, child) === stop[i] && !stop.includes(child) && !protectedPids.has(child.pid)) stop.push(child);
    }
  }
  return { stop };
}

/**
 * Whether a process still runs. On Linux and macOS a stopped one stays listed (state Z) until its parent
 * collects it, which an agent's shell may never do: that one is gone.
 */
export function alive(pid) {
  try {
    process.kill(pid, 0);
  } catch (error) {
    return error.code === 'EPERM';
  }
  if (process.platform === 'win32') return true;
  const state = process.platform === 'linux' ? attempt(() => readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').at(-1), 'Z') : quiet('ps', ['-o', 'stat=', '-p', String(pid)]).trim() || 'Z';
  return !state.startsWith('Z');
}

/** Stops the server on one port; returns { ok, line } to print. */
export async function stopPort(port, { match, timeoutSeconds = 15 } = {}) {
  const listeners = listenerPids(port);
  if (listeners.length === 0) return { ok: true, line: `Port ${port}: nothing listening.` };
  const table = processTable();
  const protectedPids = ancestors(table, process.pid);
  const stop = new Map();
  for (const pid of listeners) {
    const tree = serverTree(table, pid, { protectedPids, match });
    if (tree.refused) return { ok: false, line: `Port ${port}: ${tree.refused}` };
    for (const p of tree.stop) stop.set(p.pid, p);
  }
  for (const pid of stop.keys()) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH' && alive(pid)) throw new Refusal(`Port ${port}: couldn't stop process ${pid} (${error.code}).`);
    }
  }
  const names = [...stop.values()].map((p) => `${p.name} (${p.pid})`).join(', ');
  const deadline = Date.now() + timeoutSeconds * 1000;
  const busy = () => [...stop.keys()].some(alive) || listenerPids(port).length > 0;
  while (busy()) {
    if (Date.now() > deadline) return { ok: false, line: `Port ${port}: stopped ${names || 'nothing'}, but the port or a process is still there after ${timeoutSeconds}s.` };
    await sleep(250);
  }
  return { ok: true, line: `Port ${port}: stopped ${names}; the port is free.` };
}

if (isMain(import.meta.url)) {
  const options = { port: { type: 'string', multiple: true }, match: { type: 'string', default: DEV_SERVER }, timeout: { type: 'string', default: '15' } };
  await runMain({ usage: USAGE, options }, async (o) => {
    const ports = list(o.port).map(Number);
    if (ports.length === 0) throw new Refusal('--port is missing.');
    for (const port of ports) if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Refusal(`Not a port: ${port}.`);
    let failed = false;
    for (const port of ports) {
      const { ok, line } = await stopPort(port, { match: o.match, timeoutSeconds: Number(o.timeout) });
      console.log(line);
      failed ||= !ok;
    }
    return failed ? 1 : 0;
  });
}
