House-process 0.30.0's `scripts/node/process/lib.mjs` has no JSDoc, so a project's TypeScript test that
imports it reads `directCommits(commits, allowed = [], allow = () => false)`'s `allow` as taking no
argument, and `astro check` refuses the hooks' `mainCommits.allow` there. Type the exported helpers with
JSDoc (or ship a `lib.d.ts` beside `hooks.d.ts`). (house-process 0.30.0 adoption, 2026-12-18; still so in
0.31.0)
