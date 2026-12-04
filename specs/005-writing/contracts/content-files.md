# Contract: Writing's files in this repository

## Files

```text
data/writing/
├── section.yaml                        # one Section; its existence switches Writing on
├── agentic-perspectives/
│   ├── strand.yaml                     # the intro, how a brief is made, the note (FR-007, FR-013)
│   ├── sources.yaml                    # followed sources, generated from the private allowlist
│   ├── briefs/<YYYY-MM-DD>.yaml        # one per brief
│   └── where-its-heading.yaml          # slice 3
└── posts/<slug>.md                     # slice 4
```

Schemas: `schemas/writing/{section,strand,sources,brief,living,post}.schema.json`, loaded by `SchemaSet`.
YAML 1.2 (dates stay strings). Briefs arrive by PR from the pipeline ([pipeline.md](pipeline.md)), or, for the
first brief, from a local session; the owner edits them in the PR. `sources.yaml` is written by the private
repository's projection script; a hand edit is overwritten at the next projection.

## Example brief (made up)

```yaml
# data/writing/agentic-perspectives/briefs/2026-12-11.yaml
id: 2026-12-11
week: { from: 2026-12-05, to: 2026-12-11 }
title: "Agentic Perspectives: the week to 11 December 2026"
summary: A made-up line saying what this week's three items add up to.
items:
  - id: review-loops
    headline: A made-up tool maker adds review loops to its agent
    happened: |-
      A made-up paragraph in the brief's own words, saying what was released and by whom.
    matters: |-
      A made-up paragraph on why engineers building with agents should care. See
      [an earlier brief](/writing/agentic-perspectives/2026-12-04/).
    cites: [s1, s2]
    quotes:
      - source: s1
        text: A made-up quote of under thirty words.
  - id: evals-in-ci
    headline: A made-up writer on running evals in CI
    happened: |-
      ...
    matters: |-
      ...
    cites: [s3]
take:
  by: owner          # arrives as "agent"; the Gate refuses to build until the owner makes it "owner"
  text: |-
    The owner's own view, in their words.
trying: Optional. A made-up line on something the owner is now trying because of a brief.
sources:
  - { id: s1, title: A made-up release note, url: "https://example.com/news/review-loops", author: Example Labs, date: 2026-12-08, from: example-labs }
  - { id: s2, title: A made-up changelog entry, url: "https://example.com/changelog/1-2", author: Example Labs, date: 2026-12-09, from: example-labs }
  - { id: s3, title: A made-up essay, url: "https://example.org/evals-in-ci", author: A. Writer, date: 2026-12-06, from: hand-in }
```

## Example strand (made up)

```yaml
# data/writing/agentic-perspectives/strand.yaml
title: Agentic Perspectives
description: A weekly brief on where agentic software engineering is heading.
intro: |-
  Made-up words on what the strand is.
how_made: |-
  Made-up words on the sources, the agent's draft, and the owner's edit and approval.
note: Made-up words: drafted by an AI agent from the listed sources; edited and approved by the owner.
```

## Example followed sources (made up)

```yaml
# data/writing/agentic-perspectives/sources.yaml (generated)
generated: 2026-12-10
sources:
  - { id: example-labs, name: Example Labs news, kind: lab-or-tool, homepage: "https://example.com/news/", read: feed, checked: 2026-12-08 }
  - { id: a-writer, name: A. Writer, kind: writer, homepage: "https://example.org/", read: feed+page, checked: 2026-12-08 }
```

## What the schemas refuse

- A brief: an `id` that isn't the file's name or a date; `week.to` not equal to `id`; `week.from` not six (or
  thirteen) days before; no items or more than five; an item with no `cites`; any field not listed in
  [data-model.md](../data-model.md) (`additionalProperties: false` everywhere, so no free field can carry source
  text into the repository); a `url` that isn't `https:`; `take.by` other than `agent` or `owner`.
- The strand: a missing `note`; a `note` over 200 characters.
- Followed sources: a duplicate `id`; a `kind` or `read` outside its list.

The rules across fields (prose syntax, quotes, the manifest, the take) are in [gate.md](gate.md).

## Messages

Every refusal names the file, the item id and the field, and the rule:
`data/writing/agentic-perspectives/briefs/2026-12-11.yaml: item review-loops: quotes from s1 total 34 words (limit 30)`.
None quotes the text: the draft's text is unapproved until the merge. A sentinel test plants a unique word in
every prose field of every planted case and fails if it appears in any message.
