"""Helpers for tests whose subject is the repository, not the package.

The sdist ships the code, the tests, the prose and the proofs. It does not ship
the website, the npm port or the CI workflow — see
``[tool.hatch.build.targets.sdist]`` in ``pyproject.toml``. A test that reads one
of those trees has nothing to look at inside the archive, so it skips with a
reason that says so instead of failing on a file the archive never claimed to
contain. In a checkout every tree exists, so nothing skips.
"""
from __future__ import annotations

from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def repo_path(relative: str) -> Path:
    """A path in the checkout, or a skip when the sdist does not ship it."""
    path = ROOT / relative
    if not path.exists():
        pytest.skip(f"{relative} is not part of the sdist")
    return path


def repo_text(relative: str) -> str:
    return repo_path(relative).read_text(encoding="utf-8")
