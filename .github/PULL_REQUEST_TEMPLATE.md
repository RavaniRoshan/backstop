## Summary

Describe the change and why it is needed. One change per pull request.

## Tests

- [ ] `pytest -m "not perf" -q`
- [ ] `pytest -m perf -q`, if timing-sensitive behaviour changed
- [ ] `ruff check src/ tests/`
- [ ] `BACKSTOP_TEST_REDIS_URL=... pytest tests/test_redis_budget.py -v`, if the money path changed
      (a skip means it did not run — see `CONTRIBUTING.md` for a server)
- [ ] `cd web && pnpm build && pnpm -r typecheck && pnpm verify && pnpm verify:workspace`, if `web/` changed
- [ ] Real OpenAI smoke test, if OpenAI SDK behavior changed
- [ ] Real Anthropic smoke test, if Anthropic SDK behavior changed
- [ ] Benchmark run, if latency or throughput changed

## Docs

- [ ] `CHANGELOG.md` has an entry under `## [Unreleased]`, if user-visible
- [ ] The owning document from `AGENTS.md` §8 is current
- [ ] `KNOWN_LIMITATIONS.md` removes any gap this closes, or adds one it opens

## Compatibility

- Provider SDK impact (which pinned versions you ran):
- Public API impact:
- Migration notes:

## Security And Privacy

- [ ] Does not send prompt payloads to external services by default
- [ ] Does not log secrets, prompts, or responses
- [ ] Budget enforcement failure behavior is explicit
