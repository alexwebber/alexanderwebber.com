# Contract: Gate additions

Writing adds checks to existing gate steps; it adds no step. Each check runs in `validate-data` and in the
section's `astro:build:start` hook (so no build path can skip it), unless the table says otherwise.

| Check | Where | Fails when | Requirement |
|---|---|---|---|
| Schemas | `validate-data`, build | Any Writing file doesn't match its schema ([content-files.md](content-files.md)) | FR-005, SC-006 |
| The take | `validate-data`, build | A brief's `take.by` is `agent`, or its text is empty | FR-012, SC-005 |
| The note | `validate-data`, build | `strand.yaml` is missing while any brief exists (a strand without `note` is a schema error) | FR-013, SC-005 |
| Sources cited | `validate-data`, build | An item has no `cites`; a cited id isn't in the manifest; a manifest entry isn't cited | FR-009, SC-004 |
| No outside links in prose | `validate-data`, build | Any prose field holds a URL, an `http`/`https`/`//`/`www.` address, an HTML tag, or a Markdown link whose target isn't a site path starting `/` | FR-010 |
| Quotes | `validate-data`, build | Quotes from one manifest source total more than 30 words in a brief; a quote's `source` isn't in the manifest | FR-011 |
| Undeclared quotes | `validate-data`, build | A double-quoted span (`"..."` or `“...”`) in prose is longer than 12 words | FR-011, SC-006 |
| Items | `validate-data`, build | Fewer than three items is a warning in both; none is a schema error | FR-008 |
| Week | `validate-data`, build | `week.to` isn't the brief's id, or `from` isn't six or thirteen days before | FR-008 |
| Living page (slice 3) | `validate-data`, build | `by: agent`; a trend's brief doesn't exist; no change note for the current revision | FR-029, FR-030 |
| Outbound links | `check-links` (after the build) | A link on a `/writing/` page to another site isn't a manifest URL of a published brief, a followed source's homepage, or a link in a post's body | FR-010, SC-004 |
| Site links | existing `check-links` | Any site path on a Writing page, including prose links, prev and next, and trend links, doesn't resolve | FR-015 |
| Feed | `tests.yml` (Vitest over the built feed) | The feed isn't well-formed RSS 2.0, misses a published piece, or isn't newest first | FR-004 |
| Look | `tests.yml` (unit) | `.theme-writing`'s base tokens differ from `.theme-cv`'s | FR-003 |
| Privacy scan | existing `scan-privacy` over `data/writing/` and `dist/writing/` | The CV's phone rule (a source's text could carry one); findings redacted as for the story and CV | Principle VI |
| Main check | `/session-start` | A Refresh commit on `main` touches `data/writing/` | FR-016 |

## What the public Gate can't check, and where it is checked instead

The public repository never holds the stored text (FR-025), so two checks run in the private repository, before
the draft PR opens and in the audit, daily over open PRs and weekly over published briefs ([pipeline.md](pipeline.md)):

- every manifest entry matches a stored item exactly (FR-010, SC-004);
- no run of 12 or more consecutive words in the brief's prose matches a stored item's text outside a declared
  quote (SC-006).

## Messages

As [content-files.md](content-files.md): file, item id, field and rule; never the prose. `check-links` names the
page and the link's address (public by FR-025), and, inside a brief, the item (`data-writing-item="<id>"` on the
item's element) rather than the link's text.
