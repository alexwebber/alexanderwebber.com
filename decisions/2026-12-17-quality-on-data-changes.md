# 2026-12-17: Lighthouse on PRs that change the home page's, the CV's or Writing's data

**What:** the Quality workflow's PR path filter adds `data/home/**`, `data/cv/**` and
`data/writing/**` to `src/`, `public/` and `data/running/owner/`. Its Lighthouse budget already
measures `/`, `/cv/` and the Writing pages, so a PR that changes only their data now gets the same
non-blocking check as a code PR.

**Why:** a content PR (005's T091, Writing's first brief) was due to run Lighthouse on the laptop
because CI skipped it. The house testing tips (0.26.0) say a suite runs on the laptop only for what
CI can't run, and a path filter covers the data the pages are built from. Decided by the agent
within its remit, as part of the throughput changes (#208 and this PR).
