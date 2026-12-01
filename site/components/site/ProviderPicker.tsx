"use client";

import { useState } from "react";
import { CodeBlock } from "./CodeBlock";
import { installCommand, quickstartCode } from "@/lib/content";

type Provider = keyof typeof installCommand;

const providers: Provider[] = ["OpenAI", "Anthropic"];

export function ProviderPicker() {
  const [provider, setProvider] = useState<Provider>("OpenAI");

  return (
    <div className="provider-picker" data-reveal>
      <div className="provider-tabs" aria-label="Choose a provider">
        {providers.map((item) => (
          <button
            key={item}
            type="button"
            className="provider-tab"
            aria-pressed={provider === item}
            onClick={() => setProvider(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="provider-code">
        <CodeBlock code={installCommand[provider]} label="Shell" />
        <CodeBlock
          code={quickstartCode[provider]}
          label={`Python · ${provider}`}
        />
      </div>
      <p className="provider-note">
        The Anthropic path installs the extra, then takes the same wrap call.
      </p>
    </div>
  );
}
