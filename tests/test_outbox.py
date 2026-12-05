from __future__ import annotations

import json

from backstop.cli import main
from backstop.config import BackstopConfig
from backstop.notifications import BudgetAlertManager, WebhookSink
from backstop.outbox import (
    DEAD_LETTERED,
    DELIVERED,
    DELIVERING,
    RETRYING,
    DurableWebhookSink,
    OutboxStore,
)
from backstop.policy import build_alerts


class _Resp:
    def __init__(self, status):
        self.status_code = status


class _FakePost:
    """A provider that always answers the same way, and records every call."""

    def __init__(self, status=200):
        self.status = status
        self.calls = []

    def __call__(self, endpoint, body, headers):
        self.calls.append((endpoint, body, dict(headers)))
        return _Resp(self.status)


def _sink(tmp_path, fake, **kwargs):
    return DurableWebhookSink(
        ["http://example.test/hook"],
        OutboxStore(tmp_path),
        secret="s3cr3t",
        http_post=fake,
        sleep=lambda _: None,
        **kwargs,
    )


# -- flag gating ------------------------------------------------------------


def test_outbox_is_off_by_default():
    manager = build_alerts(BackstopConfig(webhook_endpoints=["http://example.test/hook"]))
    assert isinstance(manager, BudgetAlertManager)
    assert isinstance(manager._sink, WebhookSink)
    assert not isinstance(manager._sink, DurableWebhookSink)


def test_outbox_dir_switches_the_sink_and_the_journal_path(tmp_path):
    manager = build_alerts(
        BackstopConfig(
            webhook_endpoints=["http://example.test/hook"],
            outbox_dir=str(tmp_path),
        )
    )
    assert isinstance(manager._sink, DurableWebhookSink)
    assert manager._sink.store.path == tmp_path / "outbox.ndjson"
    # Building the sink reads nothing and writes nothing.
    assert not (tmp_path / "outbox.ndjson").exists()


# -- durability -------------------------------------------------------------


def test_event_is_journaled_before_the_first_network_call(tmp_path):
    observed = []
    store = OutboxStore(tmp_path)

    def post(endpoint, body, headers):
        # By the time the network is touched, the event must already be on disk.
        observed.append(store.records())
        return _Resp(200)

    sink = DurableWebhookSink(
        ["http://example.test/hook"],
        store,
        secret="s3cr3t",
        http_post=post,
        sleep=lambda _: None,
    )
    delivery_id = sink.send("budget_crossed", {"tenant_id": "t1"})

    assert observed and len(observed[0]) == 1
    record = observed[0][0]
    assert record.delivery_id == delivery_id
    assert record.status == DELIVERING
    assert observed[0][0].payload == {"tenant_id": "t1"}


def test_delivery_id_is_reused_as_the_webhook_id(tmp_path):
    fake = _FakePost(200)
    sink = _sink(tmp_path, fake)
    delivery_id = sink.send("threshold_crossed", {"ratio": 0.9})
    _, _, headers = fake.calls[0]
    assert headers["Webhook-Id"] == delivery_id
    assert headers["Webhook-Signature"].startswith("v1,")


def test_delivered_status_round_trips(tmp_path):
    fake = _FakePost(200)
    store = OutboxStore(tmp_path)
    sink = DurableWebhookSink(
        ["http://example.test/hook"], store, secret="k", http_post=fake, sleep=lambda _: None
    )
    delivery_id = sink.send("budget_crossed", {"x": 1})
    record = store.status(delivery_id)
    assert record is not None
    assert record.status == DELIVERED
    assert record.attempts == 1
    assert record.last_error is None
    assert store.pending() == []


def test_permanent_4xx_dead_letters_without_retrying(tmp_path):
    fake = _FakePost(400)
    sink = _sink(tmp_path, fake)
    delivery_id = sink.send("budget_crossed", {"x": 1})
    record = sink.store.status(delivery_id)
    assert record is not None
    assert record.status == DEAD_LETTERED
    assert len(fake.calls) == 1  # 4xx is permanent; six retries would be pointless
    assert record.last_error is not None
    assert "http://example.test/hook" in record.last_error


def test_retryable_exhaustion_leaves_a_retrying_record_that_drain_finishes(tmp_path):
    fake = _FakePost(500)
    sink = _sink(tmp_path, fake, max_attempts=2)

    delivery_id = sink.send("threshold_crossed", {"ratio": 0.9})
    record = sink.store.status(delivery_id)
    assert record is not None
    assert record.status == RETRYING
    assert record.next_attempt_at is not None
    assert record.attempts == 1

    # Drain before the due time: nothing is attempted.
    early = sink.drain(now=record.next_attempt_at - 1)
    assert early.attempted == 0

    # Drain when due, with a receiver that now accepts.
    fake.status = 200
    report = sink.drain(now=record.next_attempt_at + 1)
    assert report.attempted == 1
    assert report.delivered == 1
    assert sink.store.status(delivery_id).status == DELIVERED


def test_total_attempt_budget_dead_letters(tmp_path):
    fake = _FakePost(500)
    sink = _sink(tmp_path, fake, max_attempts=1, max_total_attempts=1)
    delivery_id = sink.send("budget_crossed", {"x": 1})
    record = sink.store.status(delivery_id)
    assert record is not None
    assert record.status == DEAD_LETTERED
    assert record.attempts == 1


def test_journal_survives_a_torn_final_line(tmp_path):
    fake = _FakePost(200)
    sink = _sink(tmp_path, fake)
    delivery_id = sink.send("budget_crossed", {"x": 1})

    with open(sink.store.path, "a", encoding="utf-8") as fh:
        fh.write('{"delivery_id": "torn"')  # a crash mid-write, no newline

    records = sink.store.records()
    assert [record.delivery_id for record in records] == [delivery_id]
    assert records[0].status == DELIVERED


def test_a_journal_that_cannot_be_written_does_not_raise_or_block_delivery(tmp_path):
    class _BrokenStore(OutboxStore):
        def append(self, record):
            raise OSError("disk full")

    fake = _FakePost(200)
    sink = DurableWebhookSink(
        ["http://example.test/hook"],
        _BrokenStore(tmp_path),
        http_post=fake,
        sleep=lambda _: None,
    )
    delivery_id = sink.send("budget_crossed", {"x": 1})
    assert delivery_id
    assert len(fake.calls) == 1  # still attempted: a lost journal is not a lost alert


def test_journal_is_folded_to_the_latest_state_per_event(tmp_path):
    fake = _FakePost(200)
    sink = _sink(tmp_path, fake)
    first = sink.send("budget_crossed", {"x": 1})
    second = sink.send("budget_crossed", {"x": 2})

    lines = sink.store.path.read_text(encoding="utf-8").splitlines()
    assert len(lines) > 2  # one line per transition, not one line per event
    records = sink.store.records()
    assert [record.delivery_id for record in records] == [first, second]
    # Every line is valid JSON, and every line names a delivery id.
    for line in lines:
        assert json.loads(line)["delivery_id"] in (first, second)


# -- CLI --------------------------------------------------------------------


def test_cli_status_prints_the_journal(tmp_path, capsys):
    fake = _FakePost(200)
    sink = _sink(tmp_path, fake)
    delivery_id = sink.send("budget_crossed", {"x": 1})

    code = main(["outbox", "status", "--dir", str(tmp_path), "--json"])
    assert code == 0
    payload = json.loads(capsys.readouterr().out)
    assert [row["delivery_id"] for row in payload] == [delivery_id]
    assert payload[0]["status"] == DELIVERED


def test_cli_status_on_an_empty_directory_is_not_a_failure(tmp_path, capsys):
    code = main(["outbox", "status", "--dir", str(tmp_path / "missing")])
    assert code == 0
    assert "No events" in capsys.readouterr().out
