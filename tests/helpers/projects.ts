// Tags that pick the Playwright projects a test runs on (playwright.config.ts).

/**
 * A test of data, links or text: what it checks reads the same on any viewport, so it runs on the
 * phone project only and the desktop project leaves it out (its `grepInvert`). Not for layout,
 * motion, interaction or axe, which run on both. Use it as `test(title, PHONE_ONLY, async ...)`.
 */
export const PHONE_ONLY = { tag: '@phone-only' } as const;
