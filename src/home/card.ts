// The new home page's share image (spec 006 T026; contracts/routes.md *The new card*; research.md R9): the
// shared card in the professional look, the name as the title in the display face and the CV's
// headline as the subtitle, both the CV's approved words; no photo. Served at /og/site.png once the CV
// is listed (src/home/routes/card.ts), and at /og/home-preview-<state>.png in previews.
import type { APIRoute } from 'astro';
import { ogEndpoint, PROFESSIONAL_OG_COLOURS, type OgCard } from '../shared/og/render.ts';
import type { HomeHero } from '../sections/cv/home/hero.ts';

export function homeCard(hero: Pick<HomeHero, 'name' | 'headline'>): OgCard {
  return { title: hero.name, subtitle: hero.headline, font: 'display', colours: PROFESSIONAL_OG_COLOURS };
}

/** The card's endpoint over a hero read when the image is built; no CV fails the build, as the page would. */
export function homeCardEndpoint(read: () => HomeHero | undefined): APIRoute {
  return ogEndpoint(() => {
    const hero = read();
    if (!hero) throw new Error('/og/site.png: no CV (data/cv/page.yaml), so the home page has no share image');
    return homeCard(hero);
  });
}
