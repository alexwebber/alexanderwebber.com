// The site's menu for this build (spec 007; contracts/navigation.md), provided by the home integration
// (src/home/integration.ts, from src/home/site-menu.ts). Only Base.astro imports it.
declare module 'virtual:site-menu' {
  export const siteMenu: readonly import('./nav.ts').NavItem[];
}
