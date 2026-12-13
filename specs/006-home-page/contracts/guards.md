# Contract: the build's refusals

Each refusal stops a listed deploy build in the home integration's `astro:build:start` (so `dist/` keeps the last
good build), names the file, list, item and field, and never quotes the text or the term. SC-005 plants each one
in a scratch copy and checks the build fails with that message.

| Guard | Checks | Where | Message (shape) |
|---|---|---|---|
| Unapproved text | `page.yaml`'s hash against `approved.sha256` | `loadHomeText`; `validate-data` | `data/home/page.yaml: the text has changed since the owner approved it on <date>: the owner must approve it again` |
| CV text unapproved | The CV's headline and pitch | `CvStore`, as today | The CV's own messages |
| Job-seeking phrases (FR-018) | Every field of `page.yaml`, then the built `dist/index.html` | Build start; `scan-privacy` (which redacts what it finds) | `data/home/page.yaml  coming.<id>  field text: says the owner is looking for work (FR-018)` |
| Private terms (FR-016) | Every field of `page.yaml`, then the built `dist/index.html` and `/og/site.png`'s text | Build start; `scan-privacy` | `data/home/page.yaml  building.<id>  field text: holds a private term (FR-016)` |
| Unpublished link (FR-013, FR-014) | Each list item's `link` against the pages the build will have; `/cv/` while unlisted; `/writing/` while Writing isn't live | Build start | `data/home/page.yaml  building.<id>  field link: points at a page this build doesn't publish` |

## Job-seeking phrases

A committed list (`src/home/guards/job-seeking.ts`: "open to work", "looking for work", "available for work",
"seeking a new role", "available for hire" and their close forms), matched case-insensitively on words. It's not
private, so it's in the repo and its own unit test.

## Private terms and the `PRIVATE_TERMS` secret (owner, 13 Dec)

The list stays private: never committed, never printed, never in an artifact.

- **On the laptop:** `C:\temp\private-terms.txt` (or `PRIVATE_TERMS_FILE`), as `pr-ready` reads it today.
- **In CI:** the Actions secret `PRIVATE_TERMS` (the file's lines), set by the agent with
  `gh secret set PRIVATE_TERMS < C:\temp\private-terms.txt` (the owner said yes, 13 Dec), and set again
  whenever the agent adds a term to the file. The composite gate action (`.github/actions/gate/action.yml`)
  gains a `private-terms` input, which `gate.yml` and `refresh.yml` fill from the secret as they fill the R2
  inputs; the action passes it as an environment variable to the build and `scan-privacy` steps only.
- **Neither present:** a build that will be deployed (the action's existing `live-freshness` input is true:
  pushes to `main` and refresh) **fails**: `private terms: no list (PRIVATE_TERMS or C:\temp\private-terms.txt):
  a deploy build needs one`. Any other build (a PR's, a local one) warns and carries on, so the deploy is
  where a missing list is caught.
- **A hit:** reported by file, list, item and field (and for `dist/` by file and line), never the term. The
  secret's value is masked in logs by Actions; the check never echoes it anyway.

The reader lives in a new `src/shared/privacy/private-terms.ts` (the file or the variable, one way), used by the
home guard and by `scripts/scan-privacy.ts`; `scripts/process/pr-ready.ts` moves onto it too, so the three read
the list alike.
