"""One Python agent run, bounded — the OpenAI Agents SDK recipe.

The whole integration is four lines: wrap the client, build a model on it, name
the run, and let the run's normal ``try``/``except`` handle the stop.

The cap here is a dollar one (``budget_usd``), because the failure this recipe
is for is a run that keeps spending. A token cap works the same way: pass
``budget=...`` instead.

Run it::

    pip install 'backstop-ai[agents]'
    OPENAI_API_KEY=... python examples/openai_agents_budget.py

Without a key the example exits before importing the SDK, so it is safe to run
in CI as a syntax check.
"""
from __future__ import annotations

import asyncio
import os
from decimal import Decimal


async def main() -> None:
    if not os.environ.get("OPENAI_API_KEY"):
        raise SystemExit("Set OPENAI_API_KEY to run this example.")

    from agents import Agent, Runner
    from openai import AsyncOpenAI

    from backstop.adapters.openai_agents import (
        chat_completions_model,
        run_scope,
        wrap_client,
    )
    from backstop.exceptions import BudgetExceededError

    model_name = os.environ.get("OPENAI_MODEL", "gpt-4.1-mini")

    # The one wrapped client every run shares. Its transport is where the
    # decision is made, before the request reaches the provider.
    client = wrap_client(AsyncOpenAI(), budget_usd=Decimal("0.05"))
    agent = Agent(
        name="research",
        instructions="Answer in one short sentence.",
        model=chat_completions_model(model_name, client),
    )

    try:
        with run_scope("research-42", agent="research"):
            result = await Runner.run(agent, "Name the capital of France.", max_turns=5)
    except BudgetExceededError as exc:
        # The run's next covered call did not fit. Nothing was sent for it.
        print(f"run stopped: {exc}")
        return

    print(result.final_output)


if __name__ == "__main__":
    asyncio.run(main())
