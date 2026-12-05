# Budget alerts

A budget that nobody is told about is a budget that is discovered on the
invoice. Backstop can send a webhook when a budget crosses a threshold, so the
person who owns the budget hears about it while there is still budget left.

```python
from backstop import BackstopConfig

config = BackstopConfig(
    webhook_endpoints=["https://hooks.example.com/backstop"],
    webhook_secret="shared-secret",         # signs the payload
    alert_tiers=[0.8, 0.95],                # fire at 80% and 95%
    alert_dedup_ttl=86400.0,                # do not repeat within 24h
    alert_project_horizon_calls=5,          # project 5 calls ahead
)
```

---

## What fires, and when

An alert fires when a budget crosses a **tier** — a fraction of its ceiling.
The default tiers are 80% and 95%.

`alert_project_horizon_calls` makes the alert look a little further ahead than
the call that crossed the tier: the request that will cross the threshold is
projected from the recent run rate, so the alert arrives with a few calls of
headroom rather than none.

---

## Dedup

The same alert does not fire twice inside `alert_dedup_ttl` (24 hours by
default). Without it, a budget sitting at 95% would fire on every single
request, and an endpoint that receives a webhook per request stops being
readable.

The dedup window is per **(tenant, tier)**, so one tenant crossing a threshold
does not silence another tenant's.

**The manager is built once per state, and shared by every transport.** It used
to be rebuilt per request by the gateway, which defeated the dedup entirely:
the same alert fired on every proxied request, because the manager that
remembered what it had already fired was a new one every time.

---

## The payload

The webhook body is JSON. It carries the tenant, the spend, the limit, the
tier that was crossed, and the ratio that crossed it:

```json
{
  "limit": 5000.0,
  "ratio": 0.8043,
  "tenant_id": "payments",
  "threshold": 0.8,
  "used": 4021.55
}
```

The event type is the `X-Backstop-Event` header, not a body field: it is one
of `threshold_crossed`, `budget_crossed` or `projected_exceeded`. A
`projected_exceeded` body also carries `calls_remaining` and `burn_per_call`.

---

## The signature

When `webhook_secret` is set, the request carries a signature header. The
signature covers the event id, the timestamp and the body, so the receiver can
tell the request came from this deployment, was not edited in flight, and was
not replayed from another event:

```
Webhook-Id: <hex>
Webhook-Timestamp: <unix seconds>
Webhook-Signature: v1=<hex digest>
```

The signed string is `f"{Webhook-Id}.{Webhook-Timestamp}."` followed by the raw
body bytes, HMAC-SHA256 with `webhook_secret`. The receiver recomputes it over
the **raw** body and compares in constant time. A signature over a
re-serialised body will not match, so read the body once, keep the bytes, and
verify against those.

---

## Delivery

Delivery is **fire-and-forget**. The alert is dispatched on a background
thread, so the request path is never blocked by a slow or dead endpoint.

The in-process sink retries a transient failure (5xx, 408, 429) a bounded
number of times with exponential backoff. An endpoint that answers a permanent
4xx is not retried; it is handed to the optional `dlq` callback and the next
endpoint is tried. The dedup stamp is written only after a delivery attempt, so
an alert is never silently swallowed by a pre-stamp race.

The trade is deliberate. A budget guard that blocks a request because a
webhook endpoint is slow is a guard that has become an outage, and the request
it was protecting is exactly the one it just delayed.

Delivery is still **not guaranteed** by the default sink: a process that exits
immediately after the request may not have sent the webhook yet, and the
in-process retries cannot outlive the process. If that matters, turn the
outbox on.

---

## Durable delivery, opt-in

Set `outbox_dir` and the same signed payload is journaled to disk **before the
first network call**:

```python
config = BackstopConfig(
    webhook_endpoints=["https://hooks.example.com/backstop"],
    webhook_secret="shared-secret",
    outbox_dir="/var/lib/backstop/outbox",
)
```

Each event is one line in `<outbox_dir>/outbox.ndjson`, carrying a stable
`delivery_id` that is reused as `Webhook-Id`, so a receiver can deduplicate a
retry. Every state transition appends another line (`pending`, `delivering`,
`delivered`, `retrying`, `dead_lettered`); a torn final line costs one record,
not the journal.

Retry what is still due — at start-up, on a cron tick, or by hand:

```bash
backstop outbox status --dir /var/lib/backstop/outbox
backstop outbox drain  --dir /var/lib/backstop/outbox --secret "$BACKSTOP_WEBHOOK_SECRET"
```

A permanent 4xx dead-letters the event, naming the endpoint that refused it.
Retryable failures leave a `retrying` record with a due time. The feature is
**off by default**: without `outbox_dir`, nothing is written and the sink
behaves exactly as it did before.

---

## What it does not do

- **It does not block anything.** An alert is information, not enforcement. A
  *ceiling* is what stops the spend.
- **It does not deliver exactly once.** The default sink is best-effort; the
  opt-in outbox is at-least-once for a record that is drained, and a receiver
  should deduplicate on `Webhook-Id`.
- **It does not know your on-call.** It posts to a URL. What happens next is
  yours.
