"""Versioned policy document with last-known-good fallback (fleet prototype).

A fleet operator needs to change a budget policy across many workers without
turning each change into a deploy, and without a bad change taking the fleet
down. This module is the smallest thing that answers both:

* ``<dir>/policy.json`` carries a **versioned** document. Only the allowlisted
  fields below may appear; an unknown key is refused by name rather than
  silently dropped, so a typo cannot masquerade as a no-op.
* An update is validated **before** anything is written. A refused update
  leaves the bytes of the previous document untouched, so every worker keeps
  running the last-known-good policy instead of a half-written file.
* Every attempt — accepted or refused, with actor and reason — appends a line
  to ``<dir>/policy-audit.ndjson``. That journal is the answer to "who changed
  what, and when did a change get rejected?".
* A document whose ``version`` is newer than this SDK understands is refused
  outright. A worker that predates a schema must not apply half of it.

It is **off by default**: :func:`backstop.state.BackstopState.create` reads a
document only when ``BackstopConfig.policy_document_dir`` is set. The shipped
process-level configuration path is unchanged for every deployment that does
not opt in.

What this is not: a control plane. There is no server, no push, no signature on
the document itself (the directory is expected to be on a share the operator
already trust-binds), and no automatic reload — a worker reads the document at
start-up, and a restart is the rollout. See ``KNOWN_LIMITATIONS.md`` for the
external evidence that would justify more.
"""
from __future__ import annotations

import dataclasses
import json
import os
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any, Callable

SUPPORTED_VERSION = 1
DOCUMENT_NAME = "policy.json"
AUDIT_NAME = "policy-audit.ndjson"

#: The document keys this SDK understands.
_DOCUMENT_KEYS = frozenset({"version", "policy", "effective_from", "note"})


class PolicyDocumentError(ValueError):
    """A policy document is unreadable, malformed, or from a newer schema.

    ``kind`` separates the two cases an operator treats differently:
    ``"schema"`` is a document from a *newer* SDK and must never be overwritten
    by an older one (that would silently downgrade a fleet), while ``"json"``,
    ``"read"`` and ``"invalid"`` are repairable — :meth:`PolicyDocumentStore.apply`
    will replace them with a valid document.
    """

    def __init__(self, message: str, *, kind: str = "invalid") -> None:
        super().__init__(message)
        self.kind = kind


@dataclass(frozen=True)
class ApplyResult:
    """Outcome of one :meth:`PolicyDocumentStore.apply` call."""

    accepted: bool
    reason: str
    document: dict[str, Any] | None
    changed_keys: list[str]

    def to_dict(self) -> dict[str, Any]:
        return {
            "accepted": self.accepted,
            "reason": self.reason,
            "document": self.document,
            "changed_keys": list(self.changed_keys),
        }


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def _is_int(value: Any) -> bool:
    # ``bool`` is an ``int`` subclass; a ``true`` is not a token count.
    return isinstance(value, int) and not isinstance(value, bool)


def _check_budget_usd(value: Any) -> Decimal:
    if isinstance(value, bool) or not isinstance(value, str):
        raise PolicyDocumentError(
            "policy.budget_usd must be a JSON string holding a decimal "
            f"(for example \"0.20\"), got {type(value).__name__}. A JSON number "
            "would be parsed as a float and lose the precision the budget relies on."
        )
    try:
        amount = Decimal(value)
    except InvalidOperation as exc:
        raise PolicyDocumentError(
            f"policy.budget_usd is not a decimal: {value!r}"
        ) from exc
    if not amount.is_finite():
        raise PolicyDocumentError(f"policy.budget_usd must be finite, got {value!r}")
    if amount < 0:
        raise PolicyDocumentError(f"policy.budget_usd must be >= 0, got {value!r}")
    return amount


def _check_alert_tiers(value: Any) -> list[float]:
    if not isinstance(value, list) or not value:
        raise PolicyDocumentError(
            f"policy.alert_tiers must be a non-empty list of fractions, got {value!r}"
        )
    tiers: list[float] = []
    for item in value:
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise PolicyDocumentError(
                f"policy.alert_tiers entries must be numbers, got {item!r}"
            )
        if not 0.0 < float(item) <= 1.0:
            raise PolicyDocumentError(
                f"policy.alert_tiers entries must be in (0, 1], got {item!r}"
            )
        tiers.append(float(item))
    return tiers


#: Allowlisted policy fields → the validator that turns a JSON value into the
#: Python value :class:`BackstopConfig` expects.
_FIELD_CHECKERS: dict[str, Callable[[Any], Any]] = {
    "budget_usd": _check_budget_usd,
    "budget_usd_strict": lambda v: _check_bool("budget_usd_strict", v),
    "budget_usd_unpriced_policy": lambda v: _check_choice(
        "budget_usd_unpriced_policy", v, ("deny", "allow")
    ),
    "shadow": lambda v: _check_bool("shadow", v),
    "alert_tiers": _check_alert_tiers,
    "default_max_output_tokens": lambda v: _check_positive_int(
        "default_max_output_tokens", v
    ),
}


def _check_bool(name: str, value: Any) -> bool:
    if not isinstance(value, bool):
        raise PolicyDocumentError(f"policy.{name} must be true or false, got {value!r}")
    return value


def _check_choice(name: str, value: Any, choices: tuple[str, ...]) -> str:
    if value not in choices:
        raise PolicyDocumentError(
            f"policy.{name} must be one of {list(choices)}, got {value!r}"
        )
    return value


def _check_positive_int(name: str, value: Any) -> int:
    if not _is_int(value) or value <= 0:
        raise PolicyDocumentError(
            f"policy.{name} must be a positive integer, got {value!r}"
        )
    return value


def validate(document: Any, *, path: str | Path = DOCUMENT_NAME) -> dict[str, Any]:
    """Validate a parsed document and return it unchanged.

    Raises :class:`PolicyDocumentError` naming ``path`` so an operator can find
    the file that is wrong.
    """
    if not isinstance(document, dict):
        raise PolicyDocumentError(f"{path}: document must be a JSON object")
    unknown = sorted(set(document) - _DOCUMENT_KEYS)
    if unknown:
        raise PolicyDocumentError(
            f"{path}: unknown document key(s) {unknown}; "
            f"expected only {sorted(_DOCUMENT_KEYS)}"
        )
    version = document.get("version")
    if not _is_int(version):
        raise PolicyDocumentError(f"{path}: version must be the integer 1")
    if version != SUPPORTED_VERSION:
        raise PolicyDocumentError(
            f"{path}: document schema version {version} is newer than this SDK "
            f"understands ({SUPPORTED_VERSION}); upgrade the SDK before applying it",
            kind="schema",
        )
    policy = document.get("policy", {})
    if not isinstance(policy, dict):
        raise PolicyDocumentError(f"{path}: policy must be a JSON object")
    unknown = sorted(set(policy) - set(_FIELD_CHECKERS))
    if unknown:
        raise PolicyDocumentError(
            f"{path}: unknown policy key(s) {unknown}; allowed keys are "
            f"{sorted(_FIELD_CHECKERS)}"
        )
    for key, checker in _FIELD_CHECKERS.items():
        if key in policy:
            checker(policy[key])
    for key in ("effective_from", "note"):
        if key in document and document[key] is not None and not isinstance(
            document[key], str
        ):
            raise PolicyDocumentError(f"{path}: {key} must be a string")
    return document


def overlay(document: dict[str, Any]) -> dict[str, Any]:
    """Map a validated document's policy onto :class:`BackstopConfig` kwargs."""
    policy = document.get("policy") or {}
    return {key: _FIELD_CHECKERS[key](value) for key, value in policy.items()}


class PolicyDocumentStore:
    """Read, validate, apply and audit ``policy.json`` in one directory."""

    def __init__(
        self,
        directory: str | Path,
        audit: Any = None,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self.directory = Path(directory)
        self.path = self.directory / DOCUMENT_NAME
        self.audit_path = self.directory / AUDIT_NAME
        self._audit = audit
        self._clock = clock

    # --- reading ----------------------------------------------------------
    def load(self) -> dict[str, Any] | None:
        """Return the current document, or ``None`` when no file exists.

        A file that exists but is unreadable, malformed or from a newer schema
        raises :class:`PolicyDocumentError` naming the path — a worker must not
        silently fall back to an older policy it cannot see.
        """
        if not self.path.exists():
            return None
        try:
            raw = self.path.read_text(encoding="utf-8")
        except OSError as exc:
            raise PolicyDocumentError(f"{self.path}: cannot read: {exc}", kind="read") from exc
        try:
            document = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise PolicyDocumentError(f"{self.path}: invalid JSON: {exc}", kind="json") from exc
        return validate(document, path=self.path)

    def effective(self, base: Any) -> Any:
        """Return ``base`` with the document's policy applied over it.

        Uses :func:`dataclasses.replace`, so the config's own validation runs
        on the result: a combination that is invalid on its own (``strict``
        without a dollar ceiling, say) raises here rather than at first use.
        """
        document = self.load()
        if document is None:
            return base
        return dataclasses.replace(base, **overlay(document))

    # --- writing ----------------------------------------------------------
    def apply(
        self,
        candidate: dict[str, Any],
        *,
        actor: str,
        note: str = "",
    ) -> ApplyResult:
        """Validate and publish ``candidate``; a refusal changes nothing.

        The candidate is a whole document (the same shape :meth:`load`
        returns). It is validated before the file is touched: on refusal the
        previous document keeps its exact bytes, the audit journal records why,
        and the last-known-good policy stays in force.
        """
        if not isinstance(actor, str) or not actor:
            raise ValueError("actor must be a non-empty string naming who applied the change")
        now = self._clock()
        previous_error = ""
        try:
            current = self.load()
        except PolicyDocumentError as exc:
            if exc.kind == "schema":
                # An older SDK must never overwrite a newer document: that
                # would downgrade every worker sharing the directory.
                raise
            # A corrupt or unreadable document is repairable. Replace it, and
            # record what was being replaced so the journal explains it.
            current = None
            previous_error = str(exc)
        current_overlay = overlay(current) if current is not None else {}
        try:
            validate(candidate, path=self.path)
            new_overlay = overlay(candidate)
        except PolicyDocumentError as exc:
            reason = str(exc)
            self._append_audit(
                {
                    "at": _iso(now),
                    "actor": actor,
                    "accepted": False,
                    "reason": reason,
                    "version": candidate.get("version")
                    if isinstance(candidate, dict)
                    else None,
                    "changed_keys": [],
                    "note": note,
                    "previous_error": previous_error,
                }
            )
            self._record_audit("policy_document_refused", reason, actor=actor, note=note)
            return ApplyResult(
                accepted=False,
                reason=reason,
                document=current,
                changed_keys=[],
            )

        changed = sorted(
            key
            for key in set(current_overlay) | set(new_overlay)
            if current_overlay.get(key) != new_overlay.get(key)
        )
        document = dict(candidate)
        if not isinstance(document.get("effective_from"), str) or not document["effective_from"]:
            document["effective_from"] = _iso(now)
        if note and not document.get("note"):
            document["note"] = note
        self._write(document)
        self._append_audit(
            {
                "at": _iso(now),
                "actor": actor,
                "accepted": True,
                "reason": "",
                "version": document["version"],
                "changed_keys": changed,
                "note": document.get("note", ""),
                "previous_error": previous_error,
            }
        )
        self._record_audit(
            "policy_document_applied",
            "",
            actor=actor,
            changed_keys=changed,
            note=document.get("note", ""),
        )
        return ApplyResult(
            accepted=True,
            reason="",
            document=document,
            changed_keys=changed,
        )

    def history(self) -> list[dict[str, Any]]:
        """Every audit-journal entry, oldest first. Torn lines are skipped."""
        if not self.audit_path.exists():
            return []
        entries: list[dict[str, Any]] = []
        with self.audit_path.open("r", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if not line:
                    continue
                try:
                    entry = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if isinstance(entry, dict):
                    entries.append(entry)
        return entries

    # --- internals --------------------------------------------------------
    def _write(self, document: dict[str, Any]) -> None:
        self.directory.mkdir(parents=True, exist_ok=True)
        tmp = self.directory / f".{DOCUMENT_NAME}.tmp-{os.getpid()}-{time.time_ns()}"
        payload = json.dumps(document, indent=2, sort_keys=True) + "\n"
        try:
            with tmp.open("w", encoding="utf-8") as handle:
                handle.write(payload)
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(tmp, self.path)
        finally:
            if tmp.exists():
                tmp.unlink()

    def _append_audit(self, entry: dict[str, Any]) -> None:
        self.directory.mkdir(parents=True, exist_ok=True)
        line = json.dumps(entry, sort_keys=True, default=str)
        with self.audit_path.open("a", encoding="utf-8") as handle:
            handle.write(line + "\n")
            handle.flush()
            os.fsync(handle.fileno())

    def _record_audit(self, decision: str, reason: str, **fields: Any) -> None:
        recorder = getattr(self._audit, "record", None)
        if callable(recorder):
            recorder(decision, reason, **fields)
