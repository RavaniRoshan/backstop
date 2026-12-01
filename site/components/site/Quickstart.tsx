"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, FileCode2 } from "lucide-react";
import {
  installCommand,
  quickstartCode,
} from "@/lib/content";

type Provider = keyof typeof quickstartCode;

function highlighted(line: string) {
  const parts = line.split(
    /(#[^\n]*|"[^"]*"|\b(?:from|import|Backstop|OpenAI|Anthropic|budget)\b|\b50_000\b)/g,
  );

  return parts.map((part, index) => {
    let className: string | undefined;
    if (/^(from|import|budget)$/.test(part)) className = "syn-key";
    else if (part === "50_000") className = "syn-num";
    else if (/^(OpenAI|Anthropic|Backstop)$/.test(part)) className = "syn-class";
    else if (part.startsWith("#")) className = "syn-comment";
    else if (/^"/.test(part)) className = "syn-string";

    return (
      <span className={className} key={index}>
        {part}
      </span>
    );
  });
}

export function Quickstart() {
  const [provider, setProvider] = useState<Provider>("OpenAI");
  const [message, setMessage] = useState("");
  const code = quickstartCode[provider];
  const install = installCommand[provider];

  async function copy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(key);
    } catch {
      setMessage(`error-${key}`);
    }
    window.setTimeout(() => setMessage(""), 2000);
  }

  return (
    <section className="quick" id="quickstart">
      <div className="shell quick-inner">
        <div className="quick-copy" data-reveal="left">
          <h2>
            Wrap your client.
            <br />
            Set a ceiling.
          </h2>
          <p>
            Install the Python SDK, then wrap your existing client. Keep making
            requests through the same SDK methods; the ceiling applies before
            dispatch.
          </p>
          <Link className="link-arrow" href="/docs/">
            Open the quickstart
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="example" data-reveal="right">
          <div className="provider-bar" aria-label="SDK provider">
            {(Object.keys(quickstartCode) as Provider[]).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={provider === name}
                onClick={() => {
                  setProvider(name);
                  setMessage("");
                }}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="install-row">
            <code>
              <b>$</b> {install}
            </code>
            <button
              type="button"
              className="icon-button"
              aria-label="Copy install command"
              data-copied={message === "install" ? "true" : undefined}
              onClick={() => copy(install, "install")}
            >
              {message === "install" ? <Check size={15} /> : <Copy size={15} />}
            </button>
          </div>

          <div className="file-name">
            <FileCode2 size={14} />
            agent.py
            <button
              type="button"
              className="icon-button"
              aria-label="Copy Python example"
              data-copied={message === "code" ? "true" : undefined}
              onClick={() => copy(code, "code")}
            >
              {message === "code" ? <Check size={15} /> : <Copy size={15} />}
            </button>
          </div>

          <pre className="python-code" key={provider}>
            <code>
              {code.split("\n").map((line, index) => (
                <span className="code-line" key={index}>
                  <i aria-hidden="true">{index + 1}</i>
                  <span>{highlighted(line)}</span>
                </span>
              ))}
            </code>
          </pre>

          <div className="copy-status" role="status" aria-live="polite">
            {message &&
              (message.startsWith("error")
                ? "Select the command to copy it manually."
                : "Copied to clipboard")}
          </div>
        </div>
      </div>
    </section>
  );
}
