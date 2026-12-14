// The stale notice, script-free (spec 006 T009; research.md R4): one copy of its markup and words, used
// by LastUpdated on Running's pages and, from slice 2, by the home page's Running door.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import StaleNotice from '../../src/sections/running/components/StaleNotice.astro';

describe('StaleNotice', () => {
  it('says how old the figures may be, hidden unless asked, with no script', async () => {
    const container = await AstroContainer.create();
    const shown = await container.renderToString(StaleNotice, { props: { staleAfterHours: 12 } });
    expect(shown).toContain('<p class="stale-notice">');
    expect(shown).toContain('<span>These figures may be out of date: the last successful update was more than 12 hours ago.</span>');
    expect(shown).not.toContain('<script');
    const hidden = await container.renderToString(StaleNotice, { props: { staleAfterHours: 6, hidden: true } });
    expect(hidden).toContain('<p class="stale-notice" hidden>');
    expect(hidden).toContain('more than 6 hours ago');
  });

  it("carries LastUpdated's hook as the bare attribute it always had", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(StaleNotice, { props: { staleAfterHours: 12, hidden: true, 'data-stale-notice': '' } });
    expect(html).toContain('<p class="stale-notice" data-stale-notice hidden>');
  });
});
