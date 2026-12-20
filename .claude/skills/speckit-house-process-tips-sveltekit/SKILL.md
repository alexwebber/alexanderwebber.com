---
name: speckit-house-process-tips-sveltekit
description: 'Agent tips for SvelteKit, mostly on Cloudflare Workers: bindings from cloudflare:workers, no scheduled handler in the adapter, svelte-check''s TypeScript peer range, Kit 3''s config in vite.config.ts, waitUntil without event.platform, the built Worker''s config, streaming, adapter majors that need the cf CLI, Kit 3''s CSRF, service worker and env changes, .dev.vars in the build, and generated wrangler types. Read before planning, configuring or building a SvelteKit app.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-sveltekit.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: SvelteKit

Technical lessons for the coding agent in this area. Read them before working here. A new lesson
in this area goes to the project's *Upstream candidates* in the moment, and the lesson harvest
adds it here. Each was read from the docs on the date given: check the current docs before
relying on it.

- **On Workers, read bindings with `import { env } from 'cloudflare:workers'`,** typed by
  `wrangler types`. Briefs written from memory say `platform.env`, which the current
  `adapter-cloudflare` page no longer uses. Local dev emulates the bindings from the Wrangler
  config (`platformProxy`). (Read 2026-12-05, adapter-cloudflare 9.0.1.)
- **`adapter-cloudflare` has no scheduled (cron) handler.** It emits a single fetch handler.
  Run cron jobs in a second Worker with its own cron triggers and the same bindings (the
  `worker-cron-trigger` building block), rather than a third-party fork of the adapter. (Read
  2026-12-05.)
- **Check `svelte-check`'s TypeScript peer range before taking TypeScript's `latest`.** It lags
  SvelteKit's: on 2026-12-05 `svelte-check` 4.7.9 accepted `^5 || ^6`, SvelteKit 3.5.0 accepted
  `^6.0.0 || ^7.1.0`, and npm's `latest` was 7.0.2, so TypeScript had to be pinned to 6.0.3.
  Record such a pin in the decisions log with the condition for lifting it.
- **SvelteKit 3 refuses `svelte.config.js`** (`config_file_unsupported`). Its options (the
  adapter, CSP, CSRF, the service worker) go in `sveltekit({ adapter: adapter(), ... })` in
  `vite.config.ts`. `tsconfig.json` extends `$app/tsconfig`, and a `types` list must include
  `$app/types`. Plans and tasks written from Kit 2 knowledge name the old file: correct them
  before building. (Proved 2026-12-06, Kit 3.5.0.)
- **adapter-cloudflare 9 passes no `event.platform`.** It is `undefined` locally and deployed,
  so there is no `platform.context.waitUntil`. Use `import { waitUntil } from
  'cloudflare:workers'`. Under `vite dev` it is a no-op stub, so work after the response runs
  only under `wrangler dev` or deployed: test it there, or call the work directly. If the
  project keeps the runtime behind adapters, wrap it in a one-function adapter. (Proved
  2026-12-06, adapter-cloudflare 9.0.1.)
- **A Kit app's Wrangler config has no `main`.** The adapter writes the built Worker's config, and
  `.wrangler/deploy/config.json` points `wrangler dev` and `wrangler deploy` at it, so build first.
- **Streaming works through the adapter.** A `+server.ts` returning a `ReadableStream` as
  `text/event-stream` arrived chunk by chunk, with no compression, locally, deployed (first
  chunk in about 0.1 s from the UK) and in Chrome on Android. (Proved 2026-12-06.)
- **Check a new `adapter-cloudflare` major before taking npm's `latest`.** 10.0.0 (2026-12-08)
  moved the Worker's config to `cloudflare.config.ts`, which only the release-candidate `cf` CLI
  reads, not Wrangler. Hold the previous major until that CLI is stable, and record the hold with
  the condition for lifting it (family-admin).
- **Kit 3 changes to check plans against** (read 2026-12-09 to 12, Kit 3.5): `csrf.checkOrigin`
  is gone (the origin check is on unless `trustedOrigins` trusts an origin);
  `serviceWorker.register` takes a conditional object, not a boolean expression; there is no
  `$env/dynamic/private`, so declare env vars in `src/env.ts` with `defineEnvVars` and read them
  from `$app/env/private`. A fresh worktree needs `svelte-kit sync` before Vitest, or it fails
  with "Tsconfig not found $app/tsconfig" (family-admin).
- **The adapter copies a local `.dev.vars` into `.svelte-kit/cloudflare/worker/`,** so a scan
  of the build output must skip it unread (family-admin).
- **Generate `wrangler types` in `check` and gitignore it.** With runtime types it is about
  655 kB (family-admin).