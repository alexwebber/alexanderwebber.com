# Feature Specification: Writing

**Feature Branch**: `005-writing`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "A Writing section of the site (the planned blog), built alongside the
interactive CV and public as soon as possible. Its first strand is *Agentic Perspectives*: a weekly
brief on where the industry's thinking on agentic software engineering is heading, and a living
'where it's heading' page revised monthly; the owner's own posts sit beside them. An agent drafts
from an allowlist of sources fetched by a script with no AI; the drafting agent reads only the
stored text, has no web tools and can only open a pull request; the owner edits, adds their take and
approves. Sources are researched by the agent and pruned by the owner, then reviewed monthly by the
pipeline." (Design from a question round on 2026-11-27; this spec's own answers from two rounds on
2026-11-29, in `DECISIONS.md`.)

## Overview

**Writing** is the site's professional writing section, beside the CV (Principle VII: the
professional identity, for recruiters and engineering peers). It holds two kinds of piece:

- **Agentic Perspectives**, its first strand: a **weekly brief** of three to five developments in
  agentic software engineering, each saying what happened, why it matters to engineers building with
  agents, and where it came from, followed by the owner's own take; and a **living page**, *Where
  it's heading*, the owner's running view of the direction of travel, revised once a month.
- **Posts**: the owner's own pieces, on any professional subject, published one at a time.

**The agent drafts, the owner approves** (Principle VIII). Every brief, every revision of the living
page and every post is a pull request the owner edits and merges. Nothing reaches the site without
that. Each brief says so plainly: an AI agent drafted it from the listed sources, and the owner
edited and approved it.

**Reading the web safely.** Sources come from an allowlist the owner has approved. A scheduled job
with no AI in it fetches what is new from each into a store (Principle III: ingest, store, render).
The drafting agent reads only that stored text: it has no web access of its own and no way to
publish; its only output is a pull request. A source page that carries instructions aimed at an
agent can at worst put bad text into a draft. That draft is publicly visible on GitHub as an open
pull request, marked as a draft, before the owner reviews it; only the owner's merge publishes it
(Principle VI, as amended on 2026-12-05).

**What may be public.** This repository is public (Principle VI), and the sources' text belongs to
their authors. The fetched text is kept privately, outside this repository and outside the site; the
site publishes only the owner-approved pieces, which summarise in their own words, quote briefly and
link to the original.

**Delivery, fastest to public first.** (1) The section, a short intro to Agentic Perspectives and
the first brief, drafted in a local session from the fetched sources: the format is proven by hand
before it is automated. (2) The weekly brief drafted on a schedule. (3) The living page, within the
first month, and the monthly source review. (4) Later, once the owner's LinkedIn profile exists: a
LinkedIn post drafted with each brief.

**Feeding the owner's other work** happens outside this repository. Once a brief is published, it is
read elsewhere, privately, for what it could mean for the owner's own projects. When the owner adopts
something because of a brief, a later brief may say so publicly in a short *What I'm trying* line.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reading a brief (Priority: P1)

An engineer follows a link to this week's Agentic Perspectives brief. They read three to five short
items, each saying what happened, why it matters, and linking to its sources, then the owner's take.
A note says how the brief was made. From the brief they can reach earlier briefs, the strand's intro
and the rest of Writing.

**Why this priority**: the brief is the strand. With the section, the intro and one approved brief,
Writing is public and gives both CVs something to point at.

**Independent Test**: publish the section with the intro and one approved brief (made-up text in
tests), open `/writing/` and the brief on a phone and a desktop, and check each part below is there.

**Acceptance Scenarios**:

1. **Given** one approved brief, **When** a visitor opens `/writing/`, **Then** they see the brief
   listed with its date and a one-line summary, and a link to the Agentic Perspectives intro.
2. **Given** a brief, **When** a visitor opens it, **Then** it shows the week it covers, three to five
   items (each with what happened, why it matters, and at least one link to its source), the owner's
   take, and the note that an agent drafted it from the listed sources and the owner edited and
   approved it.
3. **Given** a brief, **When** its link is shared, **Then** the preview shows the brief's title,
   summary and an image, as the site's other pages do.
4. **Given** several briefs, **When** a visitor finishes one, **Then** they can go to the previous and
   next briefs and to the list of all briefs.
5. **Given** the intro page, **When** a visitor opens it, **Then** it says what Agentic Perspectives
   is, how a brief is made (sources, the agent's draft, the owner's edit and approval) and lists the
   sources currently followed.

---

### User Story 2 - Approving the weekly draft (Priority: P2)

Early each Friday the owner finds a pull request with the week's draft brief. The agent's proposed
take is flagged for them to rewrite in their own words. They edit, rewrite the take, and merge; the
brief is live soon after. Their edits are learned into the voice guide. If they haven't merged a draft by
the time the next one is drafted, the old one is closed and what still matters carries into the new
draft.

**Why this priority**: it turns the hand-made first brief into a weekly habit that costs the owner
one review, which is what makes the strand sustainable.

**Independent Test**: run the weekly draft against a fixed set of stored items (made-up sources in
tests) and check the pull request it opens: the brief's parts, the flagged take, the source links,
the checks, and the carry-over when an earlier draft is still open.

**Acceptance Scenarios**:

1. **Given** the week's stored items, **When** Friday's draft runs, **Then** a pull request opens with
   a draft brief of three to five items, each linked to stored items only, a proposed take marked as
   the agent's, and the how-it-was-made note.
2. **Given** a draft whose take is still the agent's proposal, **When** the owner tries to publish it,
   **Then** the checks refuse it until the take has been confirmed or rewritten by the owner.
3. **Given** last week's draft is still open, **When** this week's draft runs, **Then** last week's
   pull request is closed with a note, and its items that are still relevant are considered for the
   new draft.
4. **Given** the owner edits a draft and merges it, **When** the brief is published, **Then** what their
   edits taught is added to `VOICE.md` (style lessons only, as now).
5. **Given** a week with too little new in the stored items for three good items, **When** the draft
   runs, **Then** it drafts fewer, says so in the pull request, and never pads with items that don't
   meet the bar.

---

### User Story 3 - Following Writing (Priority: P3)

A reader who wants every brief subscribes to Writing's feed in their reader, and each new brief or
post appears there once published.

**Why this priority**: a feed costs nothing, holds no data about readers and lets the briefs reach
people between visits.

**Independent Test**: build the site with two briefs and a post and validate the feed: every piece
is there, newest first, with its title, date, summary and link.

**Acceptance Scenarios**:

1. **Given** published briefs and posts, **When** a feed reader fetches Writing's feed, **Then** it
   lists each with its title, date, summary and address, newest first.
2. **Given** a brief is merged, **When** the site has deployed, **Then** the feed includes it.
3. **Given** any page of Writing, **When** a browser looks for a feed, **Then** the page points to it.

---

### User Story 4 - Where it's heading (Priority: P4)

A reader opens *Where it's heading* for the owner's current view of where agentic software
engineering is going: a handful of trends, each with what supports it and what the owner makes of
it. It says when it was last revised and what changed since the revision before. Once a month the
agent drafts a revision from that month's briefs and the owner approves it.

**Why this priority**: the living page is the strand's longer view and the thing most worth linking
from a CV, but it needs a few weeks of briefs behind it.

**Independent Test**: from a set of approved briefs (made-up text in tests), run the monthly
revision and check its pull request and the published page: trends, their supporting briefs, the
revision date and the change note.

**Acceptance Scenarios**:

1. **Given** the living page, **When** a visitor opens it, **Then** it shows the date of its last
   revision and a short note of what changed since the previous one.
2. **Given** a month of approved briefs, **When** the monthly revision runs, **Then** a pull request
   proposes changes to the page, each tied to the briefs that support it.
3. **Given** a trend on the page, **When** a visitor wants the evidence, **Then** they can reach the
   briefs that support it.
4. **Given** earlier revisions, **When** a visitor wants to see how the view has moved, **Then** the
   past revisions' change notes are listed on the page.

---

### User Story 5 - Keeping the sources good (Priority: P5)

Once a month the agent proposes sources to add (ones the current sources cite often) and to drop
(quiet, or never used in a brief) in a pull request the owner ticks. The followed sources are listed
publicly on the intro page.

**Why this priority**: the briefs are only as good as their sources, and the owner shouldn't have to
remember to review them.

**Independent Test**: from a month of stored items and briefs (made-up in tests), run the source
review and check its proposals and their reasons.

**Acceptance Scenarios**:

1. **Given** a month of stored items and briefs, **When** the review runs, **Then** it proposes
   additions with how often the current sources cited each, and removals with the source's last new
   item and how many briefs used it.
2. **Given** the owner ticks some proposals, **When** the pull request merges, **Then** only the
   ticked changes take effect and the intro page's list matches the allowlist.
3. **Given** a proposed source, **When** it is added, **Then** it has been checked as active and
   readable by the fetch job, and its terms allow automated reading.

---

### User Story 6 - The owner's own posts (Priority: P6)

The owner publishes a post of their own in Writing, drafted by them or with the agent, through the same
approval. It sits in the list beside the briefs, marked as a post.

**Why this priority**: Writing is the owner's section, not only the strand; but the strand comes first.

**Independent Test**: publish one made-up post and check it in the list, its own page, the feed and
its share preview.

**Acceptance Scenarios**:

1. **Given** an approved post, **When** a visitor opens `/writing/`, **Then** it appears in date order
   among the briefs, marked as a post.
2. **Given** a post the agent helped draft, **When** it is published, **Then** it carries the same kind
   of how-it-was-made note as a brief.

---

### Edge Cases

- **A source can't be fetched** (down, moved, blocked): the fetch job carries on with the others and
  records the failure; the week's draft names the sources it couldn't read. A source failing for
  four weeks running is proposed for removal.
- **A source's text carries instructions to an agent**: it is treated as text to summarise, never as
  instructions; the drafting agent has no tool that could act on it beyond the draft itself, and the
  owner reads the draft before publishing.
- **A draft links to an address that isn't among the stored items**: the checks refuse it.
- **A draft states a figure or claim with no stored source**: the checks refuse any item without at
  least one source link; the owner's review covers what an automatic check can't.
- **No new items at all in a week** (a holiday lull, a fetch outage): no pull request is opened; the
  next draft covers the two weeks. The section shows the latest brief with its date (Principle V).
- **The scheduled draft doesn't run** (a usage limit, an outage): the owner can start it by hand, and
  a missed week is noticed rather than silent.
- **The owner rewrites the whole take or drops an item**: that is their edit; the brief publishes as they
  leave it, as long as it still has at least one item with a source and a take.
- **A members-only article**: summarised only where its terms allow; never quoted at length, and
  linked as the original.
- **A brief needs correcting after publishing**: the owner's correction goes through the same approval,
  and the brief shows a dated correction note.
- **Very long source titles or many links in one item**: the brief stays readable on a 320 px screen
  with no sideways scrolling.

## Requirements *(mandatory)*

### Functional Requirements

**The section**

- **FR-001**: Writing MUST be a self-contained section at `/writing/` (Principle VII), listing briefs
  and posts newest first, each with its date, title, one-line summary and kind (brief or post).
- **FR-002**: Writing MUST be public from its launch: linked from the site's home page, and open to
  search engines.
- **FR-003**: Writing MUST share the CV's professional look and the site's layout and design system.
- **FR-004**: Writing MUST have a feed listing every published brief and post with its title, date,
  summary and address, newest first, and every page of Writing MUST point to it. *(Amended after
  the analysis, 2026-12-05: the living page isn't a feed item.)*
- **FR-005**: Every piece MUST have a title, a description and a share image, as the site's quality
  bars require.
- **FR-006**: Writing MUST have no comments, accounts or reader tracking on the page (Principle V).

**Agentic Perspectives**

- **FR-007**: The strand MUST have an intro page saying what it is and how a brief is made, listing
  the sources currently followed.
- **FR-008**: A brief MUST name the week it covers and hold three to five items; fewer only in a week
  that doesn't have three good ones, which the draft says.
- **FR-009**: Each item MUST say what happened and why it matters to engineers building with agents,
  in the brief's own words, and MUST link to at least one source among the stored items.
- **FR-010**: A brief MUST NOT link to an address that isn't among the stored items, apart from the
  site's own pages.
- **FR-011**: Quotes from a source MUST be short (no more than 30 words from any one source in a
  brief) and marked as quotes; nothing is republished in full.
- **FR-012**: Every brief MUST end with the owner's take. The draft carries a proposed take marked as
  the agent's; a brief MUST NOT publish while the take is still unconfirmed.
- **FR-013**: Every brief MUST carry a plain note that an AI agent drafted it from the listed sources
  and the owner edited and approved it. Its exact words are approved with the first brief.
- **FR-014**: A brief MAY carry a short *What I'm trying* line when the owner has adopted something a
  brief prompted.
- **FR-015**: Briefs MUST link to the previous and next briefs and to the list of all briefs.

**Drafting and approval**

- **FR-016**: Writing MUST NOT publish any text without the owner's approval of that exact text
  (Principle VIII); their merge of the pull request is that approval.
- **FR-017**: The weekly draft MUST arrive as a pull request early each Friday (UK time), covering the
  seven days to the draft.
- **FR-018**: When the previous draft is still open as the next one is drafted, the previous pull
  request MUST be closed with a note, and its still-relevant items considered for the new draft.
- **FR-019**: The owner MUST be able to start a draft by hand, and a week with no draft and no
  published brief MUST be noticed (reported to the owner), not left silent.
- **FR-020**: The drafting agent MUST read only the stored items: it MUST have no web access and no
  way to publish, merge or change anything but its own pull request's branch.
- **FR-021**: What the owner's edits teach MUST be added to `VOICE.md` when a piece is approved
  (style lessons only, no private facts).
- **FR-022**: The drafting MUST have a divergence/eval suite (Principle II(b)): example inputs paired
  with owner-approved outputs, built from the first approved briefs, and, for posts, starting with
  the Martlets story, anonymised (decided 2026-11-10). A change to how drafts are made MUST NOT ship
  if the suite regresses.

**Sources and the store**

- **FR-023**: Sources MUST come from an allowlist the owner approved. Each entry has its name, what it
  is (a lab or tool maker, an engineering writer, other), how it is read (a feed where there is one)
  and the date it was last checked. *(Amended at the plan, 2026-12-04.)* Beside the allowlist, the
  owner MAY **hand in** a single piece they liked (a link, or the text of a piece they exported, such
  as a Medium post) by opening an issue in the private store's repository. A hand-in becomes a stored
  item like any other, credited to its author and linked to its original; it adds no source to the
  allowlist by itself.
- **FR-024**: A scheduled job with no AI in it MUST fetch what is new from each source since its last
  successful run and store it with its title, address, author, date and text (Principle III).
- **FR-025**: Fetched text MUST be stored privately, outside this repository and the site. Only the
  approved pieces and, for each item, its source's title, address, author and date may be public.
- **FR-026**: A source MUST only be added once its terms are checked to allow automated reading and
  summarising, including any members-only content; where they don't, it is read only through what
  its author publishes openly (such as a public feed).
- **FR-027**: A failed fetch MUST only make a source stale, never stop the others, the draft or the
  site (Principle IV), and MUST be logged so it can be diagnosed (Principle II(c)).
- **FR-028**: Once a month the pipeline MUST propose sources to add and to drop (no new items, never
  used in a brief, or failing for four weeks), each with its evidence, in a pull request the owner
  ticks. *(Amended at the plan, 2026-12-04.)* Candidates to add come three ways: places the current
  sources link to often (with the count), the authors of hand-ins (where else they publish, found from
  links on their own pages), and the places those authors' pages link to. **All discovery is done by
  scripts with no AI** (link counting, following an author's own links, feed detection, a
  `robots.txt` check, storing the candidate's terms page); no agent reads the web for it. The agent
  without web access writes the proposals from what the scripts stored, including a summary of each
  candidate's terms for FR-026.

**The living page**

- **FR-029**: *Where it's heading* MUST show the owner's current trends, each linked to the briefs
  that support it, the date of its last revision and a note of what changed since the previous one.
- **FR-030**: Once a month (from its first edition) the agent MUST draft a revision from that month's
  briefs as a pull request; past revisions' change notes MUST stay listed on the page.

**Later**

- **FR-031** *(later, waits for the owner's LinkedIn profile)*: each weekly draft SHOULD include a
  short LinkedIn post for the owner to post themselves.

### Key Entities

- **Source**: an allowlisted place the strand reads: name, kind, how it is read, terms checked (and
  when), status (active, stale, proposed for removal), and its fetch history.
- **Stored item**: one article or post fetched from a source: title, address, author, date, text
  (private), and when it was fetched.
- **Brief**: one week's Agentic Perspectives: the week covered, its items, the owner's take, the
  how-it-was-made note, an optional *What I'm trying* line, any correction notes, and its approval.
- **Item**: one development in a brief: what happened, why it matters, its source links (stored items
  only) and any short quote.
- **Living page revision**: the trends at a date, each with its supporting briefs, and the note of
  what changed.
- **Post**: one of the owner's own pieces: title, date, summary, text, how-it-was-made note where the
  agent helped, and its approval.
- **Source proposal**: an add or drop with its evidence, ticked or not by the owner.
- **Hand-in**: a piece the owner gives the strand directly (a link, or exported text) through an issue
  in the private store's repository; it becomes a stored item and its author a discovery lead.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Writing is public, with the intro and the first approved brief, within 14 days of this
  spec's merge.
- **SC-002**: Once weekly drafting is live, a draft arrives by 09:00 UK time on at least 7 of the
  first 8 Fridays.
- **SC-003**: The owner can review and approve a weekly draft in 20 minutes or less (their estimate,
  noted at the review), in at least 6 of the first 8 weeks.
- **SC-004**: Every published item links to at least one source, and no published brief links to an
  address outside the stored items or the site.
- **SC-005**: Every published brief carries the owner's take and the how-it-was-made note.
- **SC-006**: No fetched source text is in this repository or on the site beyond quotes within
  FR-011's limit, checked on every pull request.
- **SC-007**: A merged brief is on the site and in the feed within an hour of the merge.
- **SC-008**: After its first edition, *Where it's heading* is revised in every calendar month.
- **SC-009**: A source that fails or a scheduled run that doesn't happen is reported to the owner
  within a day, never discovered only by missing a brief.

## Assumptions

- **Addresses**: `/writing/` for the section, `/writing/agentic-perspectives/` for the strand's intro
  and list, a dated address for each brief, `/writing/agentic-perspectives/where-its-heading/` for
  the living page, and a short name for each post. The plan may refine them.
- **The first brief** covers the seven days before it is drafted, and is drafted in a local session
  from the first fetch, not by the schedule.
- **The schedule's runner** is a GitHub Actions workflow in the private store's repository, on the
  owner's existing Claude plan (decided at the plan, 2026-12-04): a step with no AI fetches, Claude
  Code runs with only file tools (no web, no shell, no GitHub access), and a step with no AI opens the
  pull request. The plan checks what a week's draft costs in usage before relying on it.
- **The private store** is a new private GitHub repository (decided at the plan, 2026-12-04): the
  fetched text as files with full history, hand-ins as its issues, and the jobs in its Actions.
- **The starting source list** is researched outside this spec (the major AI labs and tool makers,
  engineering writers, and sources the owner subscribes to, where their terms allow) and pruned by the
  owner before the first fetch.
- **Reading counts** for Writing, if wanted, are gathered as the CV's are, server-side and outside this
  repository, with nothing added to the page.
- **The LinkedIn post** (FR-031) waits until the owner's LinkedIn profile is set up; it then joins the
  weekly draft without changing anything else.
- **Videos and social media** beyond the LinkedIn post are out of scope here.
- **Accessibility and performance** follow the site's bars (WCAG 2.2 AA; the plan sets the page
  budget), as for every section.
