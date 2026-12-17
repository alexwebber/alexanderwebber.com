# Feature Specification: Site Navigation

**Feature Branch**: `007-site-navigation`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "One header on every page, with the site's menu (CV, Running, and Writing once
it's live), the visitor's section marked; Running's seven links leave the header and become a row of page
tabs under each Running page's title, so there is one header and page tabs, never two levels of header
links." (The owner's concern at spec 006's go-live review on 17 Dec 2026, his pick of option A from three,
and his three answers after seeing a mock-up on the real pages, all on 17 Dec, in `DECISIONS.md`.)

## Overview

**The problem** (the owner, at spec 006's go-live review, 17 Dec): "the CV and Running header links on the
home page disappear once you click through to the CV and the Running site ... the Running site obviously has
its own header links and 2 levels of header links would be unsightly as well."

**Today.** Every page shares one header holding the owner's name, which links home, and whatever menu the page
puts beside it:

- the home page puts the site's menu there, named "Site": CV (while the CV is listed), Running, and Writing
  (while Writing is live);
- every Running page puts Running's own menu there instead: Overview, Story, Goals, Training, Races, Health,
  Fundraising. On a phone it is one line that swipes sideways, starting scrolled so the current page's
  link shows;
- the CV page and the "page not found" page put no menu there at all;
- Writing (spec 005, built but not yet live) puts its own two links there: the list of everything published
  and the strand's introduction.

So a visitor who leaves the home page loses the way to the site's other sections, short of going back home
through the name.

**This feature.** One site header on every page: the owner's name on the left, linking home, and the site's
menu on the right, the same on every page, with the section the visitor is in marked. A section's own pages
are reached from inside the page: on Running, its areas become a row of page tabs under each page's title.
There is one header, never two levels of header links.

**Nothing else changes.** No page's content, data or approved text changes; the only labels are the menu
labels already in use (CV, Running, Writing, and Running's seven area names). Each page keeps its own look:
Running's warm theme and the CV's professional theme still style the header on their pages.

## Clarifications

### Session 2026-12-17 (owner decisions)

- Q: How should the site's sections stay reachable from every page without two levels of header links? →
  A: **Option A, "one header and page tabs"** (from three). The same header on every page with the site's
  menu, the current section marked; on Running pages, its links become a tab row inside the page under its
  title. Not chosen: **B**, a section switcher in the site name ("Alexander Webber / Running", the other
  sections a tap further), and **C**, a Menu button holding every link (everything hidden, worse for a
  recruiter skimming on a desktop).
- Q: Having seen the mock-up on the real pages (phone at 360 and 320 px, desktop at 1280 px), spec it as
  shown? → A: **Yes, spec it as shown.** Every page (home, CV, every Running page, "page not found", and
  Writing once it is live) has the same site header: his name, linking home, on the left; the site menu on
  the right with CV (only while the CV is listed), Running, and Writing (only while Writing is live). The
  section the visitor is in is marked (CV on the CV page, Running on every Running page); on the home page
  nothing is marked. On a phone the name and the menu share one line.
- Q: Where does Running's tab row sit? → A: **Under the page title**: on every Running page, after the page
  heading and its Garmin source line, before "Last updated". The current page's tab is marked; on a page
  below an area (a run under Training, a race under Races, a story chapter under Story) that area's tab is
  marked, as the current menu does. On a phone the row is one line that swipes sideways, starting scrolled
  so the current tab is visible, as today's menu does. They are links to pages, so they are announced as
  navigation with the current page indicated, not as tabs that switch panels. Running's menu leaves the site
  header entirely.
- Q: What happens on very narrow phones once Writing adds a third link? → A: **The menu drops to its own
  line under the name on those phones only**, when the name and the menu don't fit on one line (Writing's
  third link at 320 px). The existing constraint stands: the Running landing page's Donate button stays
  within a 360 x 780 first screen (owner, 2026-11-06), and the 320 x 780 case is checked too.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A recruiter moves between the CV and the rest of the site (Priority: P1)

A recruiter reads the CV on their phone, then wonders what else the owner does. The header at the top of the
CV shows his name and the site's menu, with "CV" marked as where they are. One tap on "Running" takes them
there; one tap on the name takes them home. From any Running page, "CV" is one tap away in the same place.

**Why this priority**: This is the owner's concern from the go-live review. On its own, the same header on
every page fixes it: every section is one tap from every page.

**Independent Test**: Open the home page, the CV, a Running page of each kind and the "page not found" page at
320 px, 360 px and 1280 px wide: each shows the same site header with the name and the menu; from each, CV and
Running are one tap away; the menu marks CV on the CV page, Running on every Running page, nothing on the home
page.

**Acceptance Scenarios**:

1. **Given** any page of the site, **When** it loads, **Then** it has exactly one site header: the owner's
   name, linking home, and the site's menu with CV (while the CV is listed), Running, and Writing (while
   Writing is live), in that order.
2. **Given** the CV page, **When** it loads, **Then** "CV" is marked in the menu as the current page, for
   sighted readers and for assistive technology.
3. **Given** any Running page (the landing page, an area's page, a run, a race, a story chapter), **When** it
   loads, **Then** "Running" is marked in the menu as the section the visitor is in.
4. **Given** the home page or the "page not found" page, **When** it loads, **Then** nothing in the menu is
   marked.
5. **Given** a phone 320 px wide and the menu's two links (CV, Running), **When** any page loads, **Then** the
   name and the menu share one line, in Running's theme and in the CV's theme, and nothing scrolls sideways.
6. **Given** a desktop, **When** any page loads, **Then** the name sits on the left and the menu on the
   right of one line.

---

### User Story 2 - A supporter finds their way around Running (Priority: P1)

A friend opens the Running landing page on a phone. Under the page's title they see a row of tabs (Overview,
Story, Goals, Training, Races, Health, Fundraising), with Overview marked. They swipe the row to find
Fundraising, tap it, and land on Fundraising with its tab marked and in view. From a run's page, the Training
tab is marked. The Donate button on the landing page is still on the first screen.

**Why this priority**: Running's own links move out of the header, so they must stay as easy to reach as
today, and the landing page's first screen must keep Donate (owner, 6 Nov). Without this story, US1 would
leave Running's areas unreachable.

**Independent Test**: Open every kind of Running page at 320, 360 and 1280 px: there is one row of Running's
area links under the page's title and source line and before "Last updated"; the right tab is marked; on a
phone the row is one line with the marked tab in view; at 360 x 780 and 320 x 780 the landing page's Donate
is within the first screen.

**Acceptance Scenarios**:

1. **Given** any Running page, **When** it loads, **Then** Running's area links (Overview, Story, Goals,
   Training, Races, Health, Fundraising, from the section's own list of areas, as today) show as one row of
   page tabs inside the page, after the page heading and its Garmin source line and before "Last updated",
   and nowhere in the site header.
2. **Given** an area's own page, **When** it loads, **Then** that area's tab is marked as the current page.
3. **Given** a page below an area (a run under Training, a race under Races, a story chapter under Story),
   **When** it loads, **Then** that area's tab is marked as the current location.
4. **Given** a phone, **When** a Running page loads, **Then** the tab row is one line that swipes sideways on
   its own (the page never scrolls sideways), shows that there is more to swipe to, and starts scrolled so
   the marked tab is visible.
5. **Given** a screen reader, **When** a reader reaches the tab row, **Then** it is announced as navigation
   named for Running, distinct from the site's menu, with the current page indicated, and each tab as an
   ordinary link to a page (not as tabs that switch panels).
6. **Given** a phone at 360 x 780 or 320 x 780 and an open campaign, **When** the Running landing page loads,
   **Then** its Donate button is within the first screen without scrolling, with or without Writing's link
   in the menu.
7. **Given** a desktop, **When** a Running page loads, **Then** the tab row shows all seven tabs without
   swiping.

---

### User Story 3 - Writing joins the same header (Priority: P2)

When Writing goes live, its link appears in the site's menu on every page, and on Writing's own pages
"Writing" is marked. Writing's own two links (its list and its strand's introduction) sit inside the page,
not in the header. On the smallest phones, where the name and three links don't fit on one line, the menu
moves to its own line under the name.

**Why this priority**: Writing isn't live yet and is built on another workstream's branches; this story only
matters once it is, but the header must be ready for a third link.

**Independent Test**: Build the site with Writing live (a preview with one published piece): every page's menu
shows CV, Running and Writing; Writing's pages mark "Writing" and carry their own links inside the page, not
in the header; at 320 px the menu sits on its own line under the name with all three links visible without
swiping; at widths where the name and the three links fit, they share one line.

**Acceptance Scenarios**:

1. **Given** Writing is live, **When** any page loads, **Then** the menu shows "Writing" after "Running",
   linking to Writing's front page.
2. **Given** Writing isn't live, **When** any page loads, **Then** no page's menu links to Writing.
3. **Given** a Writing page, **When** it loads, **Then** "Writing" is marked in the menu as the section the
   visitor is in, and Writing's own navigation, if it has any, is inside the page as Running's is, never in
   the site header.
4. **Given** a phone too narrow for the name and three links on one line (320 px), **When** a page loads,
   **Then** the menu sits on its own line under the name, all its links visible without swiping; at widths
   where they fit, the name and the menu share one line.
5. **Given** Writing is live, **When** the Running landing page loads at 360 x 780 or 320 x 780, **Then**
   Donate is still within the first screen (US2's scenario 6).

---

### Edge Cases

- **The CV unlisted** (as before spec 006's go-live, or if it is ever unlisted again): "CV" leaves every page's
  menu and no page links to the CV; the menu then holds Running (and Writing, once live).
- **Only one link in the menu** (CV unlisted, Writing not live): the menu still shows, holding Running.
- **The Running landing page in the site menu and the Overview tab** both lead to the same page: on that page
  both show as current, the menu's "Running" as the section and Overview as the page.
- **The stub home page** (served at `/` only while the CV is unlisted) has the same site header, nothing
  marked.
- **Test-only previews** (pages built only in preview builds, such as race pages before Brighton) have the
  same header and, on Running pages, the same tab row.
- **A Running page with no Garmin source line or no "Last updated"** (the journey story): the tab row sits
  straight after the heading.
- **The story chapter list** on the story's page is the story's own navigation and stays as it is; the tab row
  is above it.
- **A new Running area** added to the section's list of areas appears in the tab row by itself, as it does in
  the menu today; one removed leaves it.
- **Scripts off**: every link works and the marks are correct; the tab row starts at its beginning instead of
  at the marked tab.
- **Keyboard**: moving focus to a tab off the screen's edge scrolls it into view; focus is always visible.
- **Forced colours or high contrast**: the current marks stay visible without colour.
- **A very long page title** wraps above the tab row; the tab row itself never wraps on a phone.
- **Printing the CV**: the printed CV doesn't gain the menu (assumption below).
- **Light and dark**: the header and tab row follow the visitor's device in each page's theme, and pass the
  site's contrast checks in both.

## Requirements *(mandatory)*

### Functional Requirements

**The site header**

- **FR-001**: Every page of the site (the home page, the stub home page, the CV, every Running page, the "page
  not found" page, every Writing page once Writing is live, and pages built only in test previews) MUST have
  exactly one site header, holding the owner's name, linking home, and the site's menu.
- **FR-002**: The site's menu MUST hold, in this order: "CV", linking to the CV, only while the CV is listed;
  "Running", linking to Running's landing page; "Writing", linking to Writing's front page, only while
  Writing is live (has a published piece). It MUST be the same on every page, built from the same settings
  the home page's menu uses today, so a section's link appears or goes everywhere at once.
- **FR-003**: The menu MUST mark the section the visitor is in, visibly and for assistive technology: "CV" on
  the CV page, "Running" on every page under Running, "Writing" on every page under Writing. On the home page
  and the "page not found" page nothing is marked. A link to the very page being viewed is marked as the
  current page.
- **FR-004**: The menu MUST be a navigation region with a name that tells it apart from any section
  navigation on the same page.
- **FR-005**: On a desktop the name MUST be on the left and the menu on the right of one line. On a phone the
  name and the menu MUST share one line whenever they fit; only where they don't (Writing's third link at
  320 px) MUST the menu move to its own line under the name. The menu MUST never need swiping and MUST never
  make the page scroll sideways.
- **FR-006**: The site header MUST NOT carry a section's navigation: Running's menu leaves it entirely, and so
  does Writing's (FR-012). There is one header, never two levels of header links.
- **FR-007**: Each page's theme MUST style its header: Running's warm theme on Running pages, the CV's
  professional theme on the CV and the home page, the site's default elsewhere; in light and dark, passing the
  site's contrast checks (WCAG 2.2 AA).
- **FR-008**: The site header MUST add no client script to any page (Writing's pages carry none, spec 005), and
  MUST make no third-party request.

**Running's page tabs**

- **FR-009**: Every Running page MUST show Running's areas (Overview, Story, Goals, Training, Races, Health,
  Fundraising, from the section's own list of areas, as today) as one row of page tabs inside the page,
  after the page heading and its Garmin source line, before "Last updated". There MUST be exactly one such
  row per page.
- **FR-010**: The row MUST mark the current page's tab, or, on a page below an area (a run or a year's
  training under Training, a race under Races, a story chapter under Story), that area's tab, as the current
  menu does today; visibly and for assistive technology. It MUST be announced as navigation named for Running, with the current page
  indicated, and its items as ordinary links to pages, not as tabs that switch panels within one page.
- **FR-011**: On a phone the row MUST be one line that swipes sideways on its own, showing there is more to
  swipe to, starting scrolled so the marked tab is visible (where scripts run; otherwise at its start), as
  today's menu does; the page itself MUST NOT scroll sideways. On a desktop all tabs MUST show without
  swiping. Every tab MUST meet the minimum target size (WCAG 2.2, 24 x 24 px) and show visible focus.

**Writing**

- **FR-012**: Once Writing is live, Writing's pages MUST follow FR-001 to FR-006: the site header with
  "Writing" marked, and Writing's own navigation (today two links, its list and its strand's introduction)
  inside the page in the same way as Running's tab row, never in the site header, with no client script on a
  Writing page (spec 005's FR-006).

**The first screen and the rest of each page**

- **FR-013**: On the Running landing page, with an open campaign, the Donate button MUST be within the first
  screen at 360 x 780 (owner, 2026-11-06) and at 320 x 780, with the menu's two links and with three.
- **FR-014**: The CV page and the home page MUST keep their look apart from the header's menu, and no page's
  content, data or approved text may change. The Running landing page's "More about Alex's running" link
  cards stay as they are.
- **FR-015**: Every page MUST meet WCAG 2.2 AA after the change: landmarks (one banner holding the site
  header), every navigation region named and its name distinct from the others on the page (the site's menu,
  the section's tab row, and the in-page navigations that stay as they are: the story's chapters, the
  landing page's link cards, Training's year links, the CV's timeline trail, Writing's brief links), visible
  focus, and the current marks perceivable without colour.

### Key Entities

- **Site menu**: the site's sections in order (CV, Running, Writing), each with its label, its front page and
  whether it shows (CV: while listed; Writing: while live; Running: always). One definition used on every
  page.
- **Section navigation**: a section's own pages (Running: its list of areas, as today; Writing: its list and
  strand introduction), shown inside the section's pages, never in the site header.
- **Current location**: for each page, the section it belongs to (marked in the site menu) and, within
  Running or Writing, the page or area it belongs to (marked in the section navigation).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From every page type (home, CV, each kind of Running page, "page not found", and Writing's pages
  in a preview with Writing live), CV and Running are each reachable in one tap (checked by following the
  menu's links from each page type, CV listed).
- **SC-002**: Every page has exactly one site header and at most one row of a section's page tabs (in-page
  navigations such as the story's chapters don't count); no page has a section's links in its site header
  (checked on every built page).
- **SC-003**: On every page type, assistive technology reports the current section in the site menu and, on
  Running pages, the current page or area in the tab row, matching FR-003 and FR-010 (checked on every page
  type, including a run, a race and a story chapter).
- **SC-004**: At every width from 320 px to 1920 px, in light and dark, no page scrolls sideways.
- **SC-005**: At 320 px with the menu's two links, the name and the menu share one line on the CV page and on
  every Running page; with three links, the menu is on its own line at 320 px and every link is visible
  without swiping (checked by screenshot and by measurement).
- **SC-006**: On the Running landing page with an open campaign, Donate is within the first screen at
  360 x 780 and at 320 x 780, with two menu links and with three.
- **SC-007**: On a phone, the tab row of every Running area's page and of a run, a race and a story chapter
  starts with its marked tab fully in view.
- **SC-008**: Automated accessibility checks pass with no violations on every page type, in light and dark.
- **SC-009**: Apart from the header and Running's tab row, screenshots of the home page and the CV page match
  today's, and every page's text and figures match today's.
- **SC-010**: In the owner's guided review on a phone and a desktop, he moves between the home page, the CV
  and Running's areas without going back to the home page, and approves the header and the tab row as "one
  header and page tabs", not two levels of header links, before the change merges.

## Assumptions

- **This spec supersedes spec 006's navigation lines**: its FR-005 ("each section's own pages keep their own
  header navigation") and its *Assumptions* entry that left a site-wide navigation out of scope. Spec 006's
  FR-004 (the menu's items and when each shows) carries over unchanged as this spec's FR-002, now on every
  page.
- **Writing is a dependency and a coordination point.** Spec 005's Writing pages are built on another
  workstream's open branches and aren't live; they put their own navigation in the site header today. The two
  changes touch the same shared header and menu. Whichever merges first, the site ends with FR-012 true: if
  this spec lands first, Writing's branches place their navigation inside the page when they next update from
  `main`; if Writing lands first, this spec's change moves it. Either way the Writing workstream is told
  before this spec's plan is merged.
- **The menu's labels are the ones in use** ("CV", "Running", "Writing", and Running's seven area names), so
  there is no new text to approve (Principle VIII). The menu's accessible name and the tab row's are
  descriptive labels for assistive technology, chosen in the plan as today's are ("Site", "Running").
- **The BACKLOG item "The Running menu wraps on a phone" is resolved** by the tab row being one line that
  swipes sideways on a phone; with the menu out of the header, the landing page's Donate has more room than
  the 3 px it had (FR-013).
- **The 320 x 780 check is new**; today only 360 x 780 is guarded. If, with Writing live, the menu's own line
  at 320 px would push Donate out of the first screen, the plan finds the room in the header's and tab row's
  spacing; it doesn't change the landing page's content (FR-014).
- **The mock-up** the owner approved on 17 Dec (on the real pages at 360, 320 and 1280 px) shows what he saw;
  it was throwaway and isn't the design. The plan designs the change.
- **Printing**: the printed CV doesn't gain the site menu, since links are no use on paper; the CV's print and
  its PDF downloads are otherwise unchanged.
- **The "page not found" page** keeps its own links back to the home page and Running in its text; the menu
  adds to them.
- **Out of scope**: the Running landing page's "More about Alex's running" link cards; the story's chapter
  list; any change to a page's content, data or text; a search, a footer menu or a Menu button; Writing's
  section itself (spec 005).
- **No new recurring cost**: the site stays static on the existing hosting.
