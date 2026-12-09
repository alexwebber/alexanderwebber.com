---
name: speckit-house-process-tips-providers
description: 'Agent tips for external providers and file formats: intervals.icu FIT endpoints, garmin-fit-sdk, proving a response with a live call, urllib redirects and headers, credential shape checks, Decimal precision and strict Python regexes, sign-up screens that differ from the help pages, DNS checks red from a cached answer, an AI provider''s processing region, email-link sign-in''s own email provider, and Web Push''s dead-subscription answers. Read before writing or changing a provider adapter or parser, or guiding the owner through a provider''s sign-up.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-providers.md
  version: 0.20.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Providers and file formats

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **intervals.icu: `/activity/{id}/file` is the original upload; `/activity/{id}/fit-file` is a
  FIT file intervals.icu generates** and drops Garmin-only messages such as `time_in_zone`
  (216). Archive the original, and check which endpoint a "FIT" download really is before
  relying on device-specific messages.
- **Decode FIT files with Garmin's `garmin-fit-sdk`.** `fitparse` (last release 2020) reads
  newer messages as `unknown_<n>` with no fields.
- **Prove a provider's response with a live call before planning.** An API reference showed a
  numeric `TargetAmount` that the real response didn't have, and every figure was a string. One
  call, printing only allow-listed fields and never the key, corrected the contract.
- **`urllib` copies custom headers to redirect targets.** A client with its key in a custom
  header needs a no-redirect handler.
- **Check a credential's shape before the request.** A key stored with a BOM failed to encode as
  a header, and the catch-all around the transport made that a retryable error. The alert then
  said no action was needed, for a fault no retry could clear.
- **Python `Decimal` arithmetic rounds at context precision.** A long string with a stray digit
  past the pence passed `* 100` until precision was set from the input's length.
- **In Python `str` regexes, `\d` matches Unicode digits and `$` allows a trailing newline.** Use
  `[0-9]` and `fullmatch` for strict parsing.
- **A provider's sign-up screens rarely match steps written from its help pages** (a token
  editor laid out differently, a wizard in another order, payment asked before verification,
  region-specific server names). Write the owner's task as the goal and the values to bring back,
  and walk them through the screens live from their screenshots. Ask for a long public value (a
  DNS key) as pasted text, not a screenshot; secrets still come through the local file.
- **A DNS check that turns red straight after records are added can be the checker's cached "no
  record" answer,** kept for up to the zone's negative TTL (30 minutes here). Confirm against the
  authoritative name servers and carry on.
- **Check where an AI provider processes requests, not only where you store data.** On
  2026-12-05 Anthropic's first-party API offered global or US-only processing, with no UK or EU
  option, and its retention docs and privacy centre were worded differently. A UK or EU product's
  plan records the processing region per provider; check the provider's current docs that day
  rather than trusting this line.
- **Email-link sign-in usually needs your own email provider.** On 2026-12-05 the hosted sign-in
  providers compared, except Clerk, sent email links only through an email service you supply,
  which shaped one project's pick (Google sign-in and passkeys first, email links later). Check
  each provider's current docs before planning email links.
- **Web Push: a dead subscription answers differently per push service.** Sent to made-up
  subscriptions with real client keys (2026-12-06, `@block65/webcrypto-web-push` 2.0.0): Google
  410, Mozilla 404, Apple 400 `{"reason":"BadWebPushToken"}`. Apple reads a made-up token as
  malformed, so a fake address can't prove its answer for a real unsubscribed one: that needs a
  real iPhone. Delete the subscription on 404, 410 or Apple's `BadWebPushToken`, with no retry,
  and log other 4xx answers by status only. Use a library on the `aes128gcm` scheme (1.x of that
  library used `aesgcm`, which Apple doesn't accept).