// The site's menu, its one definition (spec 007 T006; FR-002; data-model.md *Site menu*; research.md R4,
// R9): siteMenu() over the four flag states, and the virtual module every page's header reads, which the
// home integration provides from the repository's own flags.
import { siteMenu as builtMenu } from 'virtual:site-menu';
import { describe, expect, it } from 'vitest';
import { SITE_MENU_MODULE, siteMenu, siteMenuPlugin } from '../../src/home/site-menu.ts';
import { cvHomeSettings } from '../../src/sections/cv/home/settings.ts';
import { writingHome } from '../../src/sections/writing/home/state.ts';

const CV = { label: 'CV', href: '/cv/' };
const RUNNING = { label: 'Running', href: '/running/' };
const WRITING = { label: 'Writing', href: '/writing/' };

describe('siteMenu', () => {
  it.each([
    [{ cvListed: true, writingLive: true }, [CV, RUNNING, WRITING]],
    [{ cvListed: true, writingLive: false }, [CV, RUNNING]],
    [{ cvListed: false, writingLive: true }, [RUNNING, WRITING]],
    [{ cvListed: false, writingLive: false }, [RUNNING]],
  ])('%o gives CV (while listed), Running, Writing (while live), in that order', (flags, expected) => {
    expect(siteMenu(flags)).toEqual(expected);
  });

  it('is never empty: Running alone is a valid menu', () => {
    for (const cvListed of [true, false]) for (const writingLive of [true, false]) expect(siteMenu({ cvListed, writingLive })).toContainEqual(RUNNING);
  });

  it('links site paths with a trailing slash', () => {
    for (const { href } of siteMenu({ cvListed: true, writingLive: true })) expect(href).toMatch(/^\/[a-z]+\/$/);
  });
});

describe('virtual:site-menu', () => {
  it("equals siteMenu() over the repository's flags (the CV's listed, Writing's live)", () => {
    expect(builtMenu).toEqual(siteMenu({ cvListed: cvHomeSettings().listed, writingLive: writingHome().live }));
  });

  it('is provided by the plugin, which resolves only its own module', () => {
    const plugin = siteMenuPlugin({ cvListed: false, writingLive: false });
    const id = plugin.resolveId(SITE_MENU_MODULE)!;
    expect(id).toBeDefined();
    expect(plugin.resolveId('virtual:other')).toBeUndefined();
    expect(plugin.load(id)).toBe(`export const siteMenu = Object.freeze(${JSON.stringify([RUNNING])});\n`);
    expect(plugin.load('virtual:other')).toBeUndefined();
  });
});
