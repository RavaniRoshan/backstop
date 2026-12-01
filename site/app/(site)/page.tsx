import type { Metadata } from "next";
import { Hero } from "@/components/site/Hero";
import { StatStrip } from "@/components/site/StatStrip";
import { Ticker } from "@/components/site/Ticker";
import { FeatureBento } from "@/components/site/FeatureBento";
import { ProblemSection } from "@/components/site/ProblemSection";
import { UseCases } from "@/components/site/UseCases";
import { OpenSource } from "@/components/site/OpenSource";
import { PipelineSection } from "@/components/site/PipelineSection";
import { BudgetSection } from "@/components/site/BudgetSection";
import { RuntimeSection } from "@/components/site/RuntimeSection";
import { Quickstart } from "@/components/site/Quickstart";
import { StackMarquee } from "@/components/site/StackMarquee";
import { ResourcesStrip } from "@/components/site/ResourcesStrip";
import { Faq } from "@/components/site/Faq";
import { Closing } from "@/components/site/Closing";
import { REPO, VERSION } from "@/lib/content";

export const metadata: Metadata = {
  title: { absolute: "Hard limits for AI agents — Backstop" },
  description:
    "Stop runaway LLM calls before they reach your provider. Backstop enforces token and dollar budgets inside your OpenAI or Anthropic client with one wrap call.",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Backstop",
  description:
    "In-process token and dollar budgets, circuit breaking, priority admission and a spend ledger for OpenAI and Anthropic SDK clients.",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Linux, macOS, Windows",
  softwareVersion: VERSION.replace(/^v/, ""),
  programmingLanguage: "Python",
  license: "https://opensource.org/licenses/MIT",
  codeRepository: REPO,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <StatStrip />
      <Ticker />
      <ProblemSection />
      <FeatureBento />
      <PipelineSection />
      <BudgetSection />
      <RuntimeSection />
      <Quickstart />
      <UseCases />
      <StackMarquee />
      <ResourcesStrip />
      <OpenSource />
      <Faq />
      <Closing />
    </>
  );
}
