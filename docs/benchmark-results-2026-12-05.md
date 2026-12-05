# Backstop control-path overhead, ledger off and on — 2026-12-05

The 2026-10-20 snapshot measured the guardrail as it ships — the spend ledger
is off by default. This snapshot measures **both settings on the same host, in
the same session**, so the ledger's share of the overhead is a measurement
rather than an estimate. It does not replace the earlier snapshot: different
host, different SDK versions, and the command now has a `--ledger` flag.

## Command

```bash
PYTHONPATH=src python3 benchmarks/local_overhead.py --requests 2000 --ledger off
PYTHONPATH=src python3 benchmarks/local_overhead.py --requests 2000 --ledger on
```

Each command was run three times, alternately, and the three runs are reported
below. `--ledger on` sets `ledger_enabled=True` with no `ledger_path`, so the
sink is the in-memory ring — a file is never opened and no bytes leave the
process.

## Conditions

- **Host:** Linux-6.18.58.1-microsoft-standard-WSL2-x86_64-with-glibc2.39 (x86_64)
- **Python:** CPython 3.12.3
- **Packages:** httpx 0.28.1, openai 3.65.0, anthropic 0.116.0, prometheus-client 0.26.0
- **Transport:** local `httpx.MockTransport`, no network
- **Requests per payload:** 2,000 for each of the two payload sizes, per run
- **Fixture:** `benchmarks/local_overhead.py` — a deterministic 94-byte and 4 KB
  `chat.completions` body per index, plus a mock provider that returns a fixed
  200 response

## The numbers

Overhead is the Backstop-wrapped p50 minus the direct p50 for the same payload
in the same run.

### Ledger off (the shipped default)

| Run | 94 B p50 | 4 KB p50 |
|---|---:|---:|
| 1 | 0.1155 ms | 0.1420 ms |
| 2 | 0.1298 ms | 0.1232 ms |
| 3 | 0.1196 ms | 0.1259 ms |
| **median** | **0.1196 ms** | **0.1259 ms** |

### Ledger on

| Run | 94 B p50 | 4 KB p50 |
|---|---:|---:|
| 1 | 0.2519 ms | 0.3780 ms |
| 2 | 0.2550 ms | 0.2696 ms |
| 3 | 0.2732 ms | 0.2657 ms |
| **median** | **0.2550 ms** | **0.2696 ms** |

### What the ledger costs at p50

| Payload | Ledger off (median) | Ledger on (median) | Ledger share |
|---|---:|---:|---:|
| 94 B | 0.1196 ms | 0.2550 ms | ≈ 0.135 ms |
| 4096 B | 0.1259 ms | 0.2696 ms | ≈ 0.144 ms |

## Reading these

**The ledger roughly doubles the control-path overhead at p50 on this host.**
That is consistent with what the code does: with the ledger on, the transport
prices every request against the bundled catalog and writes a spend event, in
addition to the reservation, admission gate, reconciliation and metrics the
guardrail always performs. The ledger is opt-in for that reason, and
`backstop verify`'s internal p99 bound runs on the default (ledger off).

**Tail latency is noisier than p50.** The p95/p99 columns in a single run moved
by more than 2× across runs on an idle WSL2 desktop — the ledger-on 94 B p99,
for example, ranged 0.52–0.82 ms over three runs. Do not quote a single run's
tail as a property of the code; run three and report the spread, as above.

**Not comparable to 2026-10-20.** That snapshot measured `openai` 2.46.0 on a
different WSL2 kernel and did not toggle the ledger; its 0.097 ms 94-byte
figure is not the same quantity as the 0.1196 ms here. Both are real
measurements of their own conditions. Only the off-versus-on pair above is a
like-for-like comparison.

**These are mock-provider numbers.** No model latency, no network, no
concurrency above a single sequential loop. They describe the guardrail's own
work; they say nothing about throughput under a real workload, which is what a
pilot should measure on its own traffic.

**Re-measure it yourself.** The script prints the host, interpreter, package
versions and both payload sizes with every run. Copy the output into a dated
`docs/benchmark-results-<date>.md` rather than overwriting this file, so a
regeneration is a reviewable diff.
