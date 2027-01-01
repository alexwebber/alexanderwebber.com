"""A run whose type is corrected in intervals.icu is unpublished on the next refresh (FR-008,
FR-009), and an activity that was never a run is never archived."""

import io
from datetime import UTC, date, datetime

import pytest

from awingest.archive.local import LocalArchive
from awingest.fetch import run_fetch
from awingest.logging import Logger
from awingest.process.pipeline import run_process

NOW = datetime(2026, 10, 17, 11, 0, tzinfo=UTC)
LATER = datetime(2026, 10, 17, 13, 0, tzinfo=UTC)
RUN = "i90000001"
WINDOW = {"reimport_from": date(2026, 10, 3), "reimport_to": date(2026, 10, 17)}


def log() -> Logger:
    return Logger("test", stream=io.StringIO())


@pytest.fixture
def archive(tmp_path) -> LocalArchive:
    return LocalArchive(tmp_path / "archive")


@pytest.fixture
def refresh(provider, archive, repo):
    """Fetch, then process; returns the fetch's activity counts and the published runs."""

    def go(now=LATER, **options):
        fetch = run_fetch(provider, archive, log=log(), now=now, **options)
        assert fetch.outcome == "ok"
        assert run_process(provider, archive, repo_root=repo, log=log(), now=now).outcome == "ok"
        published = (repo / "data/running/published").glob("runs/*/*.json")
        return fetch.activities, sorted(p.name for p in published)

    return go


def retype(api, kind):
    next(r for r in api.rows if r["id"] == RUN)["type"] = kind


@pytest.mark.parametrize("options", [{}, WINDOW, WINDOW | {"missing_only": True}])
def test_a_run_corrected_to_a_walk_is_unpublished(refresh, api, options):
    _, published = refresh(NOW)
    assert len(published) == 1
    retype(api, "Walk")
    counts, published = refresh(**options)
    assert (counts.listed, counts.fetched) == (1, 1)
    assert published == []


def test_a_corrected_run_is_fetched_once_and_can_be_corrected_back(refresh, api):
    _, first = refresh(NOW)
    retype(api, "Walk")
    refresh()
    counts, published = refresh()
    assert (counts.unchanged, counts.fetched, published) == (1, 0, [])
    retype(api, "Run")
    _, published = refresh()
    assert published == first  # the same public ID


@pytest.mark.parametrize("options", [{}, WINDOW])
def test_an_activity_that_was_never_a_run_is_not_archived(refresh, api, archive, options):
    retype(api, "Walk")
    counts, published = refresh(NOW, **options)
    assert (counts.listed, counts.fetched, published) == (0, 0, [])
    assert list(archive.list("raw/intervals/activities/")) == []
    assert not [p for p in api.paths() if p.startswith("/activity/")]


@pytest.mark.parametrize("kind", [None, ""])
def test_a_run_whose_row_loses_its_type_stays_published(refresh, api, kind):
    _, first = refresh(NOW)
    retype(api, kind)
    assert refresh()[1] == first
