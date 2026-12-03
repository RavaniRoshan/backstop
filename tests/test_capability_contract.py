"""The capability contract must agree with the workflow that proves it.

``backstop.capabilities`` is the one place that states what is tested: the
Python versions, the SDK pins, the extras with CI execution, and whether the
TypeScript package's own test runs. Every document that restates those facts
is downstream of it.

A contract that drifts from CI is worse than no contract, because it is a
claim with a badge. This test reads ``.github/workflows/ci.yml`` as text —
deliberately, so it needs no YAML dependency the test extra does not install —
and fails when the two disagree.
"""
from __future__ import annotations

import re
from pathlib import Path

import pytest

from backstop import capabilities
from backstop.extract import declared_output_tokens

WORKFLOW = (
    Path(__file__).resolve().parents[1] / ".github" / "workflows" / "ci.yml"
)


def _workflow() -> str:
    return WORKFLOW.read_text(encoding="utf-8")


def _quoted_list(text: str, key: str) -> set[str]:
    match = re.search(rf"{re.escape(key)}:\s*\[([^\]]*)\]", text)
    assert match, f"ci.yml has no {key} list"
    return set(re.findall(r'"([^"]+)"', match.group(1)))


def test_the_python_matrix_matches_the_contract() -> None:
    matrix = _quoted_list(_workflow(), "python-version")
    assert matrix == set(capabilities.TESTED_PYTHON)


def test_the_sdk_pins_match_the_contract() -> None:
    text = _workflow()
    openai_pins = _quoted_list(text, "openai-version") - {"latest"}
    anthropic_pins = _quoted_list(text, "anthropic-version") - {"latest"}
    contracted_openai = {
        pin for sdk in capabilities.SDKS if sdk.provider == "openai" for pin in sdk.ci_pins
    }
    contracted_anthropic = {
        pin
        for sdk in capabilities.SDKS
        if sdk.provider == "anthropic"
        for pin in sdk.ci_pins
    }
    assert openai_pins == contracted_openai
    assert anthropic_pins == contracted_anthropic


def test_the_ci_executed_extras_match_the_contract() -> None:
    installs = re.findall(r'pip install -e "\.\[([^\]]+)\]"', _workflow())
    assert installs, "ci.yml installs no extras at all"
    executed: set[str] = set()
    for install in installs:
        executed.update(part.strip() for part in install.split(","))
    assert capabilities.CI_EXECUTED_EXTRAS <= executed, (
        "the contract claims CI executes extras the workflow never installs: "
        f"{sorted(capabilities.CI_EXECUTED_EXTRAS - executed)}"
    )


def test_the_typescript_claim_matches_ci() -> None:
    text = _workflow()
    runs_npm_test = bool(re.search(r"run:\s*npm test", text))
    assert capabilities.TYPESCRIPT_TESTED_IN_CI == runs_npm_test


@pytest.mark.parametrize("route", capabilities.ROUTES, ids=lambda r: r.endpoint)
def test_every_bounded_field_is_one_the_estimator_reads(route) -> None:
    """A field strict admission accepts must be a field the estimate prices."""
    for field in route.bounded_by:
        assert declared_output_tokens({field: 64}) == 64, (
            f"{route.endpoint} claims {field} bounds the estimate, but the "
            "extractor does not read it"
        )


@pytest.mark.parametrize("route", capabilities.ROUTES, ids=lambda r: r.endpoint)
def test_the_helper_agrees_with_the_extractor(route) -> None:
    bounded = {field: 64 for field in route.bounded_by}
    assert capabilities.admission_is_bounded(
        route.provider, route.endpoint, bounded
    )
    assert not capabilities.admission_is_bounded(
        route.provider, route.endpoint, {"model": "gpt-4o"}
    )
