// Deploy builds take freshness from the live site (owner's pick, 2026-11-29; DECISIONS.md).
//
// A refresh that finds nothing new makes no commit, so refresh.json and a campaign's last_read_at can
// lag the live record by many hours. On 28 Nov a merge deployed 12 hours after the last data commit,
// and every Running page's HTML carried "These figures may be out of date" while Refresh was green.
// The pages' scripts already fetch the Worker's two freshness routes and correct the text after
// load; this reads the same values before the build, so the HTML says what those scripts would.
// A real outage (Refresh failing) leaves the live values old too, so the notice still shows.
//
//   node scripts/live-freshness.ts <out.json>
//
// Writes { running?, campaigns } with every value checked: a UTC timestamp, not in the future. A
// route that fails, or a value that doesn't check, is left out with a notice, and the build uses the
// committed value for it as before. It always exits 0, so it never fails the gate. Only deploy builds
// run it (the gate action's live-freshness input).
import { writeFileSync } from 'node:fs';
import { isMain } from './lib/walk.ts';

export const SITE = 'https://alexanderwebber.com';
const RUNNING_ROUTE = '/running/api/freshness';
const FUNDRAISING_ROUTE = '/running/api/fundraising-freshness';
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Clock skew allowed between the Worker and the runner. */
const SKEW_MS = 5 * 60_000;

export interface LiveFreshness {
  /** The running data's last successful fetch; absent when the route gave none. */
  running?: string;
  /** Each active campaign's last read that matched the site, by campaign id. */
  campaigns: Record<string, string>;
}

/** A UTC timestamp that isn't in the future, or undefined. */
export function timestamp(value: unknown, now: Date): string | undefined {
  if (typeof value !== 'string' || !UTC.test(value)) return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && ms <= now.getTime() + SKEW_MS ? value : undefined;
}

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>)[key] : undefined;
}

/** `{ intervals: { last_success_at } }` from /running/api/freshness. */
export function runningFrom(body: unknown, now: Date): string | undefined {
  return timestamp(field(field(body, 'intervals'), 'last_success_at'), now);
}

/** `{ campaigns: { <id>: { last_read_at } } }` from /running/api/fundraising-freshness. */
export function campaignsFrom(body: unknown, now: Date): Record<string, string> {
  const campaigns = field(body, 'campaigns');
  const out: Record<string, string> = {};
  if (typeof campaigns !== 'object' || campaigns === null || Array.isArray(campaigns)) return out;
  for (const [id, entry] of Object.entries(campaigns)) {
    const at = timestamp(field(entry, 'last_read_at'), now);
    if (SLUG.test(id) && at) out[id] = at;
  }
  return out;
}

async function getJson(url: string, retryDelayMs: number): Promise<unknown> {
  let last: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
      if (res.ok) return await res.json();
      last = new Error(`HTTP ${res.status}`);
    } catch (error) {
      last = error;
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, retryDelayMs * attempt));
  }
  throw last;
}

export interface ReadOptions {
  site?: string;
  now?: () => Date;
  /** The wait before a second try; doubled before the third. */
  retryDelayMs?: number;
}

/** Both routes; a route that fails gives nothing, and the build keeps its committed value for it. */
export async function readLive({ site = SITE, now = () => new Date(), retryDelayMs = 2_000 }: ReadOptions = {}): Promise<{ live: LiveFreshness; notes: string[] }> {
  const notes: string[] = [];
  const live: LiveFreshness = { campaigns: {} };
  try {
    const running = runningFrom(await getJson(site + RUNNING_ROUTE, retryDelayMs), now());
    if (running) live.running = running;
    else notes.push(`${RUNNING_ROUTE} gave no valid last_success_at`);
  } catch (error) {
    notes.push(`${RUNNING_ROUTE} failed (${String(error)})`);
  }
  try {
    live.campaigns = campaignsFrom(await getJson(site + FUNDRAISING_ROUTE, retryDelayMs), now());
  } catch (error) {
    notes.push(`${FUNDRAISING_ROUTE} failed (${String(error)})`);
  }
  return { live, notes };
}

if (isMain(import.meta.url)) {
  const out = process.argv[2];
  if (!out) {
    console.error('usage: node scripts/live-freshness.ts <out.json>');
    process.exit(2);
  }
  const { live, notes } = await readLive();
  for (const note of notes) console.log(`::notice::live freshness: ${note}; the build uses the committed value.`);
  writeFileSync(out, `${JSON.stringify(live, null, 2)}\n`);
  const ids = Object.keys(live.campaigns);
  console.log(`live-freshness: running ${live.running ?? 'none'}; campaigns ${ids.length ? ids.map((id) => `${id} ${live.campaigns[id]}`).join(', ') : 'none'}`);
}
