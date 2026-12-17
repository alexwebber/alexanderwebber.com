// The site's menu, its one definition (spec 007 FR-002; data-model.md *Site menu*; research.md R4).
//
// In order, each only while its condition holds: "CV" while the CV is listed, "Running" always, and
// "Writing" while Writing is live. The menu is never empty: Running alone is a valid menu.
//
// It lives here, in the site's composition root, because the CV's `listed` and Writing's `live` belong
// to two different sections: neither Base (shared plumbing) nor any section may read both
// (scripts/check-boundaries.ts). The home integration (integration.ts) computes the build's flags at
// config time and hands the result to every page through the Vite plugin below, as the virtual module
// `virtual:site-menu`, which only Base.astro imports. The home page and previews pass their own menu to
// Base, built by this same function over their own flags.
import type { NavItem } from '../shared/layout/nav.ts';

export interface SiteMenuFlags {
  /** data/cv/page.yaml says `listed: true` (cvHomeSettings(root).listed). */
  cvListed: boolean;
  /** Writing has at least one accepted brief (writingHome(root).live). */
  writingLive: boolean;
}

/** The site's menu for these flags: CV (while listed), Running, Writing (while live). */
export function siteMenu({ cvListed, writingLive }: SiteMenuFlags): NavItem[] {
  return [
    ...(cvListed ? [{ label: 'CV', href: '/cv/' }] : []),
    { label: 'Running', href: '/running/' },
    ...(writingLive ? [{ label: 'Writing', href: '/writing/' }] : []),
  ];
}

export const SITE_MENU_MODULE = 'virtual:site-menu';
const RESOLVED = `\0${SITE_MENU_MODULE}`;

/** The plugin's shape, as much of Vite's Plugin as it uses (vite isn't a direct dependency). */
export interface SiteMenuPlugin {
  name: string;
  resolveId(id: string): string | undefined;
  load(id: string): string | undefined;
}

/** A Vite plugin providing `virtual:site-menu`: `export const siteMenu` over these flags (contracts/navigation.md). */
export function siteMenuPlugin(flags: SiteMenuFlags): SiteMenuPlugin {
  const menu = siteMenu(flags);
  return {
    name: 'alexanderwebber:site-menu',
    resolveId: (id) => (id === SITE_MENU_MODULE ? RESOLVED : undefined),
    load: (id) => (id === RESOLVED ? `export const siteMenu = Object.freeze(${JSON.stringify(menu)});\n` : undefined),
  };
}
