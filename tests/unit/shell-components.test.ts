// The shared shell's components (T072-T076, T152), rendered with Astro's container API. Covers
// their documented contracts: text alternatives and data tables (FR-071), no client JS in
// charts, CSS-only ranges (FR-068), page metadata (FR-072), freshness without JS (FR-005/006)
// and Garmin attribution (FR-077). Browser behaviour (layout, keyboard, axe) is in
// tests/a11y/shell.spec.ts.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { RefreshRecord, RunningStore, SectionSettings } from '../../src/sections/running/data/store/index.ts';
import BarChart from '../../src/shared/charts/BarChart.astro';
import ChartFigure from '../../src/shared/charts/ChartFigure.astro';
import LineChart from '../../src/shared/charts/LineChart.astro';
import ProgressBar from '../../src/shared/charts/ProgressBar.astro';
import RangeToggle from '../../src/shared/charts/RangeToggle.astro';
import Base from '../../src/shared/layout/Base.astro';
import SectionNav from '../../src/shared/layout/SectionNav.astro';
import SiteMenu from '../../src/shared/layout/SiteMenu.astro';
import type { NavItem } from '../../src/shared/layout/nav.ts';
import { siteMenu as builtMenu } from 'virtual:site-menu';
import GarminAttribution from '../../src/sections/running/components/GarminAttribution.astro';
import LastUpdated from '../../src/sections/running/components/LastUpdated.astro';
import SectionLayout from '../../src/sections/running/components/SectionLayout.astro';
import { setRunningStore } from '../../src/sections/running/data/load.ts';
import { emptyOwner } from '../helpers/owner-data.ts';

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create({ astroConfig: { site: 'https://alexanderwebber.com' } });
});

/** Rendered HTML without Astro's scoped-style attributes, so assertions read like the markup. */
async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown> = {}, slots: Record<string, string> = {}, path = '/'): Promise<string> {
  const html = await container.renderToString(component, { props, slots, request: new Request(`https://alexanderwebber.com${path}`) });
  return html.replace(/ data-astro-cid-[a-z0-9]+(="")?/g, '');
}

const kg = (v: number) => `${v} kg`;
const weight = [
  { date: '2026-01-05', value: 101.2 },
  { date: '2026-03-01', value: null },
  { date: '2026-06-01', value: 99.4 },
  { date: '2026-10-12', value: 97.8 },
];

/** The text of the element with this id. */
function textOf(html: string, id: string): string | undefined {
  return new RegExp(`id="${id}"[^>]*>([^<]*)<`).exec(html)?.[1];
}

describe('LineChart', () => {
  it('is an SVG image named by its own <title> and <desc>', async () => {
    const html = await render(LineChart, { title: 'Weight', desc: 'Down 3.4 kg this year', series: [{ label: 'Weight', points: weight }], format: kg, id: 'w' });
    expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-labelledby="w-title w-desc"/);
    expect(textOf(html, 'w-title')).toBe('Weight');
    expect(textOf(html, 'w-desc')).toBe('Down 3.4 kg this year');
  });

  it('breaks the line at a gap and labels the last value', async () => {
    const html = await render(LineChart, { title: 'Weight', desc: 'd', series: [{ label: 'Weight', points: weight }], format: kg });
    const d = /class="chart-line" d="([^"]+)"/.exec(html)![1]!;
    expect(d.match(/M/g)).toHaveLength(2);
    expect(html).toContain('class="chart-dot-label"');
    expect(html).toContain('>97.8 kg<');
    expect(html).toContain('title="Weight: 97.8 kg, 12 Oct 2026"');
  });

  it('draws a labelled target and reference markers inside the y range', async () => {
    const html = await render(LineChart, {
      title: 'Weight',
      desc: 'd',
      series: [{ label: 'Weight', points: weight }],
      format: kg,
      target: { value: 93, label: 'Target 93 kg' },
      markers: [{ date: '2026-06-02', value: 99.0, label: 'DEXA' }],
    });
    expect(html).toContain('Target 93 kg');
    expect(html).toContain('>DEXA<');
    // The y axis reaches down to the target
    expect(html).toMatch(/>9[0-3](\.5)? kg</);
  });

  it('shows only the chosen date range', async () => {
    const html = await render(LineChart, { title: 'W', desc: 'd', series: [{ label: 'Weight', points: weight }], from: '2026-07-01', to: '2026-10-17' });
    expect(html).not.toContain('101.2');
    expect(html).toContain('>97.8<');
  });

  it('has a legend only for two or more series', async () => {
    const one = await render(LineChart, { title: 'W', desc: 'd', series: [{ label: 'A', points: weight }] });
    const two = await render(LineChart, { title: 'W', desc: 'd', series: [{ label: 'A', points: weight }, { label: 'B', points: weight }] });
    expect(one).not.toContain('chart-legend');
    expect(two).toContain('chart-legend');
    expect(two).toContain('--key-color: var(--series-2)');
  });

  it('ships no client JS', async () => {
    const html = await render(LineChart, { title: 'W', desc: 'd', series: [{ label: 'A', points: weight }] });
    expect(html).not.toContain('<script');
  });

  it('draws a dot series as one path of round dots, with no end label of its own (T139)', async () => {
    const html = await render(LineChart, {
      title: 'Body fat',
      desc: 'd',
      series: [
        { label: 'Readings', points: weight, marks: 'dots' },
        { label: '7-day average', points: weight },
      ],
      format: kg,
    });
    const d = /class="chart-dots" d="([^"]+)"/.exec(html)![1]!;
    expect(d.match(/h0/g)).toHaveLength(3); // the null is no dot
    expect(html.match(/class="chart-dot-label"/g)).toHaveLength(1);
    expect(html).toContain('class="is-dots"');
  });

  it('shades a band only on days that have one', async () => {
    const band = { label: 'Baseline', points: [{ date: '2026-06-01', low: 98, high: 100 }, { date: '2026-06-02', low: 98, high: 100 }, { date: '2026-10-12', low: 97, high: 99 }] };
    const html = await render(LineChart, { title: 'HRV', desc: 'd', series: [{ label: 'A', points: weight }], band });
    const d = /class="chart-band" d="([^"]+)"/.exec(html)![1]!;
    expect(d.match(/Z/g)).toHaveLength(2);
    expect(html).toContain('Baseline');
    const none = await render(LineChart, { title: 'HRV', desc: 'd', series: [{ label: 'A', points: weight }], band: { label: 'Baseline', points: [] } });
    expect(none).not.toContain('chart-band');
  });

  it('moves end values into the legend when end labels are off (converging lines)', async () => {
    const html = await render(LineChart, { title: 'F', desc: 'd', series: [{ label: 'Fitness', points: weight }, { label: 'Fatigue', points: weight }], format: kg, endLabels: false });
    expect(html).not.toContain('class="chart-dot-label"');
    expect(html).toContain('>Fitness 97.8 kg<');
    expect(html).toContain('>Fatigue 97.8 kg<');
  });

  it('draws reference markers as labelled diamonds, distinct from series dots', async () => {
    const html = await render(LineChart, { title: 'W', desc: 'd', series: [{ label: 'A', points: weight }], format: kg, markers: [{ date: '2026-06-02', value: 99, label: 'DEXA scan' }] });
    expect(html).toContain('class="chart-marker"');
    expect(html).toContain('title="DEXA scan: 99 kg, 2 Jun 2026"');
  });
});

describe('BarChart', () => {
  const bars = Array.from({ length: 12 }, (_, i) => ({ label: `W${i + 1}`, value: 20 + i, showValue: i === 11 }));

  it('is a named SVG image with one column per bar, values only where asked', async () => {
    const html = await render(BarChart, { title: 'Weekly distance', desc: 'Up to 31 km', bars, format: (v: number) => `${v} km`, id: 'b' });
    expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-labelledby="b-title b-desc"/);
    expect(html.match(/class="bar"/g)).toHaveLength(12);
    expect(html.match(/class="bar-value"/g)).toHaveLength(1);
    expect(html).toContain('title="W12: 31 km"');
    expect(html).not.toContain('<script');
  });

  it('thins x labels to fit, and marks every other one to give way at 320px', async () => {
    const html = await render(BarChart, { title: 't', desc: 'd', bars, maxLabels: 4 });
    expect(html).toContain('<li>W1</li>');
    expect(html).toContain('<li class="minor">W4</li>');
    expect(html).toContain('<li>W7</li>');
    expect(html).not.toContain('W2<');
  });
});

describe('ProgressBar', () => {
  it('is an ARIA meter with the value in words, clamped to 0-100', async () => {
    const html = await render(ProgressBar, { label: 'Progress to 93 kg', fraction: 1.4, valueText: 'Target reached' });
    expect(html).toContain('role="meter"');
    expect(html).toContain('aria-label="Progress to 93 kg"');
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toContain('aria-valuetext="Target reached"');
    expect(html).toContain('width: 100%');
  });
});

describe('RangeToggle', () => {
  const slots = { '3m': '<p>three</p>', '1y': '<p>one</p>', all: '<p>all</p>' };

  it('offers native radios, selects 1 year by default and has a panel per range', async () => {
    const html = await render(RangeToggle, { legend: 'Weight chart range', id: 'r' }, slots);
    expect(html).toContain('<legend class="visually-hidden">Weight chart range</legend>');
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html).toMatch(/value="1y" checked/);
    expect(html).toContain('<label for="r-3m">3 months</label>');
    for (const range of ['3m', '1y', 'all']) expect(html).toContain(`data-range="${range}"`);
    expect(html).toContain('<p>three</p>');
    expect(html).not.toContain('<script');
  });

  it('drops the control when only one range is offered', async () => {
    const html = await render(RangeToggle, { legend: 'l', ranges: ['all'] }, { all: '<p>all</p>' });
    expect(html).not.toContain('type="radio"');
    expect(html).toContain('<p>all</p>');
  });

  it('fails the build when a range has no content', async () => {
    await expect(render(RangeToggle, { legend: 'l' }, { '1y': '<p>one</p>' })).rejects.toThrow(/"3m" slot/);
  });
});

describe('ChartFigure', () => {
  it('captions the chart and puts the data in a keyboard-reachable table', async () => {
    const html = await render(
      ChartFigure,
      { title: 'Weight', summary: 'Down 3.4 kg', heading: 3, id: 'f', table: { columns: ['Date', 'Weight'], rows: [['12 Oct 2026', '97.8 kg']] } },
      { default: '<div class="chart"></div>', source: '<p>Source: Garmin</p>' },
    );
    expect(html).toMatch(/<figure[^>]*aria-labelledby="f-title"[^>]*>\s*<figcaption/);
    expect(html).toContain('<h3 class="chart-figure-title" id="f-title"');
    expect(html.indexOf('Source: Garmin')).toBeLessThan(html.indexOf('Down 3.4 kg'));
    expect(html).toContain('<summary>Show the data</summary>');
    expect(html).toMatch(/tabindex="0" role="region" aria-label="Weight: data"/);
    expect(html).toContain('<th scope="col">Date</th>');
    expect(html).toContain('<th scope="row">12 Oct 2026</th>');
    expect(html).toContain('<td>97.8 kg</td>');
  });
});

describe('Base and Meta', () => {
  const meta = { title: 'Goals · Running · Alexander Webber', description: 'Active and achieved goals.', image: '/og/running-goals.png', imageAlt: 'Goals card' };

  it('gives every page lang, metadata, a skip link and landmarks', async () => {
    const html = await render(Base, meta, { default: '<p>content</p>' }, '/running/goals/');
    expect(html).toContain('<html lang="en-GB">');
    expect(html).toContain('<title>Goals · Running · Alexander Webber</title>');
    expect(html).toContain('<meta name="description" content="Active and achieved goals.">');
    expect(html).toContain('<link rel="canonical" href="https://alexanderwebber.com/running/goals/">');
    expect(html).toContain('<meta property="og:image" content="https://alexanderwebber.com/og/running-goals.png">');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toContain('<meta property="og:image:alt" content="Goals card">');
    expect(html).toMatch(/<a class="skip-link"[^>]*href="#main"/);
    expect(html).toMatch(/<header class="site-header"/);
    expect(html).toMatch(/<main id="main" tabindex="-1"/);
    expect(html).toMatch(/<footer class="site-footer"/);
    expect(html).not.toContain('<script');
  });

  it('refuses a page without a title or description', async () => {
    await expect(render(Base, { ...meta, description: ' ' })).rejects.toThrow(/title and a description/);
  });

  // Spec 007 FR-001, T010: one banner on every page, holding the name and the site's menu, and nothing else.
  const banners = (html: string) => [...html.matchAll(/<header class="site-header"[^>]*>([\s\S]*?)<\/header>/g)].map((m) => m[1]!);
  const hrefs = (html: string) => [...html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);

  it("renders exactly one banner, holding the name and the build's site menu and no other nav (spec 007)", async () => {
    const html = await render(Base, meta, { default: '<p>content</p>' }, '/running/goals/');
    const header = banners(html);
    expect(header).toHaveLength(1);
    expect(header[0]).toMatch(/<a class="site-name" href="\/">Alexander Webber<\/a>/);
    expect(header[0]!.match(/<nav\b/g)).toHaveLength(1);
    expect(header[0]).toContain('<nav aria-label="Site"');
    expect(hrefs(header[0]!.slice(header[0]!.indexOf('<nav')))).toEqual(builtMenu.map((item) => item.href));
    expect(html.match(/<nav\b/g)).toHaveLength(1);
  });

  it('takes a menu prop over the build menu, for previews and tests', async () => {
    const menu: NavItem[] = [
      { label: 'Running', href: '/running/' },
      { label: 'Writing', href: '/writing/' },
    ];
    const html = await render(Base, { ...meta, menu }, { default: '<p>content</p>' }, '/');
    const header = banners(html)[0]!;
    expect(hrefs(header.slice(header.indexOf('<nav')))).toEqual(['/running/', '/writing/']);
    expect(header).toMatch(/<a href="\/writing\/">\s*Writing\s*<\/a>/);
  });

  it('has no header slot: content sent to "nav" renders nowhere (spec 007 T024)', async () => {
    const html = await render(Base, meta, { default: '<p>content</p>', nav: '<nav aria-label="Elsewhere"><a href="/x/">X</a></nav>' }, '/');
    expect(html).not.toContain('Elsewhere');
    expect(html.match(/<nav\b/g)).toHaveLength(1);
  });

  it('marks the section it is given in the menu', async () => {
    const html = await render(Base, { ...meta, menu: [{ label: 'Running', href: '/running/' }], section: '/running/' }, { default: '<p>content</p>' }, '/running/goals/');
    expect(banners(html)[0]).toMatch(/href="\/running\/" aria-current="true"/);
  });
});

describe('SiteMenu (spec 007)', () => {
  const items = [
    { label: 'CV', href: '/cv/' },
    { label: 'Running', href: '/running/' },
  ];

  it('is a "Site" nav, named first, with a list of links', async () => {
    const html = await render(SiteMenu, { items }, {}, '/');
    expect(html).toMatch(/^<nav aria-label="Site"/);
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toMatch(/<a href="\/cv\/">\s*CV\s*<\/a>/);
  });

  it('marks the page itself "page", its section "true", and nothing else', async () => {
    const onCv = await render(SiteMenu, { items, section: '/cv/' }, {}, '/cv/');
    expect(onCv).toMatch(/href="\/cv\/" aria-current="page"/);
    expect(onCv).not.toMatch(/href="\/running\/" aria-current/);
    const onLanding = await render(SiteMenu, { items, section: '/running/' }, {}, '/running/');
    expect(onLanding).toMatch(/href="\/running\/" aria-current="page"/);
    const onRun = await render(SiteMenu, { items, section: '/running/' }, {}, '/running/runs/2026-10-17-k3f7/');
    expect(onRun).toMatch(/href="\/running\/" aria-current="true"/);
    expect(onRun).not.toMatch(/href="\/cv\/" aria-current/);
    for (const path of ['/', '/no-such-page/']) expect(await render(SiteMenu, { items }, {}, path)).not.toContain('aria-current');
  });

  it('marks nothing for a section that is not in the menu (the CV unlisted)', async () => {
    const html = await render(SiteMenu, { items: [{ label: 'Running', href: '/running/' }], section: '/cv/' }, {}, '/cv/');
    expect(html).not.toContain('aria-current');
  });

  it('ships no script (FR-008)', async () => {
    const html = await render(SiteMenu, { items, section: '/running/' }, {}, '/running/goals/');
    expect(html).not.toMatch(/<script\b/i);
  });
});

describe('SectionNav', () => {
  const items = [
    { label: 'Overview', href: '/running/' },
    { label: 'Training', href: '/running/training/' },
  ];

  it('marks the current page, and the parent item of a page below it', async () => {
    const onPage = await render(SectionNav, { label: 'Running', items }, {}, '/running/training/');
    expect(onPage).toMatch(/^<nav aria-label="Running">/);
    expect(onPage).toMatch(/href="\/running\/training\/" aria-current="page"/);
    expect(onPage).not.toMatch(/href="\/running\/" aria-current/);
    const below = await render(SectionNav, { label: 'Running', items, current: '/running/training/' }, {}, '/running/runs/2026-10-17-k3f7/');
    expect(below).toMatch(/href="\/running\/training\/" aria-current="true"/);
    expect(below).not.toMatch(/href="\/running\/" aria-current/);
    const none = await render(SectionNav, { label: 'Running', items }, {}, '/elsewhere/');
    expect(/<nav[\s\S]*?<\/nav>/.exec(none)![0]).not.toContain('aria-current');
  });

  it('is a named nav of ordinary links, not tabs that switch panels (spec 007 FR-010)', async () => {
    const html = await render(SectionNav, { label: 'Running', items }, {}, '/running/training/');
    expect(html).not.toMatch(/role="tab(list|panel)?"|aria-selected/);
    expect([...html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1])).toEqual(items.map((item) => item.href));
  });

  it('renders nothing with no items (no area has shipped)', async () => {
    const empty = await render(SectionNav, { label: 'Running', items: [] });
    expect(empty).not.toContain('<nav');
    expect(empty).not.toMatch(/<script\b/i);
  });

  // Owner, 2026-11-06: on a phone the row is one line that scrolls sideways, with the current
  // page's link scrolled into view by a small inline script that reads the list just before it.
  it('follows a swiping row with its one inline script, which finds the list just before it', async () => {
    const html = await render(SectionNav, { label: 'Running', items }, {}, '/running/training/');
    expect(html).toMatch(/<ul class="swipe">/);
    expect(html).toMatch(/<\/nav>\s*<script data-nav-scroll>[\s\S]*?previousElementSibling\.querySelector\('ul'\)[\s\S]*?<\/script>/i);
    expect(html.match(/<script\b/gi)).toHaveLength(1);
    expect(html).not.toMatch(/<script\b[^>]*\bsrc=/i);
  });

  it('with swipe={false}, emits no script and no swiping list (Writing, spec 005 FR-006)', async () => {
    const html = await render(SectionNav, { label: 'Writing', items, swipe: false }, {}, '/running/training/');
    expect(html).toMatch(/^<nav aria-label="Writing">/);
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toContain('swipe');
    expect(html).toMatch(/href="\/running\/training\/" aria-current="page"/);
  });
});

describe('LastUpdated', () => {
  const now = new Date('2026-10-17T21:00:00Z');

  it('says so before the first publish, with no stale claim', async () => {
    const html = await render(LastUpdated, { lastSuccessAt: undefined, staleAfterHours: 12, now });
    expect(html).toContain('Not updated yet');
    expect(html).toMatch(/data-stale-notice[^>]*hidden/);
  });

  it('shows the build-time value in UK time and hides the notice while fresh', async () => {
    const html = await render(LastUpdated, { lastSuccessAt: '2026-10-17T19:17:00Z', staleAfterHours: 12, now });
    expect(html).toContain('Last updated 17 Oct 2026, 20:17');
    expect(html).toMatch(/data-stale-notice[^>]*hidden/);
    expect(html).toContain(`data-success-ms="${Date.parse('2026-10-17T19:17:00Z')}"`);
    expect(html).toContain('data-stale-ms="43200000"');
  });

  it('shows the notice when the data was already stale at build time', async () => {
    const html = await render(LastUpdated, { lastSuccessAt: '2026-10-16T08:00:00Z', staleAfterHours: 12, now });
    expect(html).not.toMatch(/data-stale-notice[^>]*hidden/);
    expect(html).toContain('more than 12 hours ago');
  });

  it('never puts an ISO time of day on the page (run pages carry it; scan-privacy)', async () => {
    const html = await render(LastUpdated, { lastSuccessAt: '2026-10-17T19:17:00Z', staleAfterHours: 12, now });
    expect(html).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
  });

  it('polls the freshness endpoint with a small script', async () => {
    const html = await render(LastUpdated, { lastSuccessAt: undefined, staleAfterHours: 12, now });
    expect(html).toContain('<script');
  });
});

describe('GarminAttribution', () => {
  it.each([
    [{}, 'Source: Garmin'],
    [{ device: 'Venu X1' }, 'Source: Garmin Venu X1'],
    [{ device: ['Venu X1', 'Venu 2 Plus'] }, 'Source: Garmin Venu X1, Garmin Venu 2 Plus'],
    [{ device: [] }, 'Source: Garmin'],
    [{ derived: true }, 'Derived in part from Garmin device-sourced data'],
  ])('%o reads "%s"', async (props, text) => {
    const html = await render(GarminAttribution, props);
    expect(html).toContain(`>${text}</p>`);
    expect(html).toContain('data-garmin-attribution');
  });
});

describe('SectionLayout', () => {
  const refresh: RefreshRecord = {
    schema_version: 1,
    sources: { intervals: { last_data_change_at: '2026-10-17T19:17:00Z', last_success_at_build: '2026-10-17T19:17:00Z' } },
    generated_at: '2026-10-17T19:18:00Z',
  } as RefreshRecord;

  function fakeStore(section?: Partial<SectionSettings>): RunningStore {
    return {
      listRuns: async () => [],
      getRun: async () => undefined,
      getRaceTrack: async () => undefined,
      getHealthSeries: async () => [],
      getRefreshRecord: async () => refresh,
      getCampaignFigures: async () => [],
      getOwner: async () => emptyOwner({ section: section as SectionSettings | undefined }),
    };
  }

  afterEach(() => setRunningStore(undefined));

  const props = { heading: 'Goals', description: 'Active and achieved goals.', image: '/og/running-goals.png', imageAlt: 'Goals card' };

  it('wraps the page in the Running theme with heading and freshness', async () => {
    setRunningStore(fakeStore());
    const html = await render(SectionLayout, props, { default: '<p>body</p>' }, '/running/goals/');
    expect(html).toContain('<body class="theme-running">');
    expect(html).toContain('<title>Goals · Running · Alexander Webber</title>');
    expect(html).toMatch(/<h1[^>]*>Goals<\/h1>/);
    expect(html).toContain('Last updated 17 Oct 2026, 20:17');
    expect(html).toContain('<p>body</p>');
    expect(html).not.toContain('data-garmin-attribution');
  });

  it('puts Garmin attribution right under the heading when asked', async () => {
    setRunningStore(fakeStore());
    const html = await render(SectionLayout, { ...props, garmin: true }, {}, '/running/goals/');
    expect(html).toMatch(/<\/h1>\s*<p class="garmin-attribution" data-garmin-attribution>Source: Garmin<\/p>/);
  });

  it('names the scale from section.yaml for weight and body fat, else plain Garmin', async () => {
    setRunningStore(fakeStore({ garmin_devices: { scale: 'Index S2' } }));
    expect(await render(GarminAttribution, { scale: true })).toContain('>Source: Garmin Index S2</p>');
    setRunningStore(fakeStore());
    expect(await render(GarminAttribution, { scale: true })).toContain('>Source: Garmin</p>');
  });

  // Spec 007 FR-006, FR-009: Running's areas are a row of page tabs in the page, under the heading and
  // its Garmin line and before "Last updated"; the banner holds only the site's menu, Running marked.
  it("puts Running's tab row in main, after the heading block and before \"Last updated\", and none in the banner", async () => {
    setRunningStore(fakeStore());
    const html = await render(SectionLayout, { ...props, garmin: true, current: '/running/training/' }, { default: '<p>body</p>' }, '/running/runs/2026-10-17-k3f7/');
    const banner = /<header class="site-header"[^>]*>([\s\S]*?)<\/header>/.exec(html)![1]!;
    expect(banner.match(/<nav\b[^>]*>/g)).toEqual(['<nav aria-label="Site" class="site-menu">']);
    expect(banner).toMatch(/href="\/running\/" aria-current="true"/);
    const main = /<main[\s\S]*<\/main>/.exec(html)![0];
    expect(main.match(/<nav aria-label="Running">/g)).toHaveLength(1);
    expect(main).toMatch(/<\/h1>\s*<p class="garmin-attribution" data-garmin-attribution>Source: Garmin<\/p>\s*<\/header>\s*<nav aria-label="Running">[\s\S]*?<\/nav>\s*<script data-nav-scroll>[\s\S]*?<\/script>\s*<div class="last-updated"/);
    const row = /<nav aria-label="Running">[\s\S]*?<\/nav>/.exec(main)![0];
    expect(row).toMatch(/href="\/running\/training\/" aria-current="true"/);
    expect(row.match(/aria-current/g)).toHaveLength(1);
  });

  it('leaves "Last updated" out with lastUpdated={false}, and keeps it by default (spec 003 FR-071)', async () => {
    setRunningStore(fakeStore());
    const without = await render(SectionLayout, { ...props, lastUpdated: false }, { default: '<p>body</p>' }, '/running/goals/');
    expect(without).not.toMatch(/data-last-updated|Last updated|data-stale-ms/);
    // The tab row's own inline script (the current page's tab scrolled into view) is the only one.
    expect(without.match(/<script\b[^>]*>/gi)).toEqual(['<script data-nav-scroll>']);
    // With neither line, the tab row comes straight after the heading, then the page.
    expect(without).toMatch(/<\/h1>\s*<\/header>\s*<nav aria-label="Running">[\s\S]*?<\/nav>\s*<script data-nav-scroll>[\s\S]*?<\/script>\s*<p>body<\/p>/);
    const withDefault = await render(SectionLayout, { ...props, lastUpdated: true }, { default: '<p>body</p>' }, '/running/goals/');
    expect(withDefault).toContain('Last updated 17 Oct 2026, 20:17');
    expect(withDefault).toBe(await render(SectionLayout, props, { default: '<p>body</p>' }, '/running/goals/'));
  });

  it('holds the header to the text measure with narrow, and leaves it alone by default (owner, 2026-11-07)', async () => {
    setRunningStore(fakeStore());
    const narrow = await render(SectionLayout, { ...props, narrow: true }, { default: '<p>body</p>' }, '/running/goals/');
    expect(narrow).toMatch(/<header class="page-header page-header-narrow"[^>]*>\s*<h1/);
    const plain = await render(SectionLayout, props, { default: '<p>body</p>' }, '/running/goals/');
    expect(plain).toMatch(/<header class="page-header"[^>]*>\s*<h1/);
    expect(await render(SectionLayout, { ...props, narrow: false }, { default: '<p>body</p>' }, '/running/goals/')).toBe(plain);
  });

  it("uses the owner's stale threshold", async () => {
    setRunningStore(fakeStore({ stale_after_hours: 6 }));
    const html = await render(SectionLayout, props, {}, '/running/goals/');
    expect(html).toContain(`data-stale-ms="${6 * 3_600_000}"`);
  });
});
