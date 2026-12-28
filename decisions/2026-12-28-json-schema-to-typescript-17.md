# 2026-12-28: json-schema-to-typescript 17.0.2

Decision made by the agent within the standing maintenance rule (adopt core framework and key library
updates; hold only with a recorded reason).

- **16.0.0 → 17.0.2.** It generates the types the site's code is checked against, at build time only.
- **What changes in the generated types** (not committed, compared before and after): a shared
  definition keeps its name where it is used (`Line`, `Id`, `ApprovedOn`) instead of being written out,
  a description beside a `$ref` moves to the property, and the CV downloads' `X & X` is written once.
  No field is lost. `Goal` in `owner-goals.ts` is longer: each kind now also carries the fields its
  parent requires.
- **Nothing in our schemas or code had to change.** `astro check` has 0 errors and the 2,274 unit tests
  pass.
- **It needs Node.js 22.19**, below the site's own minimum (22.23.4).
- **Version 18 is close** (18.0.0-rc.4 on 28 Dec). It renames clashing types and stops installing
  Prettier. Take it as its own PR once it is final.
