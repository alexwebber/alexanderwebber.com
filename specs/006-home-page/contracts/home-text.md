# Contract: the home page's text (`data/home/page.yaml`)

The fields and their limits are in [data-model.md](../data-model.md) *Home text*. A made-up example:

```yaml
title: "Alexander Webber: lorem ipsum"
description: "Lorem ipsum dolor sit amet, consectetur adipiscing."
share_alt: "Alexander Webber: lorem ipsum dolor."
hero:
  cv_label: Read my CV
  linkedin_label: LinkedIn
running:
  heading: Lorem
  link_label: Lorem ipsum dolor
writing:
  heading: Ipsum
  link_label: Dolor sit amet
building:
  title: Lorem ipsum
  items:
    - id: site
      text: "Lorem ipsum dolor sit amet."
      link: /running/
    - id: factory
      text: "Consectetur adipiscing elit."
coming:
  title: Dolor sit
  items:
    - id: writing
      text: "Sed do eiusmod tempor."
      until: writing-live
    - id: race
      text: "Incididunt ut labore, 4 April 2027."
      until: 2027-04-04
approved:
  date: 2026-12-20
  sha256: "0000000000000000000000000000000000000000000000000000000000000000"
```

## Schema

`schemas/home/page.schema.json`, draft 2020-12, `additionalProperties: false` on every object, an `x-error` on
each rule the owner can break that never quotes the value, registered as `home/page` in a `HOME_SCHEMAS` list.
Fixtures in `schemas/fixtures/home/page/{valid,invalid}/`, one invalid file per rule. The type is generated
(`gen-types` gains the `home` area). The `owner-data-file` skill's *A whole new section* list says every place a
new data folder touches (`validate-data`'s `SECTIONS`, `copySite`, `tests.yml`'s filters, `.gitattributes`,
`scan-privacy`): the home area is added to each.

## Loading and refusal

`src/home/text.ts` (`loadHomeText(root)`) reads the file through `src/shared/storage`'s `SchemaSet`, then:

| Case | Result |
|---|---|
| No `data/home/page.yaml` | Undefined: a listed build stops (the new page can't render without its words); an unlisted one is unaffected |
| Schema fails | Refused: `data/home/page.yaml  <list>.<item>  field <f>: <x-error>` |
| `approved.sha256` doesn't match | Refused: `data/home/page.yaml: the text has changed since the owner approved it on <date>: the owner must approve it again` |
| `photo.file` missing, or another file in `data/home/` | Refused, naming the file |
| A list item's `link` to a page the build won't have | Refused (contracts/guards.md) |

The check runs in the home integration's `astro:build:start`, before `dist/` is emptied, so a refusal leaves
the last good build. A refusal stops a listed deploy build; while unlisted, the stub doesn't read the file, but
`validate-data` still checks it on every PR, so text waiting for go-live is already proven.

## Approving

After the owner's explicit yes in a question round, the agent writes the approved words into the file and runs:

```powershell
node scripts/approve-story.ts --home [--date=YYYY-MM-DD]
```

It writes `approved.date` and `approved.sha256` with `parseDocument` (comments kept), re-reads the file to
check, and prints the date and hash only, never the text. His edits during approval go into `VOICE.md`
(FR-019).
