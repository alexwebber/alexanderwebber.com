// Tags that pick the Playwright projects a test runs on (playwright.config.ts).

/**
 * A test of data, links or text, or a viewport-independent full sweep (dark mode, forced colours,
 * phone widths): runs on the phone project only and the desktop project leaves it out
 * (`grepInvert` in playwright.config.ts). Use it as `test(title, PHONE_ONLY, async ...)`.
 */
export const PHONE_ONLY = { tag: '@phone-only' } as const;

/**
 * A test that checks desktop-only layouts (e.g. landscape >= 1024 px) or sets its own widths /
 * reads built files once: runs on the desktop project only and the phone project leaves it out
 * (`grepInvert` in playwright.config.ts). Use it as `test(title, DESKTOP_ONLY, async ...)`.
 */
export const DESKTOP_ONLY = { tag: '@desktop-only' } as const;
