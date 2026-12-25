"""The blog: drafts stay private, and the homepage never carries whole articles."""

from __future__ import annotations

import jsonschema
import pytest
from rest_framework.test import APIClient

from portfolio.models import Post, SiteSettings
from portfolio.resume_schema import RESUME_SCHEMA

pytestmark = pytest.mark.django_db


def make_post(title: str = "Hello", **fields: object) -> Post:
    return Post.objects.create(title=title, summary="s", **{"body": "word " * 440, **fields})


def test_a_post_can_be_read_by_its_slug(api: APIClient) -> None:
    make_post("Why BLEU misled us")
    body = api.get("/api/v1/posts/why-bleu-misled-us/").json()
    assert body["title"] == "Why BLEU misled us"
    assert body["reading_minutes"] == 2


def test_a_draft_is_invisible_everywhere(api: APIClient) -> None:
    make_post("Secret draft", is_published=False)
    assert api.get("/api/v1/posts/secret-draft/").status_code == 404
    assert api.get("/api/v1/posts/").json()["results"] == []
    assert api.get("/api/v1/portfolio/").json()["posts"] == []


def test_the_homepage_lists_newest_first_without_bodies(api: APIClient) -> None:
    make_post("Old", published_on="2024-01-01")
    make_post("New", published_on="2025-01-01")
    posts = api.get("/api/v1/portfolio/").json()["posts"]
    assert [post["title"] for post in posts] == ["New", "Old"]
    assert "body" not in posts[0]


def test_two_posts_with_one_title_get_different_addresses() -> None:
    assert make_post("Same").slug != make_post("Same").slug


def test_blog_is_a_known_section() -> None:
    assert "blog" in SiteSettings.load().enabled_section_keys()


def test_a_new_payload_shape_is_never_answered_with_304(
    api: APIClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    make_post()
    old = api.get("/api/v1/portfolio/")["ETag"]
    monkeypatch.setattr("portfolio.views.PAYLOAD_VERSION", 99)
    assert api.get("/api/v1/portfolio/", HTTP_IF_NONE_MATCH=old).status_code == 200


def test_import_refuses_a_post_without_a_date() -> None:
    post = {"title": "t", "summary": "s", "body": "b", "published_on": None}
    with pytest.raises(jsonschema.ValidationError):
        jsonschema.validate({"posts": [post]}, RESUME_SCHEMA)
