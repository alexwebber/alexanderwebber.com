# Feature Specification: Home Page

**Feature Branch**: `006-home-page`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Replace the site's stub home page with a professional-first home page,
more inviting, appealing and professional. Recruiters arriving from LinkedIn and the CV come first,
running supporters and Writing's readers second; the CV is the primary link. Direction A, a calling
card, with D's live panel: a header with the site's top-level navigation; a hero with the owner's
photo, name, the CV's headline, the approved pitch and links to the CV and LinkedIn; two doors,
Running as a live panel (days to Brighton, money raised for Martlets, the latest run) and Writing;
then 'What I'm building' and 'What's coming'. The CV's look, with the running panel in Running's
warm colours. The home page, the public CV and the owner's LinkedIn profile go live together."
(Owner answers gathered in question rounds on 2026-12-12, choosing from four mock-ups.)

## Overview

The site's home page today is a stub: the owner's name and one line linking Running, with a
description that still promises "soon a CV and blog". The site has outgrown it. The CV is built
(spec 004, live but unlisted), Writing is being built (spec 005), and the owner's LinkedIn profile is
about to go live. The home page becomes **the site's front door, professional first**.

**Who it's for.** First, recruiters and engineering peers arriving from LinkedIn or the CV: they
should see who the owner is and reach the CV in one tap. Second, running supporters and Writing's
readers: they should see that something is happening and find their way in.

**The page, top to bottom** (the owner's pick from four mock-ups: "A, calling card, with D's live
panel"):

1. **The site's header** with the top-level navigation: CV, Running, Writing.
2. **The hero:** the owner's photo beside his name (the page's main heading), the CV's headline, two
   links straight under it, **Read my CV** (the primary one) and **LinkedIn**, then the CV's approved
   pitch (owner, 13 Dec: the links before the pitch, so the button is on a phone's first screen).
3. **Two doors:**
   - **Running, as a live panel:** days to Brighton Marathon (4 April 2027), money raised for Martlets
     against the target with the number of supporters, and the latest run's distance and pace, with
     the date the figures were updated. It links to Running and to the donation page.
   - **Writing:** in Writing's own approved words, "Agentic Perspectives, a weekly brief on where
     agentic software engineering is heading" (owner, 13 Dec).
4. **Two lists side by side:** *What I'm building* (this site, built spec-first by AI agents he
   directs; his software factory, the agentic delivery process; a family-admin app built with it, in
   progress) and *What's coming* (Writing opening with the first weekly brief; Brighton Marathon, his
   first, for Martlets; later, the family-admin app once it's in real use).
5. **The footer**, as today.

**The look** is the CV's: its teal accent, Space Grotesk headings and Inter Tight text. The running
panel keeps Running's warm colours, so each door carries its section's identity (Principle VII) within
one coherent page. Light and dark follow the visitor's device, as on the rest of the site.

**Words.** The headline and the pitch are the CV's, already approved in the owner's career record and
already on the CV page: the home page reuses them unchanged, so they make no new claim. Every other
line on the page is new site text in the owner's voice and is approved by him before it is published
(Principle VIII). Nothing on the page says or implies that he is looking for work.

**Go-live day.** The new home page, the CV made public (spec 004's T118) and the owner's LinkedIn
profile go live together. This spec takes in T118's home-page link and the top-level "CV" item, so
they are built once, here.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A recruiter reaches the CV (Priority: P1)

A recruiter taps the owner's website link on LinkedIn, on a phone. The first screen shows his name,
his photo and headline, and **Read my CV** straight beneath. They tap it and are on the CV, or read
the pitch below first. Or they tap **LinkedIn** to go back to his profile.

**Why this priority**: This is the page's main job (owner, 12 Dec). On its own, the header and the
hero already make a professional front door that serves the first audience.

**Independent Test**: With the CV listed, open the home page at 320 px, 390 px and on a desktop: the
name, headline and a link to the CV are on the first screen; one tap reaches `/cv/`; the pitch matches
the CV page's word for word; nothing scrolls sideways.

**Acceptance Scenarios**:

1. **Given** a phone held upright and the CV listed, **When** the page loads, **Then** the owner's
   name, headline, the header's "CV" item and the hero's **Read my CV** are on the first screen.
2. **Given** the hero, **When** a reader reads it, **Then** it shows the name as the page's main
   heading, the CV's headline, the two links, then the CV's full approved pitch, the headline and
   pitch identical to the CV page's.
3. **Given** the owner's LinkedIn address has been given, **When** the page loads, **Then** the hero
   links to it beside **Read my CV**, visibly the secondary link; **Given** it hasn't, **Then** only
   **Read my CV** shows.
4. **Given** the owner's approved photo exists, **When** the page loads, **Then** it shows beside his
   name with a text alternative; **Given** it doesn't, **Then** the hero lays out without it, with no
   placeholder.
5. **Given** a desktop, **When** the page loads, **Then** the photo sits beside the name and text, and
   the whole hero is in view without scrolling.

---

### User Story 2 - A supporter sees how the running is going (Priority: P2)

A friend, a sponsor or a fellow runner opens the home page. The running panel tells them, at a
glance, how many days are left to Brighton, how much has been raised for Martlets against the target
and by how many supporters, and what the owner's latest run was. They tap through to Running or
straight to the donation page.

**Why this priority**: The second audience, and the page's only live element: it shows the site is
active without the reader going anywhere.

**Independent Test**: Build the page from a set of published data: every figure in the panel equals
the value computed from that data for the build day; the panel links to `/running/` and to the
donation page; with each source removed in turn, the page still builds and the panel shows what's
left.

**Acceptance Scenarios**:

1. **Given** the race is ahead, **When** the page is built, **Then** the panel shows the days to go
   counted for the build day in UK time, in the same words as the Running section's countdown.
2. **Given** published fundraising figures, **When** the page is built, **Then** the panel shows the
   amount raised, the target and the number of supporters, with the progress shown visually and in
   words.
3. **Given** published runs, **When** the page is built, **Then** the panel shows the latest run's
   date, distance and average pace, formatted as on the Running section.
4. **Given** the panel, **When** a reader looks for its freshness, **Then** it shows one "Last
   updated" date: the runs' last successful refresh (owner, 13 Dec).
5. **Given** the last successful refresh of the runs, or the fundraising figures' last read, is older
   than the Running section's stale limit when the page is built, **When** the page renders, **Then**
   the panel shows the site's stale-data notice.
6. **Given** the campaign is open, **When** a reader wants to give, **Then** a Donate link takes them
   to the fundraising page the Running section uses; **Given** the campaign is finished, **Then** the
   panel has no Donate link and shows the final total, as the Running section does (owner, 13 Dec).

---

### User Story 3 - A reader finds Writing (Priority: P3)

An engineering peer reads the hero and wants to know how the owner thinks. The Writing door says what
Writing is, in Writing's own approved words, and takes them to it.

**Why this priority**: Writing is the owner's professional voice, but it isn't live yet; the door only
works once spec 005's section is public.

**Independent Test**: Build the page once with Writing not yet live and once with one published brief:
before, no link to `/writing/` exists anywhere on the page and the door isn't shown; after, the door
shows and links to `/writing/`, and the header gains "Writing".

**Acceptance Scenarios**:

1. **Given** Writing has no published brief or post, **When** the page is built, **Then** neither the
   Writing door nor the header's "Writing" item is shown, and *What's coming* says Writing is on its
   way.
2. **Given** Writing has a published piece, **When** the page is built, **Then** the door shows, says
   what Writing is and links to `/writing/`, and the header shows "Writing".

---

### User Story 4 - A visitor sees what he's building and what's next (Priority: P4)

A visitor who has read the hero scrolls on and finds two short lists: what the owner is building now
and what's coming. They come away knowing he builds with agents himself, and what to come back for.

**Why this priority**: It backs the pitch with present work and gives every audience a reason to
return, but the page works without it.

**Independent Test**: Build the page: both lists show, side by side on a desktop and one after the
other on a phone; every item comes from the approved page text; nothing is linked that isn't public.

**Acceptance Scenarios**:

1. **Given** the lists, **When** a reader reads *What I'm building*, **Then** it names this site (built
   spec-first by AI agents he directs), his software factory (his agentic delivery process) and a
   family-admin app built with it, in progress.
2. **Given** the software factory and the family-admin app aren't public, **When** the page renders,
   **Then** neither is linked; this site's item may link to how it's built only if that page is public.
3. **Given** a "coming" item has happened (Writing opens, the race is run), **When** the page is next
   built, **Then** that item no longer shows as coming.

---

### User Story 5 - Go-live day (Priority: P1, with US1)

On the day the owner chooses, his LinkedIn profile, the public CV and the new home page go live
together. Before that day, nothing on the site links to the unlisted CV.

**Why this priority**: The owner's decision (12 Dec): the three are one launch. Getting the order
wrong would either link an unlisted page or leave recruiters on the old stub.

**Independent Test**: Build the site each way (CV unlisted, CV listed): unlisted, the live home page is
today's stub and no page links to `/cv/`; listed, the new home page is served, the header shows "CV",
the hero's **Read my CV** links to `/cv/`, and spec 004's listed checks pass.

**Acceptance Scenarios**:

1. **Given** the CV is unlisted, **When** the site is built for deployment, **Then** no page links to
   `/cv/` and the new home page isn't served at `/`; it can be seen only in a test-only preview.
2. **Given** the go-live change sets the CV to listed, **When** it is merged and deployed, **Then**
   the new home page is served at `/`, the header shows "CV" and the hero links to `/cv/`, in the
   same deploy.
3. **Given** go-live, **When** the owner's LinkedIn address is in the CV's approved data, **Then** the
   hero links to it; if it isn't yet, the hero shows only **Read my CV** until it is.

---

### Edge Cases

- **After race day**: on the day the panel reads "Race day", then "Result coming soon", in the Running
  section's own words, until the owner changes the focus race. A post-race redesign of the panel is a
  later change, not this spec's.
- **The fundraising page is finished** (the campaign marked finished): the panel shows the final total
  as the Running section does, without Donate, and the figures no longer count towards the stale
  notice (their last read is final).
- **The target is exceeded**: the figures show the real amount and target; the visual progress stops
  at full and never overflows.
- **No published runs, or no fundraising data**: that figure is left out and the panel shows the
  rest; with nothing at all, the panel shows the race and the links only. The build never fails for
  missing running data (Principle IV).
- **Data older than the stale limit when the page is built**: the stale-data notice shows. Between
  builds the page can't notice that it has gone stale; the daily rebuild keeps it honest.
- **The countdown near midnight**: the page counts days for its build day in UK time; the daily
  rebuild just after midnight UTC can leave it one day behind for up to about an hour and twenty
  minutes in summer. Accepted rather than adding a script (owner, 12 Dec: no client script for the
  figures).
- **The latest run** is the newest by date among the published runs; the panel shows its date only,
  never its time of day or place.
- **No photo yet, or not yet approved**: the hero lays out without it; no grey box or broken image.
- **No LinkedIn address**: its link is hidden.
- **Writing not yet live**: the door and the header's "Writing" are hidden (US3).
- **A long name or headline at 320 px**: it wraps; nothing scrolls sideways; the photo shrinks or moves
  above the name rather than squeezing the text.
- **Forced colours or high contrast**: the progress figure and the doors stay distinguishable without
  colour, and every figure is also in words.
- **Scripts off**: the page is complete; nothing on it depends on a script.
- **A section removed in future**: its door and header item go with it, and the home page still builds.

## Requirements *(mandatory)*

### Functional Requirements

**The page**

- **FR-001**: The site MUST serve the new home page at `/`, replacing the stub, in the order: the
  site's header with its top-level navigation, the hero, the doors, the two lists, the footer.
- **FR-002**: The home page MUST be site-level shared plumbing (the site's front door), not a section:
  it owns only its own text and photo, and reads each section's figures and settings through that
  section's published data and settings, never its internals. A missing section or missing data
  removes that door or item; it never breaks the build (Principles IV and VII).
- **FR-003**: The page MUST have a meaningful title, description and share image, each new approved
  text (FR-017), replacing today's description that promises "soon a CV and blog".

**Navigation**

- **FR-004**: The site's header on the home page MUST carry the top-level navigation: "CV" (only
  while the CV is listed), "Running" and "Writing" (only once Writing has a published piece), each
  linking to its section's front page, and fitting a 320 px screen with the menu on one line (it
  doesn't wrap; on a phone the shared header puts the menu on its own line under the site name) and no
  sideways scroll. The header is the one every page has, the site name included (owner, 13 Dec).
- **FR-005**: Each section's own pages keep their own header navigation; the site name links home
  from every page, as today.

**The hero**

- **FR-006**: The hero MUST show the owner's name as the page's only main heading, the CV's approved
  headline, the links of FR-007, then the CV's full approved pitch, the headline and pitch taken from
  the same approved data as the CV page and identical to it word for word; the build MUST fail if
  either isn't approved.
- **FR-007**: Straight under the headline and before the pitch, the hero MUST offer **Read my CV**,
  the visually primary link, to `/cv/`, shown only while the CV is listed, and **LinkedIn**, the
  secondary link, to the address in the CV's approved data, shown only once that address exists.
- **FR-008**: The hero MUST show the owner's photo beside his name only once the owner has approved
  that exact image, recorded with its approval; until then the hero lays out without it. The
  published image MUST carry no metadata beyond what it needs to display (no location, device or
  date), and MUST have a text alternative.

**The doors**

- **FR-009**: The Running door MUST be a live panel built from data already published in the
  repository, with nothing fetched when a visitor views the page and no script for its figures. It
  shows: the days to the focus race (Brighton Marathon, 4 April 2027), counted for the build day in UK
  time in the Running section's countdown words; the amount raised for the charity against the target,
  with the number of supporters, shown visually and in words; the latest published run's date,
  distance and average pace; and one "Last updated" date, the runs' last successful refresh.
- **FR-010**: The panel's figures MUST equal those the Running section shows from the same data on the
  same build, using the site's shared formatting (UK dates, km, minutes per km, pounds).
- **FR-011**: The panel MUST show the site's stale-data notice when, at build time, the runs' last
  successful refresh or an open campaign's last read of its figures is older than the Running
  section's stale limit, and MUST leave out any figure whose data is missing (Principle V).
- **FR-012**: The panel MUST link to `/running/` and, while the campaign is open, to the fundraising
  page the Running section links for donations (once it's finished, the final total shows in Donate's
  place, as on Running), and MUST keep Running's warm colours in light and dark.
- **FR-013**: The Writing door MUST say what Writing is in Writing's own approved words ("Agentic
  Perspectives, a weekly brief on where agentic software engineering is heading", spec 005, approved
  8 Dec), published by the Writing section so the site has one description of it, and link to
  `/writing/`; it MUST be shown only once Writing has a published piece, and the page MUST NOT link to
  `/writing/` before then.

**The lists**

- **FR-014**: *What I'm building* MUST list this site (built spec-first by AI agents he directs), his
  software factory (his agentic delivery process) and a family-admin app built with it, in progress.
  The software factory and the app MUST NOT be linked while they aren't public.
- **FR-015**: *What's coming* MUST list Writing opening with the first weekly brief (until Writing has
  a published piece), Brighton Marathon on 4 April 2027, his first, for Martlets (until race day), and
  later the family-admin app once it's in real use. An item whose event has passed MUST NOT show as
  coming.
- **FR-016**: The family-admin app MUST be named only as "a family-admin app": nothing about the
  owner's family appears on the site, and the build MUST refuse any of the owner's private terms on
  the page, in CI as on the laptop (the list reaches CI as a secret, never committed; owner, 13 Dec).

**Words**

- **FR-017**: Every line on the page other than the CV's headline and pitch (door texts, list items,
  section titles, link labels, the page's title and description, the share image's text, the photo's
  text alternative) is new site text in the owner's voice: it MUST be drafted from `VOICE.md`, invent
  no fact, and be approved by the owner in in-chat question rounds before the change that carries it
  merges (Principle VIII; Principle VI's draft pull request rule). A production build MUST refuse the
  page's text if it isn't recorded as approved.
- **FR-018**: The page MUST NOT say or imply that the owner is looking for work ("open to work",
  "looking for work", "available for work" or the like); the build MUST refuse those phrases on the
  page.
- **FR-019**: The owner's edits during approval MUST be captured in `VOICE.md` (Principle VIII).

**Look and quality**

- **FR-020**: The page MUST use the CV's professional look (its accent colour and fonts) with the
  running panel in Running's warm colours, in light and dark following the visitor's device, and every
  colour pair MUST pass the site's contrast checks (WCAG 2.2 AA).
- **FR-021**: The page MUST be designed for phones first: readable from 320 px with no sideways scroll,
  the lists side by side only where there's room.
- **FR-022**: The page MUST meet WCAG 2.2 AA: landmarks, one main heading, links with clear names
  (two "read more" links never share a name), visible focus, and figures that make sense to a screen
  reader (e.g. "£250 raised of £1,000, from 3 supporters").
- **FR-023**: The page MUST make no third-party request (fonts and the photo are served by the site)
  and MUST add no client script beyond what the site's shared layout already uses.

**Go-live and the other specs**

- **FR-024**: The CV's listed setting (spec 004, `Page.listed`) MUST be the one switch for go-live:
  while it's off, deploy builds serve today's stub at `/` and nothing links to `/cv/`; the new page is
  seen only in a test-only preview; when it's on, the new page is served with its CV links. Spec 004's
  T118 is then the one go-live change: it sets the switch through the career record's export, and its
  "CV" navigation item and home-page link are the ones this spec builds (FR-004, FR-007), not built
  again there.
- **FR-025**: The Writing door replaces spec 005's "one line linking /writing/" on the home page
  (spec 005's FR-002; tasks T086, T088, T089). Whichever merges first, the site MUST end with one
  link to Writing from the home page, not two: if 005's line reaches the stub first, this spec's
  go-live replaces it; if this spec lands first, 005 needs no home-page change, since the door appears
  by itself once a brief is published.

### Key Entities

- **Home page text**: the page's own approved words: title, description, share image text, door
  texts, list titles and items, link labels, the photo's text alternative; approved as one set, with
  one approval record (the date and a hash of the approved words; where it was approved goes in
  `DECISIONS.md`). A list item may carry an end condition (an event after which it no
  longer shows) and, only when public, a link.
- **Photo**: the owner's approved headshot, its text alternative and its approval record.
- **Live panel figures**: derived at build time, never stored: days to the focus race, amount raised,
  target, supporters, the latest run's date, distance and pace, the last-updated date (the runs'
  refresh) and whether either source is stale. Sources: the Running section's published fundraising figures, published runs, its
  races and focus-race settings, and its freshness record.
- **CV facts reused**: the headline, the pitch, the LinkedIn address and the listed setting, from the
  CV's approved data.
- **Writing state**: whether Writing has a published piece, and Writing's approved one-line
  description.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With the CV listed, a recruiter on a phone (320 px to 430 px wide) reaches the CV in one
  tap from the first screen, without scrolling: the hero's **Read my CV** as well as the header's "CV".
- **SC-002**: On a mid-range phone, the page scores at least 90 for performance and 100 for
  accessibility in Lighthouse, and the first screen shows the name and headline within 2.5 seconds on
  a typical mobile connection.
- **SC-003**: On every build, every figure in the running panel matches the value computed from the
  published data for that build day (checked by test against a fixed data set and the real one).
- **SC-004**: The hero's headline and pitch match the CV page's word for word on every build.
- **SC-005**: A planted unapproved line, a planted private term and a planted job-seeking phrase each
  fail the production build, with a message naming them.
- **SC-006**: With the CV unlisted, the built site contains no link to `/cv/` and the stub is served at
  `/`; with it listed, the header and the hero both link to `/cv/` (checked by building each way).
- **SC-007**: The page makes no third-party request, adds no client script beyond the shared layout's
  (FR-023; owner, 13 Dec), and nothing scrolls sideways at any width from 320 px to 1920 px, in light
  and dark.
- **SC-008**: With each data source removed in turn (fundraising, runs, freshness, photo, LinkedIn,
  Writing), the page still builds and shows no empty box or placeholder.
- **SC-009**: In the owner's guided review on a phone and a desktop, he finds the CV, Running, Donate
  and (once live) Writing each in one tap from the page, and approves the page as "inviting, appealing
  and professional" before go-live. Before go-live he reviews it from the PR's screenshots and a local
  preview opened on his phone over his home Wi-Fi (owner, 13 Dec).

## Assumptions

- **Writing's door before Writing is live: hidden** (recommended). The alternative, a door marked
  "coming" without a link, would repeat *What's coming*'s Writing item and leave a dead tile. Until
  Writing is live the Running panel takes the doors' full width.
- **Go-live is one switch, the CV's listed setting** (recommended). The new home page is built and
  reviewed in a test-only preview while the CV is unlisted, and served at `/` only once it's listed,
  so the three go live in one deploy. The alternative, shipping the new page early without CV links,
  would put a CV-less "professional" home page live before the launch the owner wants together.
- **The top-level navigation is on the home page's header**; each section's pages keep their own
  navigation and the site name links home, as today. A site-wide navigation on every page is a later
  change, since a second header line on Running pushed Donate below a phone's first screen (owner,
  6 Nov).
- **The first screen on a phone** (owner, 13 Dec, from the plan's mock-ups, research.md R11): **Read
  my CV** and LinkedIn sit straight under the headline, before the pitch, which puts the hero's button
  on the first screen at every size measured (320 x 568 to 390 x 844, with or without the photo, 230 px
  or more to spare). With the pitch first it missed at 320 x 568.
- **The race date** comes from the Running section's races and focus-race settings (the race named by
  `section.yaml`'s focus race, with its date in `upcoming-races.yaml`); the campaign (`campaigns.yaml`)
  links the fundraising to it. The panel follows the focus race, so it moves on when the owner sets a
  new one.
- **The "updated" date** is the runs' last successful refresh known at build time (the Running
  section's "Last updated"), shown as a date; the deploy build already takes the later of the
  committed and live values. The fundraising figures have their own "updated" line on Running; the
  panel shows only the runs' (owner, 13 Dec), and the stale notice covers both.
- **The page is rebuilt with every data refresh and at least daily**, as the site is today, so the
  figures stay current without a script.
- **The photo arrives by 20 Dec 2026** from the owner (his LinkedIn headshot); it is added in its own
  approved change, and the page doesn't wait for it.
- **The share image** shows the owner's name and headline in the CV's look, without the photo; its
  text is approved with the rest.
- **The LinkedIn address** comes into the CV's approved data through the career record's export, as
  spec 004 planned; the home page reads it from there, so it's entered once.
- **The CV's palette and fonts** are reused rather than redrawn; whether they move into the shared
  design system or are referenced from the CV section is the plan's choice, within the module
  boundaries.
- **No new recurring cost**: the page is static on the existing hosting.
- **Out of scope**: a site-wide navigation on every page, a post-race version of the panel, links to
  the software factory or the family-admin app, and the LinkedIn profile itself (done in the career
  record).
