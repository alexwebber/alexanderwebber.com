# 2026-12-27: `/pr-ready` builds each side with its own Astro; the after-merges of #226 to #228

Decision made by the agent within the standing maintenance rule.

**The fault.** `BUILD` in `process/hooks.ts` named the branch's Astro by its absolute path. `/pr-ready`
runs the same command in the base's worktree, which gets its own install when the lockfile changed, so
both sides were built with the branch's Astro and a bump's changes to `dist/` read as "identical". Found
on 23 Dec, when Astro 7.5.3's empty chunk went unseen there and only the race tests caught it.

**The fix.** `scripts/process/astro.ts` runs the Astro that Node finds from the folder it is run in: the
worktree's own install when it has one, otherwise the repo's, as before.

**Proven** on 27 Dec with a throwaway bump to Astro 7.5.3 (not kept; the hold at 7.5.2 stands, since
7.5.3 is still the latest release): the old settings gave 299 identical and nothing changed; the new ones
gave 297 identical, 2 added and 1 removed, among them the empty `maplibre-gl` chunk.

**After-merges**, run on 27 Dec: #226 (Garmin's readings), #227 (MapLibre GL, Wrangler, the Astro hold)
and #228 (local keys). No confirmation boxes, every PR check green, `main`'s Gate and deploy green
([#226](https://github.com/alexwebber/alexanderwebber.com/actions/runs/51972728893),
[#227](https://github.com/alexwebber/alexanderwebber.com/actions/runs/51972759812),
[#228](https://github.com/alexwebber/alexanderwebber.com/actions/runs/52094911066)). `/running/goals/`
shows the new 5k and 10k predictions; `/` and `/running/` answer 200.
