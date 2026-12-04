# Contracts: Writing

A new section, plus a private repository that fetches, stores and drafts. The section reuses the shared
storage, layout, design tokens and share-image contracts ([001 contracts](../../001-running-section/contracts/README.md))
and changes none of them; it adds no Worker route. Everything a visitor sees is an approved file rendered at build.

| Contract | Document | Tested by |
|---|---|---|
| Writing's files in this repository: section, strand, followed sources, briefs, living page, posts | [content-files.md](content-files.md) | Schema fixtures, Vitest (store, validate), the sentinel test |
| Pages, addresses, feed, share images, previews | [routes.md](routes.md) | Playwright and axe over the previews, the feed test, Lighthouse |
| Gate additions: Writing's checks and their messages | [gate.md](gate.md) | Vitest over planted cases; the full gate on a scratch copy |
| The private store: allowlist, stored items, state, logs, hand-ins, discovery | [private-store.md](private-store.md) | Vitest in the private repository over fixture feeds and pages |
| The pipeline: fetch, prepare, the locked-down draft, the PR it opens, carry-over, watchdog, audit | [pipeline.md](pipeline.md) | The private repository's tests and a dry run against a scratch site repository |

Field-level definitions: [data-model.md](../data-model.md). Every example in these documents is made up.
