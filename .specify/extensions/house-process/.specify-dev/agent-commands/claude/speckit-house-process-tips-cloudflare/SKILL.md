---
name: speckit-house-process-tips-cloudflare
description: 'Agent tips for Cloudflare: moving nameservers, Worker custom domains and token permissions, workers.dev certificates, 404 pages with static assets, Worker entry exports, Real User Monitoring, least-privilege CI deploy tokens, D1 batches in place of transactions, D1 guard rows, remote D1 under wrangler dev, native Temporal, a Worker''s frozen clock, wrangler login from an agent, preview deployments'' sign-in and AI key, _headers not applying to a Worker''s responses, the Vitest plugin''s new name and D1 per test file, and composite foreign keys per tenant. Read before DNS, Workers, R2 or Cloudflare token work.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-cloudflare.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Cloudflare

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Moving a domain's nameservers:** first read its records (A, MX, TXT, `www`) and the
  registry's DS record, so you know what to carry over and whether DNSSEC is on. Confirm the
  change at the TLD server (`nslookup -type=NS <domain> a.gtld-servers.net`), not a public
  resolver, which keeps the old answer for up to 48 h. The flow is *Add a domain → Connect a
  domain* (not Transfer). Do the read-only checks before the owner touches the registrar, then
  walk them through it screen by screen.
- **A Worker custom domain needs only Workers Scripts Write** on the API token, whatever search
  results say about DNS Edit. Check an endpoint's own permissions before widening a token.
- **A new workers.dev subdomain's certificate takes a few minutes**; requests fail TLS (curl
  exit 35) until it's ready.
- **Add a 404 page at go-live.** Workers static assets answer a missing address with an
  empty-body 404 by default, so mistyped links showed a blank page. Add the page and
  `assets.not_found_handling: "404-page"`. With a Worker, browser navigations to unmatched paths
  then skip it (an API path opened in the address bar shows the 404 page), while `fetch()` and
  curl still reach it, so add `assets.run_worker_first: ["/api/path/*"]` for the Worker's
  paths. Check with `wrangler dev` and a `Sec-Fetch-Mode: navigate` header.
- **Keep a Worker entry module's exports to handlers.** Local `wrangler dev` refused an entry
  that also exported string constants ("Incorrect type for map entry"), although production
  deployed it. Put shared constants in another module.
- **A new zone may turn on Real User Monitoring by default**, injecting a third-party beacon
  (`static.cloudflareinsights.com`) for visitors outside the EU and UK only. Nothing in the
  dashboard showed it as on, and fetches from the UK never saw it; a production Lighthouse run
  from a US runner caught it. After attaching a domain, check the live HTML from outside Europe
  (a throwaway branch workflow), and turn RUM off in *Speed → Observatory* if the site promises
  no third-party requests.
- **The "Edit Cloudflare Workers" token template is far too broad for CI deploys.** It includes
  admin read and write on every R2 bucket (it shows up in R2's token list), plus KV, Pages and
  more. A custom token with Workers Scripts Edit, Workers R2 Storage Read (only for an R2
  binding), and Workers Routes Edit and Zone Read on the zone deployed a Worker with custom
  domains and a cron. Test it first with read-only API calls.
- **D1 rejects transaction statements.** Interactive `BEGIN`/`COMMIT` is refused; a `batch()` of
  prepared statements runs as one SQLite transaction, and none of it takes effect if one fails.
  Write each multi-step change as one batch (D1 Worker API docs, read 2026-12-05).
- **A guard row makes a D1 batch refuse a change made from out-of-date data.** A table
  `write_guards (expected, actual, CHECK (expected IS actual))`: the batch first inserts the
  version the change was made from beside a subquery reading the current one, then makes its
  changes, then deletes the guard row. A moved version, or a missing row (`actual` is `NULL`),
  fails the `CHECK` and rolls back the whole batch, including statements before the guard. The
  Worker sees a plain `Error` with no code property (`D1_ERROR: CHECK constraint failed:
  expected IS actual: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_CHECK)`), so match the
  constraint text as well as `SQLITE_CONSTRAINT_CHECK`, and pin the message with a test on
  local D1. `BEFORE UPDATE`/`BEFORE DELETE` triggers with `RAISE(ABORT, ...)` keep a table
  append-only the same way. (Proved locally and on an EU-jurisdiction database, wrangler
  4.171.0, 2026-12-06.)
- **Prove remote D1 without deploying:** `"remote": true` on the D1 binding makes `wrangler dev`
  send every query to the real database while the Worker runs locally. Keep that config in a
  gitignored file, since it carries the database id (`wrangler d1 migrations apply` prints the
  id too, so don't keep its raw output).
- **`Temporal` is native in Workers from compatibility date 2026-12-01** (the `temporal` flag;
  `no_temporal` turns it off). With an earlier date `globalThis.Temporal` is `undefined`. Ship no
  polyfill (19.4 kB gzipped saved), but Node 24 has none, so tests still load `temporal-polyfill`
  as a dev dependency. (Proved 2026-12-06, wrangler 4.171.0.)
- **A Worker can't time its own CPU work.** Its clock stands still while code runs, so a
  benchmark inside a Worker reads near 0 ms deployed. Measure CPU cost in Node instead.
- **`wrangler login` from a coding agent: use the device flow with narrow scopes.** The default
  browser flow's localhost callback timed out before the owner reached the browser, and an
  approval after that lands on a dead `localhost:8976` page. It also asks for about 30 scopes,
  billing and email sending among them. What worked: `wrangler login --device --scopes
  account:read user:read workers:write workers_scripts:write d1:write` (add others as needed;
  `--scopes` rejects `offline_access`): a code to type in, five minutes, no redirect. (2026-12-06,
  wrangler 4.171.0.)
- **Preview deployments get real sign-in and their own AI key.** A fake sign-in on any
  deployed address is a way in for anyone who finds it, so previews use the real sign-in
  provider. A preview calling the AI model on the production key escapes the production spend
  meter, so it uses a separate key (or workspace) with its own hard monthly limit.
- **A preview per PR is a Worker *Preview*, not a version URL.** `wrangler preview` (Wrangler
  4.135.0 or later) creates or updates a Preview named after the branch (`--name` overrides it), at
  `<preview-name>-<worker>.<subdomain>.workers.dev`, or at `<preview-name>.app.example.com` on a
  custom domain. Previews don't inherit production settings: their bindings go in the Wrangler
  config's `previews` block, and their secrets come from `wrangler preview secret put`. D1, KV and R2
  are shared with production if the block names the same database or bucket, so bind the preview's
  own. A PR whose migration others' previews shouldn't see gets a database of its own. Durable
  Objects get a fresh namespace per Preview. Routes, cron triggers and queue consumers stay
  production-only, and a service binding always calls the deployed Worker. Previews are public by
  default (Cloudflare Access protects them), and the least recently deployed is deleted past 100
  per Worker on the free plan (500 on paid). By contrast, version URLs (`versions upload
  --preview-alias`) run against production's resources, are workers.dev-only, and aren't made for a
  Worker with a Durable Object. The preview's sign-in provider has to allow the preview's address
  for its callbacks. The pages read didn't say whether a Worker with static assets gets Previews,
  so try `wrangler preview` once before planning around it. (Cloudflare's *Previews* and *Version
  URLs* pages, read 2026-12-20.)
- **`_headers` rules apply only to responses served straight from static assets,** never to ones
  a Worker makes (`run_worker_first` paths), and take one splat per rule. Read Cloudflare's
  `_headers` docs that day before relying on them with a Worker (alexanderwebber.com).
- **`@cloudflare/vitest-pool-workers` is now `@cloudflare/vitest-plugin`.** The old name is
  deprecated and takes Vitest 4 only, and plans written before October 2026 name it. Under the
  plugin each test file gets its own D1 storage. A Workers-runtime test can't read files, so lists
  built from files (migrations, owners, routes) go in as miniflare `bindings` from
  `vitest.config.ts`. Local D1 takes `pragma_table_info` and `pragma_index_list` as table
  functions. (2026-12-09, plugin 1.11.1, family-admin.)
- **Composite foreign keys keep tenants apart in D1 itself.** Keying child rows by
  `(family_id, parent_id)` against the parent's `(family_id, id)` makes D1 refuse a row that
  points at another tenant's parent: separation in depth for nothing (family-admin).
- **A docs page that lists a GraphQL dataset on a plan doesn't say which of its fields are open there** (`httpRequestsAdaptiveGroups` on the free plan, its path field). Plan per-page counts on one test query, not on the docs.