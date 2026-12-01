"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { faq } from "@/lib/content";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="faq" id="faq">
      <div className="shell faq-inner">
        <div className="faq-head" data-reveal>
          <h2>Common questions.</h2>
          <Link className="link-arrow" href="/docs/">
            Explore the docs
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="faq-list" data-reveal>
          {faq.map((item, index) => {
            const isOpen = open === index;
            return (
              <div
                className={`faq-item${isOpen ? " is-open" : ""}`}
                key={item.question}
              >
                <h3>
                  <button
                    type="button"
                    id={`faq-trigger-${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpen(isOpen ? null : index)}
                  >
                    <span>{item.question}</span>
                    <i aria-hidden="true" />
                  </button>
                </h3>
                <div
                  className="faq-panel"
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${index}`}
                >
                  <div>
                    <p>{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
