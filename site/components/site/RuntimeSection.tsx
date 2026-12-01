"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Visibility } from "@/src/scenes/Visibility";

export function RuntimeSection() {
  const [view, setView] = useState<"dashboard" | "ledger">("dashboard");

  return (
    <section className="dark-band" id="runtime">
      <div className="shell dark-inner">
        <div className="dark-copy" data-reveal="left">
          <h2>See where the budget goes.</h2>
          <p>
            Watch enforcement as it happens, or turn completed calls into a
            spending record for each team. The dashboard reads the process it
            runs in; the ledger writes one priced record per request.
          </p>

          <div className="dark-switch" aria-label="Runtime view">
            <button
              type="button"
              aria-pressed={view === "dashboard"}
              onClick={() => setView("dashboard")}
            >
              Runtime dashboard
            </button>
            <button
              type="button"
              aria-pressed={view === "ledger"}
              onClick={() => setView("ledger")}
            >
              Spend ledger
            </button>
          </div>

          <Link className="link-arrow link-arrow--light" href="/runtime/">
            Open the interactive dashboard
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="dark-visual" data-reveal="right">
          <Visibility view={view} />
        </div>
      </div>
    </section>
  );
}
