---
name: speckit-house-process-tips-research
description: 'Agent tips for research: reading a platform''s terms first, product-specific API subscriptions, docs that need a real browser, verifying what a form is for before sending the owner to it, trying a test environment''s existing items before calling it broken, shortlists that cover the whole brief, re-testing decisions when a new source arrives, listing sites and a retailer''s whole stock, per-variant specification sheets, a buyer''s own duties, vendors'' end-of-feature notices, publishers that refuse automated reads, fit to the core interaction before reuse, recurring options'' monthly cost, and WebFetch saving long pages to a file; and Claude in Chrome''s javascript_exec limits, a second vendor''s usage groups, framing a fan-out with a floor and exclusions, critics recomputing the sums, pricing a fan-out in tokens, naming each agent''s model. Read before researching a platform, an API, a purchase or a sign-up step for the owner.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-research.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Research

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Read a platform's terms before testing a technical read.** A page's figures could be read
  from its HTML, but the terms ban scripts extracting data from the website, even from your own
  page. Read the terms first, and look for an official route the same day; here it was free and
  better.
- **A platform's general sign-up docs may not apply to its products.** Blackbaud SKY's
  getting-started said "Standard APIs", but JustGiving needs its own "JustGiving APIs"
  subscription, stated only inside a developer guide. Before guiding the owner to a key, find the
  product's own subscription steps.
- **Blackbaud's docs need a real browser.** `developer.blackbaud.com` and the SKY API reference
  return an empty shell to WebFetch and curl. Render them with Playwright's Chromium; the
  reference is at `developer.sky.blackbaud.com/api#api=<id>`. PDFs saved by WebFetch can be read
  with `uv run --with pypdf` when poppler isn't installed.
- **WebFetch summaries can misdescribe a page's purpose.** A summary called a charity's pay-in
  form a fundraiser sign-up form, and the owner was sent to it. Before sending the owner to a form
  or step, fetch the page with a prompt that asks what the form is for and quotes its fields, or
  say it's unverified.
- **Before calling a third-party test environment broken, try something already in it.** A
  sandbox's new pages vanished minutes after creation, but its existing shared test pages worked
  and accepted test payments. The agent gave up after one failed page; the owner found a working
  one.
- **A shortlist covers the whole brief before it's shown:** every category the owner named, and
  the cheapest tier that meets the need. A first table that was nearly all one category, and
  another that started above the cheapest tier, each sent the owner back to ask. Confirm in the
  first question round any requirement the use implies, score each requirement exactly as the
  owner worded it (something they called acceptable isn't a fail), and ask how they read the
  product's reviews before ruling an option in or out on them.
- **When a new kind of source arrives, re-test the decisions made without it.** Live listings
  replaced price guides, and the agent went straight to the leading option's listings; the owner
  had to ask for the others to be compared again.
- **Ask how a choice must feel in use, against what the owner has now,** before narrowing on
  features and price. A day after trying it, an owner dropped the agreed pick as sluggish next to
  what they already had.
- **Reading listing sites through a browser.** Search pages are often rendered in the browser, so
  a plain fetch has no results: navigate and read the DOM. The script tool may refuse output that
  holds a URL query string, and long output is cut, so return short rows. A filter on one
  variant's name can hide its sibling variants: scan the unfiltered pages. Claude in Chrome's
  `javascript_exec` cuts its result at about 1,000 characters and blocks any result holding a
  URL's query string: return compact rows in slices, without `location.href`. A search that needs
  a full postcode gets a public one (a council office), never the owner's.
- **To find what a shortlist is missing, read a retailer's whole stock,** not searches for the
  options already in mind. Retail search pages often carry their listings as JSON inside the
  page, so a small script reads every item under a price in a minute, and the same rows give
  price by age. Use one retailer for the scan and the whole market for the price: one retailer's
  only listing of a rare variant was far above the same item elsewhere, and briefly reversed a
  recommendation. Results sorted by price can mix in sponsored items from other models and above
  the cap: read every page and filter, never stop at the first item over the price. Some sites
  refuse requests after a few dozen pages, so save what's been read. An item's own page may read
  with a plain request even when the site's search needs a browser.
- **Features by variant come from a per-variant specification sheet,** not reviews or launch
  notes: a review's "standard on this version" was an option on the early sheet.
- **A purchase checklist built from the deal's side misses the buyer's own duties.** Keys,
  history and warranty were covered, but a legal duty that falls on the new owner wasn't. Check
  the official government guidance for what the buyer must do, not only what to ask the seller.
- **A vendor's own help page can carry a dated end-of-feature notice** that third-party how-to
  guides miss. Read it before recommending a set-up built on a free workaround.
- **Some publishers refuse automated reads** (a login redirect, a cookie gate: Nature and PubMed
  did). Take a paper's figures from search results or a repository copy, and say the full text
  wasn't read.
- **Weigh fit to the product's core interaction first, reuse second.** A plan's framework
  comparison recommended the factory's usual stack mainly because its building blocks could be
  reused. Asked for the no-compromises view, the agent found that a chat-first app's one
  interactive screen fitted another framework better, and the owner picked it. Compare on how
  well each option serves the main thing people do, then give reuse as days saved, not as a
  reason.
- **Show each recurring option's monthly cost before the owner picks.** An owner approved an
  automated three-model eval matrix and shadow sampling, then reversed both one round later once
  shown their cost ($20–40 a month while building, for a product that might only ever serve one
  family). At that scale an experiment can't pay for itself. Put the monthly figure beside every
  observability, eval or experiment option, and default to running it by hand with a hard
  spending cap until usage grows.
- **WebFetch can save a long docs page (52 KB, 97 KB) to a file instead of answering the
  prompt.** Grep the saved file for the rows needed (alexanderwebber.com).
- **Before counting a second vendor's plan as capacity for a model you already use, read its
  usage panel,** not only its pricing page. One plan offered the same Claude model, but in a
  separate group with small limits of its own: one session used half that group's week. The
  plan's real capacity is its own models; the others are a reserve for a short task.
- **Frame a costly fan-out with a floor and exclusions.** Before research agents rank options
  against a goal, the frame round asks two questions beside the measures: the smallest result
  that would make an option worth pursuing, and what is ruled out even if it scored best. Without
  them, a fan-out can rank first what the owner would never pick, or keep survivors all below a
  bar nobody stated. Asked up front, one cheap pass estimating each area's best plausible result
  rules most options out before the full research and critics run.
- **A critic recomputes the figures the verdict rests on.** Name them in its brief, and have it
  recompute each from the source, the researcher's own sums and assumptions above all: is the
  measure circular, is the figure read as the source gives it, how many of the counted cases are
  independent? In one round half the critics overturned their page's proposal on its own
  arithmetic: a metric that was zero by construction, an effect misread tenfold from its source,
  and a sample counted several times over. A critic told only to "check the figures" confirms the
  links and misses these.
- **Price a fan-out in tokens before it starts.** Count about 200k tokens for each web researcher
  and 100k for each critic, multiply by the agents, and say the figure. A guess of "about a fifth
  of the window" for twelve agents came to well over a million tokens and nearly exhausted the
  window, which is shared with every other session running at the time.
- **Name the model on every research and critic agent.** One left unnamed inherits the main
  session's model: in one fan-out the critics inherited a costlier main session's, and the run
  used a large share of the plan's allowance. Research and critic agents run on Opus unless
  the owner asks for more; a main session on a costlier model says what the fan-out will cost
  before it starts, and a session that only orchestrates one is started on Opus.