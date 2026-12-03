"""Resolve provider SDK error bases for Backstop exception transparency.

The wrapped SDKs re-raise transport exceptions as ``APIConnectionError`` /
``APIStatusError`` unless the raised error is an instance of their own error
base class (``openai.OpenAIError`` / ``anthropic.AnthropicError``). For user
code to catch Backstop guardrail errors, Backstop's exceptions must inherit
those bases — when the corresponding SDK is importable.

Bases are resolved once at import time: importable SDK -> its error base is
mixed in; missing SDK -> plain ``Exception`` fallback. With both SDKs
installed the exception classes inherit both bases, which is harmless because
SDK checks are ``isinstance``-based and both bases are plain exception
subclasses.
"""
from __future__ import annotations


def _provider_bases() -> tuple[type, ...]:
    bases: list[type] = []
    try:
        from openai import OpenAIError
    except ImportError:
        pass
    else:
        bases.append(OpenAIError)
    try:
        from anthropic import AnthropicError
    except ImportError:
        pass
    else:
        bases.append(AnthropicError)
    return tuple(bases)


class BackstopError(Exception):
    """Base class for Backstop failures."""


class AdmissionTimeoutError(BackstopError, TimeoutError):
    """Raised when a request waits longer than ``queue_timeout`` for a slot.

    It inherits from **both** :class:`BackstopError` and the builtin
    :class:`TimeoutError` on purpose. A queue timeout used to be raised as the
    bare builtin, so ``except TimeoutError`` caught it and ``except
    BackstopError`` — the class every other enforcement failure belongs to —
    did not. A user who wrote the one handler that covers all of Backstop's
    failures silently missed the one that fires under load.

    Inheriting from both means neither handler breaks: existing code that
    catches ``TimeoutError`` keeps working, and code that catches
    ``BackstopError`` starts working.
    """


_PROVIDER_BASES = _provider_bases()


def _provider_subclass(name: str, doc: str) -> type:
    """Create a Backstop error class inheriting the provider error bases."""
    attrs = {"__doc__": doc, "__module__": __name__}
    if _PROVIDER_BASES:
        return type(name, (BackstopError, *_PROVIDER_BASES), attrs)
    return type(name, (BackstopError,), attrs)


BudgetExceededError = _provider_subclass(
    "BudgetExceededError",
    "Raised before dispatch when a request would exceed the configured budget.",
)

CircuitBreakerOpenError = _provider_subclass(
    "CircuitBreakerOpenError",
    "Raised before dispatch when the circuit breaker is open.",
)

LatencyBudgetExceededError = _provider_subclass(
    "LatencyBudgetExceededError",
    "Raised when a request exceeds the configured request_timeout.",
)

RateLimitError = _provider_subclass(
    "RateLimitError",
    "Raised when a pluggable rate limiter rejects a request before dispatch.",
)

GuardrailViolationError = _provider_subclass(
    "GuardrailViolationError",
    "Raised when an agent guardrail (runaway loop / stall) blocks a request.",
)


class UnsupportedClientError(BackstopError):
    """Raised when Backstop.wrap receives an unsupported client type."""


UnboundedRequestError = _provider_subclass(
    "UnboundedRequestError",
    "Raised before dispatch when a strict dollar policy cannot bound a request's cost.",
)


class PriceUnavailableError(BackstopError):
    """Raised when a dollar ceiling cannot be enforced for a model.

    A dollar ceiling is only enforceable for a model the price catalog
    carries. A model it does not carry cannot be priced, and a request that
    cannot be priced cannot be measured against a dollar ceiling — so the
    request is refused rather than allowed through unmeasured.

    The refusal is the point. The ledger's whole design is that an unpriced
    request is a *visible hole* rather than a plausible wrong number, and a
    ceiling with a hole in it is not a ceiling. A deployment that would
    rather let the hole stand can say so with
    ``budget_usd_unpriced_policy="allow"``; the request is then recorded as
    unpriced, exactly as the ledger records it.

    The instance carries the model that could not be priced and the catalog
    that was consulted.
    """

    def __init__(
        self,
        message: str,
        *,
        model: str | None = None,
        catalog_path: str | None = None,
    ) -> None:
        super().__init__(message)
        self.model = model
        self.catalog_path = catalog_path
