An `export const X = 'lit'` widens to `string` when spread into an array beside literal tuples
(`[...STATES, X]`), which `astro check` then refuses where a union is expected: declare it `as const`.
(spec 006, 2026-12-16)
