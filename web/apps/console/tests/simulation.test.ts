import assert from "node:assert/strict";
import test from "node:test";
import { runSimulation, sliceResult, type SimConfig } from "../src/lib/simulation.ts";
import { formatNumber, percentOf } from "../src/lib/format.ts";

const base: SimConfig = {
  budgetTokens: 10_000,
  requests: 10,
  tokensPerRequest: 2_000,
  concurrency: 2,
  failureRate: 0,
  breakerThreshold: 3,
};

test("a budget ceiling admits what fits and blocks the rest", () => {
  const result = runSimulation(base);
  assert.equal(result.allowed, 2);
  assert.equal(result.queued, 3);
  assert.equal(result.blocked, 5);
  assert.equal(result.tokensUsed, 10_000);
  assert.equal(result.remaining, 0);
  assert.equal(result.budgetPercent, 100);
  assert.equal(result.events[5]?.outcome, "blocked");
});

test("requests beyond the concurrency window are queued, not dropped", () => {
  const result = runSimulation({ ...base, budgetTokens: 1_000_000, requests: 5 });
  assert.equal(result.allowed, 2);
  assert.equal(result.queued, 3);
  assert.match(result.events[4]?.detail ?? "", /Queued for a slot/);
});

test("a provider outage opens the breaker and fails fast in-process", () => {
  const result = runSimulation({
    ...base,
    budgetTokens: 1_000_000,
    requests: 8,
    failureRate: 100,
    breakerThreshold: 2,
  });
  assert.equal(result.breaker, "open");
  assert.ok(result.circuitOpen >= 3);
  assert.equal(result.blocked, 0);
  assert.equal(result.tokensUsed, result.allowed * base.tokensPerRequest + result.queued * base.tokensPerRequest);
});

test("the same configuration always produces the same run", () => {
  const first = runSimulation({ ...base, failureRate: 37 });
  const second = runSimulation({ ...base, failureRate: 37 });
  assert.deepEqual(first, second);
});

test("sliceResult reports the revealed prefix only", () => {
  const full = runSimulation(base);
  const partial = sliceResult(full, 3, base.budgetTokens);
  assert.equal(partial.events.length, 3);
  assert.equal(partial.allowed + partial.queued, 3);
  assert.equal(partial.tokensUsed, 6_000);
  assert.equal(partial.remaining, 4_000);
});

test("formatting is stable for live values and honest about missing ones", () => {
  assert.equal(formatNumber(1200), "1,200");
  assert.equal(formatNumber(null), "—");
  assert.equal(formatNumber(undefined), "—");
  assert.equal(percentOf(50, 200), "25%");
  assert.equal(percentOf(10, 0), "0%");
});
