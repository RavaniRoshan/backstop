"""The marketing site's own assets: the brand marks it draws.

The site fetches nothing at runtime, so every mark it draws has to be in the
repository. An asset that is referenced but not committed renders a hole, and
a hole in a logo strip is the kind of thing that ships.

The site used to live in ``site/`` with a ``logos/<slug>.svg`` convention. It
now lives in ``web/apps/site`` and serves its marks from ``public/`` by root
path (``/mark.svg``, ``/icon.svg``), so the check follows the file that is
actually drawn rather than a directory layout that no longer exists.
"""
from __future__ import annotations

import re
from pathlib import Path

import pytest

SITE = Path(__file__).resolve().parents[1] / "web" / "apps" / "site"
SRC = SITE / "src"
PUBLIC = SITE / "public"

#: The site is a repository tree, not part of the sdist; there is nothing to
#: inspect inside the archive.
pytestmark = pytest.mark.skipif(
    not SITE.is_dir(), reason="the web workspace is not part of the sdist"
)

#: A root-relative reference to an asset the site ships: ``src="/x.svg"``,
#: ``href='/x.png'``, or a JSON value such as ``"dark": "/mark.svg"``.
_REFERENCE = re.compile(
    r"""["'\(]\s*(?P<path>/(?:[A-Za-z0-9._-]+/)*[A-Za-z0-9._-]+\.(?:svg|png|webp|avif|ico|jpg|jpeg|gif))"""
)
_SOURCES = ("*.astro", "*.ts", "*.tsx", "*.js", "*.mjs", "*.json")


def _referenced() -> dict[str, Path]:
    """Every root-relative asset reference, mapped to the file it names."""
    referenced: dict[str, Path] = {}
    for pattern in _SOURCES:
        for source in SRC.rglob(pattern):
            if "node_modules" in source.parts or "dist" in source.parts:
                continue
            text = source.read_text(encoding="utf-8")
            for match in _REFERENCE.finditer(text):
                path = match.group("path")
                referenced[path] = source
    return referenced


def test_every_referenced_asset_is_committed():
    """Every asset the site draws has to be in the repository."""
    referenced = _referenced()
    assert referenced, "the site references no local assets at all"
    missing = sorted(
        path for path in referenced if not (PUBLIC / path.lstrip("/")).is_file()
    )
    assert not missing, f"the site draws assets that are not in the repository: {missing}"


def test_every_committed_mark_is_a_real_svg():
    marks = sorted(PUBLIC.glob("*.svg"))
    assert marks, "the site has no brand marks committed"
    for svg in marks:
        text = svg.read_text(encoding="utf-8")
        assert text.lstrip().startswith("<svg"), f"{svg.name} is not an SVG"
        assert "viewBox" in text, f"{svg.name} has no viewBox"
        assert len(text) > 120, f"{svg.name} is suspiciously small"
