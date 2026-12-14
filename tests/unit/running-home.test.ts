// Running's door on the home page (spec 006 T033; contracts/section-entries.md; data-model.md *Running
// door*), rendered with Astro's container API over a fake store with only Date faked:
// - every figure equals what Running's own loaders give for the pinned day (SC-003), over fixed data
//   and over the real data/running/;
// - with the fundraising, the runs, the freshness and the focus race removed in turn, the door renders
//   what's left and no empty box (SC-008);
// - the finished, exceeded and stale cases; no <script> at all (FR-023).
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatLongDate, londonDate, today as londonToday } from '../../src/shared/format/dates.ts';
import { formatKm } from '../../src/shared/format/units.ts';
import { loadFundraising } from '../../src/sections/running/data/fundraising.ts';
import { loadLanding } from '../../src/sections/running/data/landing.ts';
import { buildFreshness, runningStore } from '../../src/sections/running/data/load.ts';
import type { Campaign, CampaignFigures, OwnerData, RefreshRecord, Run, RunningStore, SectionSettings, UpcomingRace } from '../../src/sections/running/data/store/index.ts';
import { poundsText, supportersText } from '../../src/sections/running/domain/fundraising.ts';
import { formatPace } from '../../src/sections/running/domain/pace.ts';
import { countdownText } from '../../src/sections/running/domain/races.ts';
import RunningDoor from '../../src/sections/running/home/RunningDoor.astro';
import { stripTags } from '../helpers/html.ts';
import { emptyOwner } from '../helpers/owner-data.ts';
import { run as runFixture } from '../helpers/temp-repo.ts';

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create({ astroConfig: { site: 'https://alexanderwebber.com', trailingSlash: 'always' } });
});

const NOW = new Date('2026-10-04T10:00:00Z'); // 11:00 in London, Sun 4 Oct 2026
const TODAY = '2026-10-04';
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const SECTION = { focus_race: { race_id: 'seaside-2027', build_start: '2026-09-14', charity: { name: 'Example hospice' } }, stale_after_hours: 12 } as SectionSettings;
const SEASIDE: UpcomingRace = { id: 'seaside-2027', name: 'Seaside Marathon', date: '2027-04-04', distance: 'marathon', target_time: '3:30:00' };
const run = (id: string, km: number, pace: number): Run => runFixture(id, { distance_m: km * 1000, moving_s: km * pace, avg_pace_s_per_km: pace, title: `Run · ${km.toFixed(1)} km` }) as unknown as Run;
const RUNS = [run('2026-10-03-k3f7', 16, 312.4), run('2026-10-01-p2rt', 8, 300)];
const REFRESH = (at: string): RefreshRecord => ({ schema_version: 1, generated_at: at, sources: { intervals: { last_data_change_at: at, last_success_at_build: at } } });
const CAMPAIGN: Campaign = { id: 'seaside-2027', race_id: 'seaside-2027', charity: { name: 'Example hospice' }, page_url: 'https://www.justgiving.com/page/example-seaside-2027' };
const FIGURES = (raised: number, target: number, supporters: number, lastRead = '2026-10-04T08:17:00Z'): CampaignFigures => ({
  schema_version: 1,
  campaign_id: 'seaside-2027',
  last_read_at: lastRead,
  points: [{ date: '2026-10-04', raised_pence: raised * 100, target_pence: target * 100, supporters }],
});

interface Fixture {
  section?: SectionSettings | undefined;
  upcoming?: UpcomingRace[];
  runs?: Run[];
  refresh?: RefreshRecord | undefined;
  campaigns?: Campaign[];
  figures?: CampaignFigures[];
  races?: OwnerData['races'];
}

function store(f: Fixture = {}): RunningStore {
  const runs = f.runs ?? RUNS;
  return {
    listRuns: async () => runs,
    getRun: async (id) => runs.find((r) => r.id === id),
    getRaceTrack: async () => undefined,
    getHealthSeries: async () => [],
    getRefreshRecord: async () => ('refresh' in f ? f.refresh : REFRESH('2026-10-04T08:00:00Z')),
    getCampaignFigures: async () => f.figures ?? [FIGURES(250, 1000, 3)],
    getOwner: async () => emptyOwner({ section: 'section' in f ? f.section : SECTION, upcomingRaces: f.upcoming ?? [SEASIDE], campaigns: f.campaigns ?? [CAMPAIGN], races: f.races ?? [] }),
  };
}

const clean = (html: string) => html.replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '');
const text = (html: string) => stripTags(html).replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const door = async (s: RunningStore, extra: Record<string, unknown> = {}) =>
  clean(await container.renderToString(RunningDoor, { props: { heading: 'Made-up door heading', linkLabel: 'A made-up link label', today: TODAY, now: NOW, store: s, ...extra } }));

describe("Running's door: the same figures as Running's own pages (SC-003)", () => {
  it('shows the focus race, countdown, campaign, latest run and last update from the loaders', async () => {
    const s = store();
    const [landing, fundraising, freshness] = await Promise.all([loadLanding(TODAY, s), loadFundraising(TODAY, s), buildFreshness(s)]);
    const html = await door(s);
    const words = text(html);
    expect(words).toContain(`Focus race · ${formatLongDate(landing.focus!.race.date)}`);
    expect(words).toContain(landing.focus!.race.name);
    expect(words).toContain(countdownText(landing.focus!.days).join(' ').trim());
    const { figures } = fundraising.current!;
    expect(words).toContain(`${poundsText(figures.raised_pence)} raised of ${poundsText(figures.target_pence!)}`);
    expect(words).toContain(supportersText(figures.supporters));
    expect(words).toContain('£250 raised of £1,000');
    expect(words).toContain('3 supporters');
    expect(html).toContain('href="https://www.justgiving.com/page/example-seaside-2027"');
    const latest = landing.latest!.run;
    expect(words).toContain(`Latest run ${formatDate(latest.date)}`);
    expect(words).toContain(`Distance ${formatKm(latest.distance_m)}`);
    expect(words).toContain(`Pace ${formatPace(latest.avg_pace_s_per_km)}`);
    expect(words).toContain(`Last updated ${formatDate(londonDate(new Date(freshness.lastSuccessAt!)))}`);
    expect(html).toContain('href="/running/"');
    expect(words).toContain('A made-up link label');
    expect(html).toContain('class="theme-running running-door"');
  });

  it('puts Donate straight after the total, before the bar', async () => {
    const html = await door(store());
    expect(html.indexOf('fundraising-donate')).toBeGreaterThan(html.indexOf('data-fundraising-lead'));
    expect(html.indexOf('fundraising-donate')).toBeLessThan(html.indexOf('role="meter"'));
  });

  it("matches Running's loaders over the real data/running/ too", async () => {
    vi.useRealTimers();
    const now = new Date();
    const today = londonToday(now);
    const s = runningStore();
    const [landing, freshness] = await Promise.all([loadLanding(today, s), buildFreshness(s)]);
    const words = text(await door(s, { today, now }));
    if (landing.focus) expect(words).toContain(landing.focus.race.name);
    if (landing.fundraising) expect(words).toContain(poundsText(landing.fundraising.figures.raised_pence));
    if (landing.latest) expect(words).toContain(`Distance ${formatKm(landing.latest.run.distance_m)}`);
    if (freshness.lastSuccessAt) expect(words).toContain(`Last updated ${formatDate(londonDate(new Date(freshness.lastSuccessAt)))}`);
  });

  it('holds no script (FR-023)', async () => {
    expect(await door(store())).not.toContain('<script');
  });
});

describe("Running's door with its sources removed in turn (SC-008)", () => {
  it('drops the campaign with no figures', async () => {
    const html = await door(store({ figures: [] }));
    expect(html).not.toContain('data-door-fundraising');
    expect(html).not.toContain('Donate');
    expect(html).toContain('data-door-race');
  });

  it('drops the latest run with no runs', async () => {
    const html = await door(store({ runs: [] }));
    expect(html).not.toContain('data-door-latest');
    expect(html).toContain('data-door-fundraising');
  });

  it('drops the last update with no refresh record', async () => {
    const html = await door(store({ refresh: undefined }));
    expect(html).not.toContain('data-door-updated');
    expect(html).not.toContain('stale-notice');
  });

  it('drops the race and the campaign with no focus race', async () => {
    const html = await door(store({ section: undefined }));
    expect(html).not.toContain('data-door-race');
    expect(html).not.toContain('data-door-fundraising');
  });

  it('keeps only the heading and the link with nothing at all', async () => {
    const html = await door(store({ section: undefined, runs: [], refresh: undefined, figures: [], campaigns: [] }));
    expect(text(html)).toBe('Made-up door heading A made-up link label');
    expect(html).not.toMatch(/<(dl|div)[^>]*>\s*<\/(dl|div)>/);
  });
});

describe("Running's door: the campaign's phases and staleness", () => {
  it('shows the final total and no Donate once the campaign is finished (FR-012)', async () => {
    const finished = { ...CAMPAIGN, finished: true };
    const html = await door(store({ campaigns: [finished], figures: [FIGURES(1200, 1000, 40, '2026-10-01T08:17:00Z')] }));
    expect(html).not.toContain('Donate');
    expect(text(html)).toContain('Final total, last updated 1 Oct 2026');
    expect(html).not.toContain('stale-notice');
  });

  it('fills the bar and keeps the real figures when the target is beaten', async () => {
    const html = await door(store({ figures: [FIGURES(1250, 1000, 41)] }));
    expect(text(html)).toContain('£1,250 raised of £1,000');
    expect(html).toMatch(/aria-valuenow="100"/);
    expect(text(html)).toContain('41 supporters');
  });

  it('shows the notice when the runs last updated more than stale_after_hours ago (FR-011)', async () => {
    const html = await door(store({ refresh: REFRESH('2026-10-03T20:00:00Z') }));
    expect(html).toContain('data-door-stale');
    expect(text(html)).toContain('more than 12 hours ago');
  });

  it("shows the notice when an open campaign's figures are stale though the runs aren't", async () => {
    const html = await door(store({ figures: [FIGURES(250, 1000, 3, '2026-10-03T20:00:00Z')] }));
    expect(html).toContain('data-door-stale');
  });

  it('shows no notice when both are fresh', async () => {
    expect(await door(store())).not.toContain('stale-notice');
  });

  it('says "Finished in" the recorded time once the race is run, when no campaign gives it', async () => {
    const run = { ...SEASIDE, date: '2026-09-27', result_ref: 'seaside-2027' };
    const races = [{ slug: 'seaside-2027', name: 'Seaside Marathon', date: '2026-09-27', distance: 'marathon', official_time: '3:18:42' }] as OwnerData['races'];
    const html = await door(store({ upcoming: [run], races, figures: [] }));
    expect(text(html)).toContain('Finished in 3:18:42');
  });

  it(`leaves "Finished in" out when the campaign's figures already give the time`, async () => {
    const run = { ...SEASIDE, date: '2026-09-27', result_ref: 'seaside-2027' };
    const races = [{ slug: 'seaside-2027', name: 'Seaside Marathon', date: '2026-09-27', distance: 'marathon', official_time: '3:18:42' }] as OwnerData['races'];
    const html = await door(store({ upcoming: [run], races }));
    expect(html).not.toContain('data-door-result');
    expect(text(html).match(/3:18:42/g)).toHaveLength(1);
  });

  it('says "Race day" on the day and "Result coming soon" after it', async () => {
    const raceToday = { ...SEASIDE, date: TODAY };
    expect(text(await door(store({ upcoming: [raceToday] })))).toContain('Race day');
    const raced = { ...SEASIDE, date: '2026-10-03' };
    expect(text(await door(store({ upcoming: [raced] })))).toContain('Result coming soon');
  });
});
