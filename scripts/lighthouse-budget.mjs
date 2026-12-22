// Performance budget check (T045; plan.md Constraints, SC-006). Runs the Lighthouse 13.7.0 CLI
// (mobile, the default form factor) against one page of each type and checks:
// - performance score >= 90, and no failing accessibility (axe) audit
// - Running landing LCP <= 2.5 s
// - same-origin JS <= 10 KB gzip (the race-map script excepted)
// - HTML+CSS+JS <= 150 KB gzip
// - zero third-party requests on load
//
//   node scripts/lighthouse-budget.mjs                        # against astro preview of dist/
//   node scripts/lighthouse-budget.mjs --base-url=https://... # against a deployed site
//   node scripts/lighthouse-budget.mjs --path=/story-preview/long/ [--path=...]
//                                       # only these pages, e.g. previews in a SHELL_PREVIEW=1 build
//
// A page under the performance budget is measured twice more and judged on the median run, because
// scores on a shared 2-core CI runner are noisy. On PR #46 the first two pages measured lost 1-23
// points (all of it total blocking time) while the same build scored 100 locally and against
// production on the same runner; the likeliest cause is the just-started preview server still
// competing for the CPU.
//
// Page types that don't exist yet (not built, or 404 remotely) are skipped and listed. Results go
// to stdout, and to the job summary when GITHUB_STEP_SUMMARY is set. Non-blocking: quality.yml
// runs it, the build gate doesn't.
import { execFile, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';

const execFileAsync = promisify(execFile);

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const PORT = 4322;
const KB = 1024;
const BUDGET = { performance: 90, landingLcpMs: 2500, jsGzip: 10 * KB, pageGzip: 150 * KB };
// The race page's interactive map loads on click, so it should never be in a load-time trace;
// if it ever is, it doesn't count against the JS budget (plan.md Constraints).
const MAP_SCRIPT = /maplibre|race-map/i;
/** Lighthouse 13's scored performance metrics, as [audit id, short name]. */
const PERF_METRICS = [
  ['first-contentful-paint', 'FCP'],
  ['largest-contentful-paint', 'LCP'],
  ['total-blocking-time', 'TBT'],
  ['cumulative-layout-shift', 'CLS'],
  ['speed-index', 'SI'],
];

/**
 * A package's CLI as `[node, its bin file]`. Not `npx`: on Windows that's `npx.cmd`, which Node
 * won't spawn without a shell, and a shell would split the quoted Chrome flags and leave
 * `child.kill()` stopping the shell instead of the preview server.
 */
function bin(pkg, name = pkg) {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'node_modules', pkg, 'package.json'), 'utf8'));
  const entry = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin[name];
  return [process.execPath, join(ROOT, 'node_modules', pkg, entry)];
}

/** First built page under dist/<dir>/ (e.g. one run page), as a site path. */
function firstBuilt(dir) {
  const full = join(DIST, dir);
  if (!existsSync(full)) return undefined;
  const entry = readdirSync(full, { withFileTypes: true }).find(
    (e) => e.isDirectory() && existsSync(join(full, e.name, 'index.html')),
  );
  return entry ? `/${dir}/${entry.name}/` : undefined;
}

const PAGE_TYPES = [
  { type: 'site home', path: () => '/' },
  { type: 'running landing', path: () => '/running/', landing: true },
  { type: 'goals', path: () => '/running/goals/' },
  { type: 'training', path: () => '/running/training/' },
  { type: 'training year', path: () => firstBuilt('running/training') },
  { type: 'run', path: () => firstBuilt('running/runs') },
  { type: 'races', path: () => '/running/races/' },
  { type: 'race', path: () => firstBuilt('running/races') },
  { type: 'health', path: () => '/running/health/' },
  { type: 'fundraising', path: () => '/running/fundraising/' },
  { type: 'story', path: () => '/running/story/' },
  // The CV (spec 004 T101): skipped until data/cv/page.yaml exists, so the nightly run checks the real page from launch.
  { type: 'cv', path: () => '/cv/' },
  // Writing (spec 005 T040): skipped until data/writing/section.yaml exists (slice 1b), so the nightly
  // run checks the real pages from launch. A brief is the first one built (dates sort before names).
  { type: 'writing', path: () => '/writing/' },
  { type: 'writing intro', path: () => '/writing/agentic-perspectives/' },
  { type: 'brief', path: () => firstBuilt('writing/agentic-perspectives') },
];

async function exists(baseUrl, path, local) {
  if (local) return existsSync(join(DIST, path, 'index.html'));
  const res = await fetchRetrying(new URL(path, baseUrl), { method: 'HEAD', redirect: 'follow' });
  return res.ok;
}

export const PREVIEW_ARGS = (port = PORT) => ['preview', '--port', String(port), '--ignore-lock'];

/**
 * Waits for a spawned preview server to answer on `url`, capturing its stdout/stderr so a failed
 * start prints the child's own error instead of timing out silently. Once listening, drains the
 * pipes so the server never blocks on a full stdio buffer.
 */
export async function waitForPreview(
  child,
  url,
  { timeoutMs = 30_000, pollMs = 500, probe = async (u) => (await fetch(u)).ok } = {},
) {
  const output = [];
  let bytes = 0;
  const keep = (chunk) => {
    const text = String(chunk);
    if (bytes < 8192) {
      output.push(text);
      bytes += text.length;
    }
  };
  child.stdout?.on('data', keep);
  child.stderr?.on('data', keep);
  let closed;
  let spawnErr;
  // Listen on `close` (not `exit`) so stdout/stderr have finished flushing before we report the error.
  child.once('close', (code, signal) => {
    closed = { code, signal };
  });
  child.once('error', (err) => {
    spawnErr = err;
  });
  const detail = () => {
    const text = output.join('').trim();
    return text ? `\n${text}` : '';
  };
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (spawnErr) throw new Error(`astro preview failed to start on ${url}: ${spawnErr.message}${detail()}`);
    if (closed) {
      const why = closed.signal ? `signal ${closed.signal}` : `exit code ${closed.code}`;
      throw new Error(`astro preview exited before listening on ${url} (${why})${detail()}`);
    }
    try {
      if (await probe(url)) {
        child.stdout?.removeListener('data', keep);
        child.stderr?.removeListener('data', keep);
        child.stdout?.resume();
        child.stderr?.resume();
        return { url, stop: () => child.kill() };
      }
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }
  child.kill();
  throw new Error(`astro preview did not start on ${url} within ${timeoutMs / 1000} s${detail()}`);
}

async function startPreview() {
  // CLAUDECODE/AI_AGENT cleared: Astro 7 backgrounds `astro preview` under a coding agent.
  // --ignore-lock lets Lighthouse serve on :4322 even when another preview server is running elsewhere.
  const [node, astro] = bin('astro');
  const child = spawn(node, [astro, ...PREVIEW_ARGS(PORT)], {
    cwd: ROOT,
    env: { ...process.env, CLAUDECODE: '', AI_AGENT: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return waitForPreview(child, `http://localhost:${PORT}/`);
}

// Asynchronous, so the event loop keeps running during the 10-20 s Lighthouse takes. A blocking
// spawnSync froze fetch's keep-alive timers, so the next page's first fetch reused a socket the
// preview server had already closed (5 s idle) and failed with "other side closed".
async function runLighthouse(url) {
  const dir = mkdtempSync(join(tmpdir(), 'lh-'));
  const out = join(dir, 'report.json');
  const [node, lighthouse] = bin('lighthouse');
  try {
    await execFileAsync(
      node,
      [
        lighthouse,
        url,
        '--only-categories=performance,accessibility',
        '--output=json',
        `--output-path=${out}`,
        '--chrome-flags=--headless=new --no-sandbox',
        '--quiet',
      ],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * KB * KB },
    ).catch((err) => {
      throw new Error(`lighthouse failed for ${url}:\n${err.stderr ?? err.message}`);
    });
    return JSON.parse(readFileSync(out, 'utf8'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** fetch, retried on a dropped keep-alive socket (a fresh connection then succeeds). */
async function fetchRetrying(url, init) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      if (err?.cause?.code !== 'UND_ERR_SOCKET' || attempt === 3) throw err;
    }
  }
}

async function gzipBytes(url) {
  const res = await fetchRetrying(url, { headers: { 'accept-encoding': 'identity' } });
  return gzipSync(Buffer.from(await res.arrayBuffer())).length;
}

async function checkPage(page, url, lhr) {
  const failures = [];
  const origin = new URL(url).origin;
  const perf = Math.round((lhr.categories.performance.score ?? 0) * 100);
  if (perf < BUDGET.performance) {
    // Which metrics cost the points, so a CI-only drop can be read from the job summary.
    const metrics = PERF_METRICS.map(([id, name]) => `${name} ${lhr.audits[id].displayValue} (${Math.round((lhr.audits[id].score ?? 0) * 100)})`);
    failures.push(`performance ${perf} < ${BUDGET.performance}: ${metrics.join(', ')}`);
  }

  const a11y = Math.round((lhr.categories.accessibility.score ?? 0) * 100);
  const a11yFailed = lhr.categories.accessibility.auditRefs
    .filter((ref) => ref.weight > 0 && lhr.audits[ref.id].score === 0)
    .map((ref) => ref.id);
  if (a11yFailed.length > 0) failures.push(`accessibility audits failed: ${a11yFailed.join(', ')}`);

  const lcp = lhr.audits['largest-contentful-paint'].numericValue;
  if (page.landing && lcp > BUDGET.landingLcpMs) failures.push(`LCP ${(lcp / 1000).toFixed(2)} s > 2.5 s`);

  const requests = (lhr.audits['network-requests'].details?.items ?? []).filter((r) => /^https?:/.test(r.url));
  const thirdParty = requests.filter((r) => new URL(r.url).origin !== origin);
  if (thirdParty.length > 0) failures.push(`third-party requests: ${thirdParty.map((r) => new URL(r.url).host).join(', ')}`);

  let js = 0;
  let total = 0;
  for (const r of requests) {
    if (new URL(r.url).origin !== origin || !['Document', 'Stylesheet', 'Script'].includes(r.resourceType)) continue;
    const size = await gzipBytes(r.url);
    total += size;
    if (r.resourceType === 'Script' && !MAP_SCRIPT.test(r.url)) js += size;
  }
  if (js > BUDGET.jsGzip) failures.push(`JS ${(js / KB).toFixed(1)} KB gzip > 10 KB`);
  if (total > BUDGET.pageGzip) failures.push(`HTML+CSS+JS ${(total / KB).toFixed(1)} KB gzip > 150 KB`);

  return { type: page.type, url, perf, a11y, lcp, js, total, thirdParty: thirdParty.length, failures };
}

function report(results, skipped) {
  const lines = [
    '## Lighthouse budget (mobile)',
    '',
    '| Page | Perf | A11y | LCP | JS gzip | HTML+CSS+JS gzip | 3rd-party | Result |',
    '|---|---|---|---|---|---|---|---|',
    ...results.map(
      (r) =>
        `| ${r.type} (\`${new URL(r.url).pathname}\`) | ${r.perf}${r.scores ? ` (median of ${r.scores.join(', ')})` : ''} | ${r.a11y} | ${(r.lcp / 1000).toFixed(2)} s | ` +
        `${(r.js / KB).toFixed(1)} KB | ${(r.total / KB).toFixed(1)} KB | ${r.thirdParty} | ` +
        `${r.failures.length === 0 ? 'pass' : `**fail**: ${r.failures.join('; ')}`} |`,
    ),
  ];
  if (skipped.length > 0) lines.push('', `Not built yet, skipped: ${skipped.join(', ')}.`);
  const text = lines.join('\n') + '\n';
  process.stdout.write(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
}

async function main() {
  const baseArg = process.argv.find((a) => a.startsWith('--base-url='))?.slice('--base-url='.length);
  // Pages that only exist as test previews are measured with the same settings and budgets, by path.
  const onlyPaths = process.argv.filter((a) => a.startsWith('--path=')).map((a) => a.slice('--path='.length));
  const pageTypes = onlyPaths.length > 0 ? onlyPaths.map((path) => ({ type: path, path: () => path })) : PAGE_TYPES;
  const local = !baseArg;
  if (local && !existsSync(DIST)) {
    console.error('lighthouse-budget: dist/ not found; run `npm run build` first');
    process.exit(1);
  }
  const server = local ? await startPreview() : undefined;
  const baseUrl = baseArg ?? server.url;
  const results = [];
  const skipped = [];
  try {
    for (const page of pageTypes) {
      const path = page.path();
      if (!path || !(await exists(baseUrl, path, local))) {
        skipped.push(page.type);
        continue;
      }
      const url = new URL(path, baseUrl).href;
      let result = await checkPage(page, url, await runLighthouse(url));
      if (result.perf < BUDGET.performance) {
        const runs = [result];
        for (let i = 0; i < 2; i++) runs.push(await checkPage(page, url, await runLighthouse(url)));
        const scores = runs.map((r) => r.perf);
        result = { ...runs.toSorted((a, b) => a.perf - b.perf)[1], scores };
      }
      results.push(result);
    }
  } finally {
    server?.stop();
  }
  report(results, skipped);
  if (results.some((r) => r.failures.length > 0)) process.exit(1);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/lighthouse-budget.mjs')) await main();
