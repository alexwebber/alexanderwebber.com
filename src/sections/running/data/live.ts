// Freshness read from the live site before a deploy build (owner's pick, 2026-11-29; DECISIONS.md).
// scripts/live-freshness.ts writes it and the gate action names the file in LIVE_FRESHNESS_FILE, only
// for builds that deploy. "Last updated", "Figures updated" and their stale notices then take the later
// of the committed value and the live one, which is what the pages' scripts show once they have
// fetched the same routes. Without the variable (PR builds, tests, local builds) nothing changes.
import { readFileSync } from 'node:fs';

export interface LiveFreshness {
  running?: string;
  campaigns: Record<string, string>;
}

let cached: { file: string | undefined; live: LiveFreshness } | undefined;

/** The file named by LIVE_FRESHNESS_FILE, read once; empty when unset. A file that's set but unreadable fails the build. */
export function liveFreshness(file: string | undefined = process.env.LIVE_FRESHNESS_FILE || undefined): LiveFreshness {
  if (cached && cached.file === file) return cached.live;
  const live: LiveFreshness = file ? (JSON.parse(readFileSync(file, 'utf8')) as LiveFreshness) : { campaigns: {} };
  cached = { file, live: { running: live.running, campaigns: live.campaigns ?? {} } };
  return cached.live;
}

/** A campaign's live last read, if the file has one (own keys only: an id is any slug). */
export function liveReadAt(campaignId: string, live: LiveFreshness = liveFreshness()): string | undefined {
  return Object.hasOwn(live.campaigns, campaignId) ? live.campaigns[campaignId] : undefined;
}

/** The later of two UTC timestamps (YYYY-MM-DDTHH:MM:SSZ sorts as text); undefined only when both are. */
export function later<T extends string | undefined>(committed: T, live: string | undefined): T | string {
  if (live === undefined) return committed;
  if (committed === undefined) return live;
  return live > committed ? live : committed;
}
