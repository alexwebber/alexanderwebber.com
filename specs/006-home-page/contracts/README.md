# Contracts: Home Page

What the home page promises to visitors, to the owner and to the sections it reads. Each file is checked by the
tests named in it ([quickstart.md](../quickstart.md) runs them).

| File | What it fixes |
|---|---|
| [routes.md](routes.md) | `/` and `/og/site.png` each way of the go-live switch, the page's order and markup, and the test-only previews |
| [home-text.md](home-text.md) | `data/home/page.yaml`: its schema, its approval and how the build refuses it |
| [section-entries.md](section-entries.md) | What the CV, Running and Writing each publish for the home page, and the boundary rule that holds the home page to it |
| [guards.md](guards.md) | The build's refusals: unapproved text, job-seeking phrases, private terms (with the `PRIVATE_TERMS` secret), links to unpublished pages |
