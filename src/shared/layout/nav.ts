// A navigation link, shared by the site's menu (SiteMenu.astro, spec 007) and a section's own
// row of page tabs (SectionNav.astro). Moved out of Nav.astro (spec 007 T003) so the menu's one definition
// (src/home/site-menu.ts) and the virtual module's type (site-menu.d.ts) can name it.
export interface NavItem {
  /** A label already in use on the site (Principle VIII). */
  label: string;
  /** Site path with a trailing slash. */
  href: string;
}
