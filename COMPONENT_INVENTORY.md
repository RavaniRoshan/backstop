# Component Inventory

Ownership rule: a component lives in the app that renders it. `apps/site` and
`apps/console` never import each other; shared visual decisions live in
`packages/tokens`, `packages/typography`, `packages/motion` and `packages/icons`.
Styling comes from `packages/tokens/src/marketing.css` (public scope) or
`console.css` (`.app-theme` scope). No component ships its own color values.

## Shells

| Component | App | Responsibility |
|---|---|---|
| `site/Nav.tsx` | site | Header behavior: hide on scroll down, return on scroll up, near-top always visible. Owns mega-menu state and the mobile drawer. No scroll-progress line. |
| `site/MegaMenu.tsx` | site | Hover-opened mega panels for Product, Solutions and Resources, with click and keyboard fallbacks. Links come from published routes only. |
| `site/Footer.tsx` | site | Approved legacy-structure footer: brand block, four link columns, license line, version, theme control. |
| `site/ThemeToggle.tsx` | site | Light / dark / system control; writes the storage key `lib/theme.ts` reads. |
| `app/AppShell.tsx` | console | Console sidebar, topbar, breadcrumb, simulated-data chip, mobile drawer. |

## Landing sections

| Component | Responsibility |
|---|---|
| `site/Hero.tsx` | Headline, subhead, CTA pair, install command. |
| `site/HeroArt.tsx` | Enforcement visual inside the hero: terminal + runtime panel over the moonscape. |
| `site/StatStrip.tsx` | Four verified product facts. |
| `site/Ticker.tsx` | Scrolling capability ticker, paused under reduced motion. |
| `site/ProblemSection.tsx` | Runaway-agent failure modes in the site's editorial voice. |
| `site/FeatureBento.tsx` + `FeatureCard.tsx` | Render-style mosaic of the five capabilities, each linking to its product page; interactive cards switch on hover/focus. |
| `site/PipelineSection.tsx` | Request lifecycle diagram: wrap → admit → dispatch → record. |
| `site/BudgetSection.tsx` | Budget consumption illustration and copy. |
| `site/RuntimeSection.tsx` | Circuit breaker and concurrency states. |
| `site/Quickstart.tsx` | Install and first-run commands with copy affordance. |
| `site/UseCases.tsx` | Four solution cards derived from `lib/ecosystem.ts`. |
| `site/StackMarquee.tsx` | Wrapped clients, exporters and runtimes. |
| `site/ResourcesStrip.tsx` | Docs, benchmarks, architecture and security entry points. |
| `site/OpenSource.tsx` | License, version, install facts and contributing links. |
| `site/Faq.tsx` | Native `<details>` FAQ. |
| `site/Closing.tsx` | Final CTA block. |

## Page-level pieces

| Component | Responsibility |
|---|---|
| `site/PageHero.tsx` | Inner-page hero: eyebrow, title, lede, actions. |
| `site/ProductPageView.tsx` | Renders one capability page from `lib/ecosystem.ts`. |
| `site/SolutionPageView.tsx` | Renders one use-case page. |
| `site/ProviderPicker.tsx` | Provider tabs used by the integrations and quickstart surfaces. |
| `site/ScenarioCard.tsx` | Guardrail scenario card used by the demo section. |
| `site/SectionHead.tsx` | Shared section heading block. |
| `site/Reveal.tsx` | Intersection-based reveal wrapper; no-ops under reduced motion. |
| `site/ButtonLink.tsx` | Primary/ghost link styled as a button. |
| `site/Mark.tsx` | Logo mark. |

## Documentation

| Component | Responsibility |
|---|---|
| Blume docs shell | Vendor chrome: sidebar, search, TOC, pager, theme control, copy-as-markdown. Rendered by the `blume` integration from `.content/*.md`. |
| `site/DocsSide.tsx` | Grouped docs sidebar used where the marketing shell embeds docs. |
| `site/CodeBlock.tsx` + `CopyButton.tsx` | Plain `<pre>` block with a language label and a copy control. |

## Console

| Component | Responsibility |
|---|---|
| `app/PageHead.tsx` | Eyebrow, title, lede and chip row for every console view. |
| `app/StatusPill.tsx` | Single status vocabulary: outcome, breaker state, budget state, alert state, optional tone. |
| `app/RequestsExplorer.tsx` | Search, segmented outcome filter, provider select, sortable columns, selection detail, URL-synced filters. |
| `app/LiveTrace.tsx` | Deterministic replay of the fixture tail with Play / Pause / Step / Reset. |
| `app/BudgetMeters.tsx` | Token ceiling meters with remaining and used values. |
| `app/RequestChart.tsx` | Inline SVG allowed/blocked chart; no runtime chart library. |
| `app/Playground.tsx` | Simulator controls, decision log and generated config. |

## Data and logic

`apps/site/src/lib/`: `content.ts` (facts and copy), `ecosystem.ts` (product and
solution content), `site.ts` (published route manifest), `theme.ts`, `format.ts`,
`stack-icons.ts`.

`apps/console/src/lib/`: `telemetry.ts` (fixture data and the adapter shape),
`simulation.ts` (pure budget/admission arithmetic), `content.ts`, `theme.ts`,
`format.ts`, `link.tsx`.

## Deliberately absent

- No generic `Card`, `Button`, `Input` primitives. Each surface styles the two or three
  variants it uses; a shared primitive set would be a second design system.
- No component-library runtime (Base UI, Radix, shadcn) in the shipped bundles.
  Interactions use native elements plus the behaviors listed above.
- No Storybook. States are exercised by `scripts/verify.mjs` and screenshot review.
