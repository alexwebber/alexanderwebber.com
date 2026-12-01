// Deploy builds take freshness from the live site (DECISIONS.md 2026-11-29): the fetch script
// (scripts/live-freshness.ts) and the loaders' use of its file (src/sections/running/data/live.ts).
import { createServer, type Server } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { campaignsFrom, readLive, runningFrom, timestamp } from '../../scripts/live-freshness.ts';
import { loadFundraising } from '../../src/sections/running/data/fundraising.ts';
import { later, liveFreshness, liveReadAt } from '../../src/sections/running/data/live.ts';
import { buildFreshness } from '../../src/sections/running/data/load.ts';
import type { Campaign, RunningStore } from '../../src/sections/running/data/store/index.ts';
import { emptyOwner } from '../helpers/owner-data.ts';

const NOW = new Date('2026-11-28T20:18:00Z');

describe('the fetch script', () => {
  it('takes a UTC timestamp that is not in the future (5 minutes of skew allowed)', () => {
    expect(timestamp('2026-11-28T20:17:26Z', NOW)).toBe('2026-11-28T20:17:26Z');
    expect(timestamp('2026-11-28T20:22:59Z', NOW)).toBe('2026-11-28T20:22:59Z');
    expect(timestamp('2026-11-28T20:23:01Z', NOW)).toBeUndefined();
    for (const bad of ['2026-11-28 20:17:26', '2026-11-28T20:17:26.000Z', '2026-13-40T20:17:26Z', 1764361046000, null, undefined]) {
      expect(timestamp(bad, NOW)).toBeUndefined();
    }
  });

  it('reads the two routes as the Worker answers them', () => {
    expect(runningFrom({ intervals: { last_success_at: '2026-11-28T20:17:26Z' }, generated_at: '2026-11-28T20:17:26Z' }, NOW)).toBe('2026-11-28T20:17:26Z');
    expect(runningFrom({ intervals: {} }, NOW)).toBeUndefined();
    expect(runningFrom([], NOW)).toBeUndefined();
    expect(
      campaignsFrom(
        { campaigns: { 'brighton-2027': { last_read_at: '2026-11-28T20:17:22Z' }, 'Bad Id': { last_read_at: '2026-11-28T20:17:22Z' }, 'later-2028': { last_read_at: 'soon' } } },
        NOW,
      ),
    ).toEqual({ 'brighton-2027': '2026-11-28T20:17:22Z' });
    expect(campaignsFrom({ campaigns: [] }, NOW)).toEqual({});
  });

  describe('against a server', () => {
    let server: Server;
    let site: string;
    let fundraisingStatus = 200;
    beforeAll(async () => {
      server = createServer((req, res) => {
        if (req.url === '/running/api/freshness') {
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ intervals: { last_success_at: '2026-11-28T20:17:26Z' }, generated_at: '2026-11-28T20:17:26Z' }));
        } else if (req.url === '/running/api/fundraising-freshness' && fundraisingStatus === 200) {
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ campaigns: { 'brighton-2027': { last_read_at: '2026-11-28T20:17:22Z' } }, generated_at: '2026-11-28T20:17:22Z' }));
        } else {
          res.writeHead(fundraisingStatus).end();
        }
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const address = server.address();
      site = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
    });
    afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

    it('reads both routes', async () => {
      fundraisingStatus = 200;
      expect(await readLive({ site, now: () => NOW, retryDelayMs: 1 })).toEqual({
        live: { running: '2026-11-28T20:17:26Z', campaigns: { 'brighton-2027': '2026-11-28T20:17:22Z' } },
        notes: [],
      });
    });

    it('leaves out a route that keeps failing, with a note, and keeps the other', async () => {
      fundraisingStatus = 503;
      const { live, notes } = await readLive({ site, now: () => NOW, retryDelayMs: 1 });
      expect(live).toEqual({ running: '2026-11-28T20:17:26Z', campaigns: {} });
      expect(notes).toEqual(['/running/api/fundraising-freshness failed (Error: HTTP 503)']);
    });
  });
});

describe('the build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'live-freshness-'));
  const file = join(dir, 'live.json');
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  afterEach(() => {
    delete process.env.LIVE_FRESHNESS_FILE;
  });

  const CAMPAIGN: Campaign = { id: 'seaside-2027', race_id: 'seaside-2027', charity: { name: 'Example hospice' }, page_url: 'https://www.justgiving.com/page/example-seaside-2027' };
  const COMMITTED = '2026-11-28T08:17:27Z';
  const store = (): RunningStore => ({
    listRuns: async () => [],
    getRun: async () => undefined,
    getRaceTrack: async () => undefined,
    getHealthSeries: async () => [],
    getRefreshRecord: async () => ({ schema_version: 1, generated_at: COMMITTED, sources: { intervals: { last_data_change_at: COMMITTED, last_success_at_build: COMMITTED } } }),
    getCampaignFigures: async () => [{ schema_version: 1, campaign_id: CAMPAIGN.id, last_read_at: COMMITTED, points: [{ date: '2026-11-28', raised_pence: 100, supporters: 1 }] }],
    getOwner: async () =>
      emptyOwner({
        section: { focus_race: { race_id: 'seaside-2027', build_start: '2026-09-05', charity: { name: 'Example hospice' } } } as never,
        upcomingRaces: [{ id: 'seaside-2027', name: 'Seaside Marathon', date: '2027-04-04', distance: 'marathon' }],
        campaigns: [CAMPAIGN],
      }),
  });

  it('takes the later of two timestamps', () => {
    expect(later('2026-11-28T08:17:27Z', '2026-11-28T20:17:26Z')).toBe('2026-11-28T20:17:26Z');
    expect(later('2026-11-28T20:17:26Z', '2026-11-28T08:17:27Z')).toBe('2026-11-28T20:17:26Z');
    expect(later(undefined, '2026-11-28T20:17:26Z')).toBe('2026-11-28T20:17:26Z');
    expect(later('2026-11-28T08:17:27Z', undefined)).toBe('2026-11-28T08:17:27Z');
    expect(later(undefined, undefined)).toBeUndefined();
  });

  it('uses the committed values when no live file is named (PR builds, tests, local builds)', async () => {
    expect(liveFreshness(undefined)).toEqual({ running: undefined, campaigns: {} });
    expect((await buildFreshness(store())).lastSuccessAt).toBe(COMMITTED);
    expect((await loadFundraising('2026-11-28', store())).current?.lastReadAt).toBe(COMMITTED);
  });

  it('takes a later live time for "Last updated" and the campaign (the 28 Nov deploy)', async () => {
    writeFileSync(file, JSON.stringify({ running: '2026-11-28T20:17:26Z', campaigns: { 'seaside-2027': '2026-11-28T20:17:22Z' } }));
    process.env.LIVE_FRESHNESS_FILE = file;
    expect((await buildFreshness(store())).lastSuccessAt).toBe('2026-11-28T20:17:26Z');
    expect((await loadFundraising('2026-11-28', store())).current?.lastReadAt).toBe('2026-11-28T20:17:22Z');
  });

  it('keeps an older live time from hiding a real outage, and ignores a campaign it lacks', async () => {
    const older = join(dir, 'older.json'); // live.ts reads each file once
    writeFileSync(older, JSON.stringify({ running: '2026-11-27T06:00:00Z', campaigns: { 'other-2028': '2026-11-28T20:17:22Z' } }));
    process.env.LIVE_FRESHNESS_FILE = older;
    expect((await buildFreshness(store())).lastSuccessAt).toBe(COMMITTED);
    expect((await loadFundraising('2026-11-28', store())).current?.lastReadAt).toBe(COMMITTED);
    expect(liveReadAt('constructor')).toBeUndefined();
  });
});
