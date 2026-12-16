// /og/site.png once the CV is listed (spec 006 T028; contracts/routes.md): the new home page's share image
// (src/home/card.ts) over the real CV. Injected by src/home/integration.ts; while the CV is unlisted
// /og/site.png is the stub's card (stub-card.ts) and this file isn't built.
import { homeHero } from '../../sections/cv/home/hero.ts';
import { homeCardEndpoint } from '../card.ts';

export const GET = homeCardEndpoint(() => homeHero());
