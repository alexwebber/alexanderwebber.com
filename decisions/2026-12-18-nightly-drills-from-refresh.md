# 2026-12-18: The nightly drills start from Refresh's daily catch-all, not `schedule`

**Decision** (the agent, within its remit; the PR lists it as an assumption for the owner's review):
`tests.yml` drops its `schedule` (03:30 UTC, from #208). Refresh's 00:17 UTC daily catch-all gains a
last job, `drills`, that runs `gh workflow run tests.yml --ref main` with `actions: write` and nothing
else, after its own commit and deploy, whatever their outcome.

**Why:** the first scheduled night, 18 Dec, never ran: at 09:14 UTC no scheduled Tests run existed.
GitHub's `schedule` drops slots, as this repo has already seen (Refresh's 6-hourly backup missed 3 of
its 9 slots from 16 to 18 Dec, and the rest ran up to 5½ hours late), which is why the Worker's
Cloudflare cron dispatches Refresh. The house tip says `schedule` is unreliable for freshness; #208
didn't apply it to a nightly check. The catch-all is dispatched by the Worker, so the drills are now
as reliable as the daily deploy, and no missing night is silent: if the Worker's dispatches stop,
Refresh's guard raises `refresh-trigger-failing`, and a failed dispatch turns Refresh red, which
`/session-start` flags.

**Why `GITHUB_TOKEN` is enough:** GitHub's docs: "workflow_dispatch and repository_dispatch events
always create workflow runs", unlike the token's other events
([GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token), read 18 Dec).
The docs page names no scope for it. The REST endpoint asks fine-grained tokens for Actions: write, as
the Worker's token holds, so the job asks for `actions: write`. The first catch-all after the merge
proves it: its `drills` job green, and a Tests run on `main` started by `workflow_dispatch` minutes later.

**Left as it was:** a night whose 00:17 run doesn't happen (replaced in the queue by a later run)
skips the drills, as it skips the daily deploy. A hand-started Tests run still runs the drills only.
