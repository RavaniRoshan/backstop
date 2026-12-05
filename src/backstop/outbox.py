"""Durable, opt-in delivery for budget alerts (prototype).

The in-process :class:`~backstop.notifications.WebhookSink` retries a handful of
times and then gives up. That is the right shape for a fire-and-forget alert,
and the wrong shape for an operator who needs to know that a delivery was
*durably* accepted before the worker died.

This module adds a small append-only journal in front of the same signed
payload, so an alert survives a crash, a restart or a network outage:

* The event is written to ``<dir>/outbox.ndjson`` **before any network call**,
  one JSON object per line, flushed and ``fsync``-ed. The line carries a stable
  ``delivery_id`` which is also the ``Webhook-Id`` header, so a receiver can
  deduplicate a retry of the same event.
* Every state transition appends another line. :meth:`OutboxStore.records`
  folds the journal to the latest state per ``delivery_id``, in enqueue order,
  and skips a torn final line rather than failing to read the rest.
* :meth:`DurableWebhookSink.drain` retries the events that are due, which is
  what a process start-up, a cron tick or ``backstop outbox drain`` calls.

It is **off by default**: nothing here runs unless ``BackstopConfig.outbox_dir``
is set. The shipped sink is unchanged for every deployment that does not opt in.
"""
from __future__ import annotations

import json
import os
import time
import uuid
from dataclasses import dataclass, replace
from pathlib import Path
from typing import Callable

from .notifications import WebhookSink

PENDING = "pending"
DELIVERING = "delivering"
RETRYING = "retrying"
DELIVERED = "delivered"
DEAD_LETTERED = "dead_lettered"

TERMINAL_STATUSES = frozenset({DELIVERED, DEAD_LETTERED})

JOURNAL_NAME = "outbox.ndjson"


@dataclass(frozen=True)
class DeliveryRecord:
    """One webhook event's durable state."""

    delivery_id: str
    event_type: str
    payload: dict
    endpoints: list[str]
    status: str
    attempts: int = 0
    last_error: str | None = None
    next_attempt_at: float | None = None
    created_at: float = 0.0
    updated_at: float = 0.0

    @property
    def terminal(self) -> bool:
        return self.status in TERMINAL_STATUSES

    def to_dict(self) -> dict:
        return {
            "delivery_id": self.delivery_id,
            "event_type": self.event_type,
            "payload": self.payload,
            "endpoints": list(self.endpoints),
            "status": self.status,
            "attempts": self.attempts,
            "last_error": self.last_error,
            "next_attempt_at": self.next_attempt_at,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "DeliveryRecord":
        return cls(
            delivery_id=str(data["delivery_id"]),
            event_type=str(data.get("event_type", "")),
            payload=data.get("payload") or {},
            endpoints=list(data.get("endpoints") or []),
            status=str(data.get("status", PENDING)),
            attempts=int(data.get("attempts") or 0),
            last_error=data.get("last_error"),
            next_attempt_at=data.get("next_attempt_at"),
            created_at=float(data.get("created_at") or 0.0),
            updated_at=float(data.get("updated_at") or 0.0),
        )


class OutboxStore:
    """An append-only journal of :class:`DeliveryRecord` states.

    One line per transition. Reading folds the journal to the latest line per
    ``delivery_id``. A torn or unparseable line is skipped: a crash mid-write
    must cost one record, not the whole journal.
    """

    def __init__(self, directory: str | os.PathLike[str]) -> None:
        self.directory = Path(directory)
        self.path = self.directory / JOURNAL_NAME

    def append(self, record: DeliveryRecord) -> None:
        self.directory.mkdir(parents=True, exist_ok=True)
        line = json.dumps(
            record.to_dict(),
            separators=(",", ":"),
            sort_keys=True,
            # An alert payload is primitives by construction; ``default=str``
            # keeps a stray non-JSON value from costing the whole event.
            default=str,
        )
        with open(self.path, "a", encoding="utf-8") as fh:
            fh.write(line + "\n")
            fh.flush()
            os.fsync(fh.fileno())

    def records(self) -> list[DeliveryRecord]:
        if not self.path.exists():
            return []
        latest: dict[str, dict] = {}
        order: list[str] = []
        with open(self.path, encoding="utf-8") as fh:
            for raw in fh:
                raw = raw.strip()
                if not raw:
                    continue
                try:
                    data = json.loads(raw)
                except json.JSONDecodeError:
                    continue
                if not isinstance(data, dict) or "delivery_id" not in data:
                    continue
                delivery_id = str(data["delivery_id"])
                if delivery_id not in latest:
                    order.append(delivery_id)
                latest[delivery_id] = data
        return [DeliveryRecord.from_dict(latest[key]) for key in order]

    def status(self, delivery_id: str) -> DeliveryRecord | None:
        for record in reversed(self.records()):
            if record.delivery_id == delivery_id:
                return record
        return None

    def pending(self) -> list[DeliveryRecord]:
        return [record for record in self.records() if not record.terminal]


@dataclass(frozen=True)
class DrainReport:
    attempted: int = 0
    delivered: int = 0
    retrying: int = 0
    dead_lettered: int = 0

    def to_dict(self) -> dict:
        return {
            "attempted": self.attempted,
            "delivered": self.delivered,
            "retrying": self.retrying,
            "dead_lettered": self.dead_lettered,
        }


class DurableWebhookSink(WebhookSink):
    """A :class:`WebhookSink` that journals each event before delivering it.

    ``send`` never raises: alert delivery must not fail a request. It enqueues,
    attempts delivery with the same signing and retry classification as the
    base sink, and records the outcome. ``drain`` retries the events that are
    due, which is how a restart picks up where the previous process stopped.
    """

    def __init__(
        self,
        endpoints: list[str],
        store: OutboxStore,
        secret: str | None = None,
        http_post: Callable | None = None,
        max_attempts: int = 6,
        max_total_attempts: int = 48,
        clock: Callable[[], float] = time.time,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        super().__init__(endpoints, secret=secret, http_post=http_post, max_attempts=max_attempts)
        self.store = store
        self.max_total_attempts = max_total_attempts
        self._clock = clock
        self._sleep = sleep

    # -- public -------------------------------------------------------------
    def send(self, event_type: str, payload: dict) -> str:
        delivery_id = uuid.uuid4().hex
        now = self._clock()
        record = DeliveryRecord(
            delivery_id=delivery_id,
            event_type=event_type,
            payload=payload,
            endpoints=list(self.endpoints),
            status=PENDING,
            created_at=now,
            updated_at=now,
        )
        try:
            # Enqueue BEFORE any network call: that is the whole point.
            self.store.append(record)
        except Exception:
            # A journal we cannot write is a durability guarantee we cannot
            # keep. Still try to deliver — a lost journal should not turn into
            # a lost alert — but never let the failure reach the request path.
            self._deliver(record)
            return delivery_id
        try:
            self._attempt(record)
        except Exception as exc:  # defence in depth; _attempt already records
            try:
                self._finish(record, RETRYING, str(exc), next_attempt_at=now)
            except Exception:
                pass
        return delivery_id

    def drain(self, now: float | None = None) -> DrainReport:
        due_at = self._clock() if now is None else now
        attempted = delivered = retrying = dead_lettered = 0
        for record in self.store.records():
            if record.terminal:
                continue
            if record.next_attempt_at is not None and record.next_attempt_at > due_at:
                continue
            attempted += 1
            try:
                final = self._attempt(record, due_at)
            except Exception as exc:
                final = self._finish(record, RETRYING, str(exc), next_attempt_at=due_at)
            if final.status == DELIVERED:
                delivered += 1
            elif final.status == DEAD_LETTERED:
                dead_lettered += 1
            else:
                retrying += 1
        return DrainReport(
            attempted=attempted,
            delivered=delivered,
            retrying=retrying,
            dead_lettered=dead_lettered,
        )

    # -- internals ----------------------------------------------------------
    def _attempt(self, record: DeliveryRecord, now: float | None = None) -> DeliveryRecord:
        now = self._clock() if now is None else now
        record = replace(
            record,
            status=DELIVERING,
            attempts=record.attempts + 1,
            updated_at=now,
        )
        self.store.append(record)
        final = self._deliver(record)
        return final

    def _deliver(self, record: DeliveryRecord) -> DeliveryRecord:
        timestamp = int(self._clock())
        body = json.dumps(record.payload, separators=(",", ":"), sort_keys=True).encode()
        headers = {
            "Content-Type": "application/json",
            # The delivery id is reused across retries so a receiver can
            # deduplicate them; a fresh id per attempt would defeat that.
            "Webhook-Id": record.delivery_id,
            "Webhook-Timestamp": str(timestamp),
            "Webhook-Signature": self._sign(record.delivery_id, timestamp, body),
            "X-Backstop-Event": record.event_type,
        }
        last_error: str | None = None
        for attempt in range(self.max_attempts):
            ok, permanent, error = self._post_once(record.endpoints, body, headers)
            if permanent:
                # Retrying cannot fix a receiver that refused the payload.
                # Name it and stop, so the operator sees it.
                return self._finish(record, DEAD_LETTERED, "; ".join(permanent))
            if ok:
                return self._finish(record, DELIVERED, None)
            last_error = error
            if attempt + 1 < self.max_attempts:
                self._sleep(self._backoff(attempt))
        if record.attempts >= self.max_total_attempts:
            return self._finish(record, DEAD_LETTERED, last_error or "exhausted total attempts")
        return self._finish(
            record,
            RETRYING,
            last_error,
            next_attempt_at=self._clock() + self._backoff(self.max_attempts),
        )

    def _post_once(
        self, endpoints: list[str], body: bytes, headers: dict
    ) -> tuple[bool, list[str], str | None]:
        """One pass over every endpoint.

        Returns ``(delivered, permanent_failures, retryable_error)``. Any
        permanent failure wins: the event is dead-lettered even when another
        endpoint accepted it, because the operator must be told about the one
        that did not.
        """
        permanent: list[str] = []
        retryable: str | None = None
        for endpoint in endpoints:
            try:
                resp = self._post(endpoint, body, headers)
            except Exception as exc:
                retryable = str(exc)
                continue
            status = getattr(resp, "status_code", 200) if resp is not None else 200
            if status >= 500 or status in (408, 429):
                retryable = f"HTTP {status}"
            elif status >= 400:
                permanent.append(f"{endpoint} returned HTTP {status}")
        if retryable is not None and not permanent:
            return (False, [], retryable)
        return (not permanent and retryable is None, permanent, retryable)

    @staticmethod
    def _backoff(attempt: int) -> float:
        return min(30.0, 0.5 * (2 ** attempt))

    def _finish(
        self,
        record: DeliveryRecord,
        status: str,
        error: str | None,
        next_attempt_at: float | None = None,
    ) -> DeliveryRecord:
        final = replace(
            record,
            status=status,
            last_error=error,
            next_attempt_at=next_attempt_at,
            updated_at=self._clock(),
        )
        try:
            self.store.append(final)
        except Exception:
            # The in-memory record is still the truth for this call; a journal
            # that cannot be appended has already lost durability.
            pass
        return final
