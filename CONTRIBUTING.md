# Contributing

Thanks for helping improve Backstop. It is an in-process runtime guard for AI
workloads — token and dollar budgets, circuit breaking, adaptive concurrency,
priority admission, shadow mode, a spend ledger and observability — shipped as a
Python package, a partial TypeScript port, and a web ecosystem in one repository.

**Read [`AGENTS.md`](AGENTS.md) before your first change.** It is the operating
contract: hard boundaries, the web verification gate, and the rule that a
feature is not finished until its owning document is current. This file covers
setup and process; `AGENTS.md` covers invariants.

## Where things live

| Path | What it is |
| --- | --- |
| `src/backstop/` | The Python runtime — the product |
| `tests/` | The Python test suite |
| `ts/backstop/` | TypeScript port (partial, OpenAI-only today) |
| `docs/` | Documentation sources; the site copies these at build time |
| `web/` | pnpm workspace: marketing site, docs, playground, runtime console |
| `benchmarks/`, `observability/`, `examples/`, `usecases/` | Reproducible inputs, rules and demos |
| `AGENTS.md` | Engineering invariants and the verification gate |
| `MAINTAINERS.md` | Who decides what, review/merge rules, release process |
| `KNOWN_LIMITATIONS.md` | Honest list of gaps, each with an owner and first fix |
| `TEST_REPORT.md` | What was run, with commands and results |

If you are changing behaviour, the document that owns it is listed in
`AGENTS.md` §8. Update that document in the same pull request.

## Python setup

Python 3.10–3.13 are supported; CI runs the matrix.

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -e ".[test,metrics,anthropic,redis]"
pytest -m "not perf" -q
```

Add `otel`, `fastapi` or `tokenizers` to the extras if you are touching those
paths. The `extras` CI job installs all of them, so a change that only works
with one installed is incomplete.

### Test markers

| Marker | Meaning |
| --- | --- |
| *(none)* | The default suite. Mock transports, no network. |
| `perf` | Measures wall-clock time. Run **without** coverage instrumentation — instrumentation changes the cost it measures. |
| `real_openai` | Opt-in, needs `OPENAI_API_KEY`. Never runs in CI. |
| `real_anthropic` | Opt-in, needs `ANTHROPIC_API_KEY`. Never runs in CI. |

```bash
pytest -m "not perf" -q
pytest -m perf -q
pytest -m "not real_openai and not real_anthropic" -q   # everything keyless
```

## The shared budget needs a real Redis

`tests/test_redis_budget.py` talks to a live server because the point is the
Lua that settles two processes against one key — a mock would prove nothing. It
**skips** when no server answers, and CI fails on that skip.

Any of these works:

```bash
# Docker
docker run --rm -d -p 6379:6379 --name backstop-redis redis:7

# A distro package where you have root
sudo apt-get install -y redis-server && redis-server --daemonize yes

# No root: unpack the .deb somewhere writable
mkdir -p /tmp/redis-install && cd /tmp/redis-install
apt-get download redis-server redis-tools liblzf1 libjemalloc2
for d in *.deb; do dpkg-deb -x "$d" root; done
mkdir -p data
LD_LIBRARY_PATH=/tmp/redis-install/root/usr/lib/x86_64-linux-gnu \
  /tmp/redis-install/root/usr/bin/redis-server --port 6399 --save '' \
  --appendonly no --dir /tmp/redis-install/data --daemonize yes \
  --logfile /tmp/redis-install/redis.log
```

Then point the tests at it:

```bash
BACKSTOP_TEST_REDIS_URL=redis://127.0.0.1:6379/0 pytest tests/test_redis_budget.py -v
```

The default is `redis://127.0.0.1:6379/15`, so a shared server is not disturbed
by a key left behind. Each test uses its own key and deletes it.

## TypeScript port

```bash
cd ts/backstop
npm ci
npm run build
npm test
```

It is a deliberately partial port. Do not describe it as parity in code, docs or
the site; `KNOWN_LIMITATIONS.md` and the README say what it covers.

## Web

The workspace has its own rules and its own gate. From `web/`:

```bash
pnpm install --frozen-lockfile
pnpm build          # first: the site's `blume:*` modules are generated here
pnpm -r typecheck
pnpm verify
pnpm verify:workspace
```

`AGENTS.md` §4–§6 covers the demo/live split, tokens, theme and console
architecture. Do not duplicate that guidance here — read it there. Two rules
worth repeating because they are easy to break:

- Fixture sentinels must never appear in a live bundle; `pnpm verify:workspace`
  enforces it.
- `web/dist` and the per-app `dist/` directories are build output. Never
  hand-edit them.

## What CI runs

A green `build` job is the gate; it needs every other job.

| Job | What it covers |
| --- | --- |
| `test` | Python 3.10–3.13 × pinned/newest OpenAI and Anthropic SDKs |
| `coverage` | Whole suite with `--cov-fail-under=80`, then `perf` uninstrumented |
| `extras` | The full suite with `redis`, `otel`, `fastapi`, `tokenizers` installed |
| `shared-budget` | `tests/test_redis_budget.py` against a `redis:7` service; **fails if any test skips** |
| `typecheck`, `ts-backstop` | The TypeScript port builds and tests |
| `security` | Dependency and secret scanning |
| `site` | The real pnpm workspace: typecheck, build, route and fixture gates |
| `wheel` | Installs the built wheel into an empty venv and runs `backstop verify --strict` from outside the checkout |
| `build` | Aggregates the above, signs artifacts, and publishes on a `v*` tag |

If you cannot run a check locally, say so in the pull request rather than
claiming it passed.

## Pull request checklist

- One change per PR. Unrelated cleanup belongs in its own PR.
- New behaviour has a test, or the PR explains why a test is not practical.
- The failure mode is tested, not only the happy path. For budget changes:
  what happens at zero, at the ceiling, when the provider errors, and when two
  requests settle at once.
- Public docs, `KNOWN_LIMITATIONS.md` and `CHANGELOG.md` are updated when a
  user-visible behaviour changes. Add changelog entries under `## [Unreleased]`,
  newest subsection first.
- Security and privacy implications are called out. Prompt payloads must not be
  sent anywhere by default; metrics must not carry high-cardinality labels.
- Provider SDK compatibility impact is described (which pinned versions you
  tested, and whether exception types survive the SDK's own wrapping).
- The PR body says what you ran and what you did not.

Commit messages follow the existing conventional style, scoped to the area:
`fix(runtime): …`, `test(ledger): …`, `docs: …`, `feat(web): …`.

## Real provider tests

```bash
export OPENAI_API_KEY="..."
pytest -m real_openai

export ANTHROPIC_API_KEY="..."
pytest -m real_anthropic
```

These cost money and are never run in CI. Keep the prompts small.

Do not put real API keys, prompts, responses, customer data, tenant names or
request IDs in issues, tests, fixtures, screenshots or logs. If you need to show
a real trace, redact it the way `backstop incident` redacts: structure and
outcomes, no payloads.

## Security reports

Do not open a public issue with exploit details. Follow
[`SECURITY.md`](SECURITY.md).

## Releasing

Maintainer-only. The process — version locations, the pre-tag checks, the tag,
and what to verify afterwards — is in [`MAINTAINERS.md`](MAINTAINERS.md).

## Code of conduct

Participation is covered by [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
