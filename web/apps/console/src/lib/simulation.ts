export type SimOutcome = "allowed" | "queued" | "blocked" | "circuit_open";

export type SimBreakerState = "closed" | "open" | "half-open";

export type SimConfig = {
  budgetTokens: number;
  requests: number;
  tokensPerRequest: number;
  concurrency: number;
  /** Chance a dispatched provider call fails, in percent. 0 disables failures. */
  failureRate: number;
  breakerThreshold: number;
};

export type SimEvent = {
  index: number;
  outcome: SimOutcome;
  detail: string;
  tokensAfter: number;
  /** State at the moment of the decision, as shown in the log. */
  breaker: SimBreakerState;
  /** State carried into the next call. */
  breakerAfter: SimBreakerState;
};

export type SimResult = {
  events: SimEvent[];
  allowed: number;
  queued: number;
  blocked: number;
  circuitOpen: number;
  tokensUsed: number;
  remaining: number;
  breaker: SimBreakerState;
  budgetPercent: number;
};

export const defaultConfig: SimConfig = {
  budgetTokens: 50_000,
  requests: 60,
  tokensPerRequest: 2_000,
  concurrency: 4,
  failureRate: 0,
  breakerThreshold: 5,
};

export const presets: { id: string; label: string; hint: string; config: SimConfig }[] = [
  {
    id: "runaway",
    label: "Runaway loop",
    hint: "A retry loop spends the ceiling, then calls are blocked before dispatch.",
    config: defaultConfig,
  },
  {
    id: "outage",
    label: "Provider outage",
    hint: "Six in ten calls fail; three consecutive failures open the breaker and later calls fail fast.",
    config: {
      budgetTokens: 200_000,
      requests: 48,
      tokensPerRequest: 1_200,
      concurrency: 6,
      failureRate: 60,
      breakerThreshold: 3,
    },
  },
  {
    id: "tight",
    label: "Tight ceiling",
    hint: "A small budget with two slots in flight: most calls never reach the network.",
    config: {
      budgetTokens: 20_000,
      requests: 40,
      tokensPerRequest: 900,
      concurrency: 2,
      failureRate: 0,
      breakerThreshold: 5,
    },
  },
];

const number = new Intl.NumberFormat("en-US");

function fmt(value: number) {
  return number.format(value);
}

/** Rejected calls between opening and the single half-open probe. */
const PROBE_DELAY = 3;

/** Deterministic PRNG so the same config always produces the same run. */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(config: SimConfig) {
  return (
    config.budgetTokens * 31 +
    config.requests * 17 +
    config.tokensPerRequest * 13 +
    config.concurrency * 7 +
    config.failureRate * 3 +
    config.breakerThreshold
  );
}

export function runSimulation(config: SimConfig): SimResult {
  const events: SimEvent[] = [];
  const random = mulberry32(seedOf(config));
  let tokensUsed = 0;
  let breaker: SimBreakerState = "closed";
  let consecutiveFailures = 0;
  let cooldownLeft = 0;
  let allowed = 0;
  let queued = 0;
  let blocked = 0;
  let circuitOpen = 0;

  for (let index = 0; index < config.requests; index += 1) {
    const ordinal = index + 1;

    if (tokensUsed + config.tokensPerRequest > config.budgetTokens) {
      blocked += 1;
      events.push({
        index: ordinal,
        outcome: "blocked",
        detail: `Budget would exceed the ${fmt(config.budgetTokens)}-token ceiling.`,
        tokensAfter: tokensUsed,
        breaker,
        breakerAfter: breaker,
      });
      continue;
    }

    if (breaker === "open") {
      if (cooldownLeft > 0) {
        cooldownLeft -= 1;
        circuitOpen += 1;
        events.push({
          index: ordinal,
          outcome: "circuit_open",
          detail: `Breaker open — rejected in-process, probe in ${cooldownLeft + 1}.`,
          tokensAfter: tokensUsed,
          breaker,
          breakerAfter: breaker,
        });
        continue;
      }
      breaker = "half-open";
    }

    const probe = breaker === "half-open";

    tokensUsed += config.tokensPerRequest;

    const slot = index % config.concurrency;
    const waits = index >= config.concurrency;
    const fails = config.failureRate > 0 && random() * 100 < config.failureRate;

    if (waits) {
      queued += 1;
    } else {
      allowed += 1;
    }

    let detail: string;
    if (probe) {
      detail = "Half-open probe sent to the provider.";
    } else if (waits) {
      detail = `Queued for a slot, then admitted (slot ${slot + 1} of ${config.concurrency}).`;
    } else {
      detail = `Admitted immediately (slot ${slot + 1} of ${config.concurrency}).`;
    }

    if (fails) {
      consecutiveFailures += 1;
      if (probe) {
        detail += " Probe failed — breaker reopened.";
        breaker = "open";
        cooldownLeft = PROBE_DELAY;
      } else {
        detail += ` Provider call failed (${consecutiveFailures}/${config.breakerThreshold}).`;
        if (consecutiveFailures >= config.breakerThreshold) {
          breaker = "open";
          cooldownLeft = PROBE_DELAY;
          detail += " Breaker opened.";
        }
      }
    } else {
      consecutiveFailures = 0;
      if (probe) {
        detail += " Probe succeeded — breaker closed.";
        breaker = "closed";
      }
    }

    events.push({
      index: ordinal,
      outcome: waits ? "queued" : "allowed",
      detail,
      tokensAfter: tokensUsed,
      breaker: probe ? "half-open" : breaker,
      breakerAfter: breaker,
    });
  }

  const budgetPercent =
    config.budgetTokens > 0
      ? Math.min(100, Math.round((tokensUsed / config.budgetTokens) * 100))
      : 0;

  return {
    events,
    allowed,
    queued,
    blocked,
    circuitOpen,
    tokensUsed,
    remaining: Math.max(0, config.budgetTokens - tokensUsed),
    breaker,
    budgetPercent,
  };
}

/** Stats for the prefix of a run that playback has revealed so far. */
export function sliceResult(
  result: SimResult,
  visible: number,
  budgetTokens: number,
): SimResult {
  const events = result.events.slice(0, Math.max(0, visible));
  const last = events[events.length - 1];
  const tokensUsed = last ? last.tokensAfter : 0;
  let allowed = 0;
  let queued = 0;
  let blocked = 0;
  let circuitOpen = 0;

  for (const event of events) {
    if (event.outcome === "allowed") allowed += 1;
    else if (event.outcome === "queued") queued += 1;
    else if (event.outcome === "blocked") blocked += 1;
    else circuitOpen += 1;
  }

  return {
    events,
    allowed,
    queued,
    blocked,
    circuitOpen,
    tokensUsed,
    remaining: Math.max(0, budgetTokens - tokensUsed),
    breaker: last ? last.breakerAfter : "closed",
    budgetPercent:
      budgetTokens > 0 ? Math.min(100, Math.round((tokensUsed / budgetTokens) * 100)) : 0,
  };
}
