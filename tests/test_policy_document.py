"""The versioned policy document: validate, apply, refuse, and keep the last good one."""
from __future__ import annotations

import json
from dataclasses import replace
from decimal import Decimal

import pytest

from backstop.config import BackstopConfig
from backstop.policy_document import (
    AUDIT_NAME,
    DOCUMENT_NAME,
    PolicyDocumentError,
    PolicyDocumentStore,
)
from backstop.state import BackstopState


def _doc(**policy):
    return {"version": 1, "policy": policy, "note": "test"}


def _store(tmp_path, **kwargs):
    return PolicyDocumentStore(tmp_path, **kwargs)


class _Audit:
    def __init__(self):
        self.records = []

    def record(self, decision, reason, **fields):
        self.records.append((decision, reason, fields))


def test_missing_document_reads_nothing(tmp_path):
    store = _store(tmp_path)
    assert store.load() is None
    base = BackstopConfig(budget_usd=Decimal("1.00"))
    assert store.effective(base) is base
    assert store.history() == []


def test_accept_writes_document_and_journal(tmp_path):
    store = _store(tmp_path)
    result = store.apply(_doc(budget_usd="2.50", shadow=True), actor="ops@example.com")
    assert result.accepted is True
    assert result.reason == ""
    assert sorted(result.changed_keys) == ["budget_usd", "shadow"]
    on_disk = json.loads((tmp_path / DOCUMENT_NAME).read_text())
    assert on_disk["policy"] == {"budget_usd": "2.50", "shadow": True}
    assert on_disk["note"] == "test"
    assert on_disk["effective_from"]
    history = store.history()
    assert len(history) == 1
    assert history[0]["actor"] == "ops@example.com"
    assert history[0]["accepted"] is True
    assert sorted(history[0]["changed_keys"]) == ["budget_usd", "shadow"]
    assert (tmp_path / AUDIT_NAME).exists()


def test_refusal_leaves_bytes_untouched_and_last_good_in_force(tmp_path):
    store = _store(tmp_path)
    good = store.apply(_doc(budget_usd="3.00"), actor="a")
    before = (tmp_path / DOCUMENT_NAME).read_bytes()
    bad = store.apply(_doc(budget_usd="4.00", shadow="yes"), actor="b")
    assert bad.accepted is False
    assert "shadow" in bad.reason
    assert (tmp_path / DOCUMENT_NAME).read_bytes() == before
    assert store.load() == good.document
    assert store.effective(BackstopConfig()).budget_usd == Decimal("3.00")


def test_unknown_key_is_refused_by_name(tmp_path):
    store = _store(tmp_path)
    result = store.apply(_doc(budget_usd="1.00", budget_uds="2.00"), actor="a")
    assert result.accepted is False
    assert "budget_uds" in result.reason
    assert not (tmp_path / DOCUMENT_NAME).exists()
    assert store.load() is None


def test_newer_schema_is_refused_with_reason(tmp_path):
    store = _store(tmp_path)
    result = store.apply({"version": 2, "policy": {"shadow": True}}, actor="a")
    assert result.accepted is False
    assert "newer than this SDK" in result.reason
    # And the reader refuses a newer file too, naming the path.
    (tmp_path / DOCUMENT_NAME).write_text(json.dumps({"version": 2, "policy": {}}))
    with pytest.raises(PolicyDocumentError, match="newer than this SDK"):
        store.load()


def test_float_money_is_refused(tmp_path):
    store = _store(tmp_path)
    result = store.apply(_doc(budget_usd=0.2), actor="a")
    assert result.accepted is False
    assert "JSON string" in result.reason
    assert "float" in result.reason


def test_alert_tiers_validation(tmp_path):
    store = _store(tmp_path)
    for bad in ([], [0.0], [1.5], [True], "0.5"):
        assert store.apply(_doc(alert_tiers=bad), actor="a").accepted is False
    ok = store.apply(_doc(alert_tiers=[0.5, 1.0]), actor="a")
    assert ok.accepted is True
    assert store.effective(BackstopConfig()).alert_tiers == [0.5, 1.0]


def test_restart_reads_latest_document(tmp_path):
    _store(tmp_path).apply(_doc(budget_usd="5.00"), actor="a")
    _store(tmp_path).apply(_doc(budget_usd="6.00", shadow=True), actor="b")
    fresh = _store(tmp_path)
    doc = fresh.load()
    assert doc["policy"] == {"budget_usd": "6.00", "shadow": True}
    assert [entry["actor"] for entry in fresh.history()] == ["a", "b"]


def test_corrupt_file_raises_naming_path(tmp_path):
    (tmp_path / DOCUMENT_NAME).write_text("{not json")
    with pytest.raises(PolicyDocumentError, match="invalid JSON"):
        _store(tmp_path).load()


def test_effective_maps_money_to_decimal(tmp_path):
    _store(tmp_path).apply(_doc(budget_usd="0.20", default_max_output_tokens=256), actor="a")
    config = _store(tmp_path).effective(BackstopConfig())
    assert config.budget_usd == Decimal("0.20")
    assert config.default_max_output_tokens == 256
    # The config's own validation runs on the result.
    with pytest.raises(ValueError, match="budget_usd_strict requires budget_usd"):
        replace(BackstopConfig(), **{"budget_usd_strict": True})


def test_state_create_applies_the_document(tmp_path):
    _store(tmp_path).apply(_doc(budget_usd="0.50", shadow=True), actor="a")
    state = BackstopState.create(1000, BackstopConfig(policy_document_dir=str(tmp_path)))
    try:
        assert state.config.budget_usd == Decimal("0.50")
        assert state.config.shadow is True
        assert state.config.ledger_enabled is True
    finally:
        state.close()


def test_state_create_without_flag_reads_nothing(tmp_path):
    (tmp_path / DOCUMENT_NAME).write_text(json.dumps(_doc(budget_usd="9.00")))
    state = BackstopState.create(1000, BackstopConfig())
    try:
        assert state.config.budget_usd is None
    finally:
        state.close()


def test_audit_callback_sees_apply_and_refusal(tmp_path):
    audit = _Audit()
    store = _store(tmp_path, audit=audit)
    store.apply(_doc(budget_usd="1.00"), actor="a", note="first")
    store.apply(_doc(shadow="nope"), actor="b")
    decisions = [record[0] for record in audit.records]
    assert decisions == ["policy_document_applied", "policy_document_refused"]
    assert audit.records[0][2]["actor"] == "a"
    assert audit.records[0][2]["changed_keys"] == ["budget_usd"]
    assert audit.records[1][2]["actor"] == "b"


def test_refused_apply_keeps_journal_and_actor_order(tmp_path):
    store = _store(tmp_path)
    store.apply(_doc(shadow=True), actor="first")
    store.apply({"version": 3, "policy": {}}, actor="second")
    history = store.history()
    assert [entry["accepted"] for entry in history] == [True, False]
    assert history[1]["version"] == 3
    assert history[1]["note"] == ""


def test_torn_audit_line_is_skipped(tmp_path):
    store = _store(tmp_path)
    store.apply(_doc(shadow=True), actor="a")
    with (tmp_path / AUDIT_NAME).open("a", encoding="utf-8") as handle:
        handle.write('{"at": "torn"\n')
    assert len(store.history()) == 1


def test_actor_is_required(tmp_path):
    with pytest.raises(ValueError, match="actor"):
        _store(tmp_path).apply(_doc(shadow=True), actor="")


def test_apply_repairs_a_corrupt_document(tmp_path):
    (tmp_path / DOCUMENT_NAME).write_text("{not json")
    store = _store(tmp_path)
    result = store.apply(_doc(budget_usd="1.00"), actor="ops")
    assert result.accepted is True
    assert store.load()["policy"] == {"budget_usd": "1.00"}
    assert store.history()[0]["previous_error"].startswith(str(tmp_path / DOCUMENT_NAME))


def test_apply_refuses_to_overwrite_a_newer_schema(tmp_path):
    newer = tmp_path / DOCUMENT_NAME
    newer.write_text(json.dumps({"version": 2, "policy": {"shadow": True}}))
    before = newer.read_bytes()
    store = _store(tmp_path)
    with pytest.raises(PolicyDocumentError, match="newer than this SDK"):
        store.apply(_doc(budget_usd="1.00"), actor="ops")
    assert newer.read_bytes() == before
