# Component Inventory

Ownership rule: a component lives in the scope that renders it. `components/site` and
`components/app` never import each other; shared facts live in `lib/`. Styling comes from
`app/globals.css` (site scope) or `app/app-theme.css` (`.app-theme` scope) — no component
ships its own color values.

## Shells

| Component | Scope | Responsibility |
|---|---|---|
| `site/Nav.tsx` | site | Header behavior: hide on scroll down, return on scroll up, near-top always visible. Owns mega-menu state and the mobile drawer. |
| `site/MegaMenu.tsx` | site | Hover/click mega panels for Product, Solutions and Resources. Links come from published routes only. |
| `site/Footer.tsx` | site | Legacy-structure footer: four link columns, theme control, brand block. |
| `site/ThemeToggle.tsx` | site | Light / dark / system control; writes the same storage key `lib/theme.ts` reads. |
| `app/AppShell.tsx` | app | Console sidebar, topbar, breadcrumb, simulated-data chip, mobile drawer. |

## Landing sections

| Component | Responsibility |
|---|---|
| `site/Hero.tsx` | Headline, subhead, CTA pair, install command. |
| `site/HeroArt.tsx` | Static enforcement visual inside the hero card. |
| `site/StatStrip.tsx` | Four verified product facts. |
| `site/Ticker.tsx` | Scrolling capability ticker (paused under reduced motion). |
| `site/ProblemSection.tsx` | Runaway-agent failure modes, in the site's editorial voice. |
| `site/FeatureBento.tsx` + `FeatureCard.tsx` | Render-style mosaic of the five capabilities, each linking to its product page. |
| `site/PipelineSection.tsx` | Request lifecycle diagram: wrap → admit → dispatch → record. |
| `site/BudgetSection.tsx` | Budget consumption illustration and copy. |
| `site/RuntimeSection.tsx` | Circuit breaker / concurrency states. |
| `site/Quickstart.tsx` | Install and first-run commands with copy affordance. |
| `site/UseCases.tsx` | Four solution cards derived from `lib/ecosystem.ts`. |
| `site/StackMarquee.tsx` | Wrapped clients, exporters and runtimes. Icons from `lib/stack-icons.ts`. |
| `site/ResourcesStrip.tsx` | Docs, benchmarks, architecture, security entry points. |
| `site/OpenSource.tsx` | License, version, install facts and contributing links. |
| `site/Faq.tsx` | Native `<details>` FAQ. |
| `site/Closing.tsx` | Final CTA block. |

## Page-level pieces

| Component | Responsibility |
|---|---|
| `site/PageHero.tsx` | Inner-page hero (eyebrow, title, lede, actions). |
| `site/ProductPageView.tsx` | Renders one capability page from `lib/ecosystem.ts`. |
| `site/SolutionPageView.tsx` | Renders one use-case page. |
| `site/ScenarioCard.tsx` | Guardrail scenario card used by the demo section. |
| `site/SectionHead.tsx` | Shared section heading block. |
| `site/Reveal.tsx` | Intersection-based reveal wrapper; no-ops under reduced motion. |
| `site/ButtonLink.tsx` | Primary/ghost link styled as a button. |
| `site/Mark.tsx` | Logo mark. |

## Documentation

| Component | Responsibility |
|---|---|
| `site/DocArticle.tsx` | Renders a parsed doc: crumbs, lede, body HTML, TOC, pager. |
| `site/DocsSide.tsx` | Grouped sidebar from `getDocGroups()`. |
| `site/DocsSearch.tsx` | Client-side filter over the static doc manifest; keyboard navigable. |
| `site/CodeBlock.tsx` + `CopyButton.tsx` | Plain `<pre>` block with a language label and a copy control. No syntax highlighter is bundled. |

## Console

| Component | Responsibility |
|---|---|
| `app/PageHead.tsx` | Eyebrow, title, lede and chip row for every console view. |
| `app/StatusPill.tsx` | Single status vocabulary (outcome, breaker state, budget state, alert state). |
| `app/RequestsExplorer.tsx` | Search, segmented outcome filter, provider select, sortable columns, selection detail, URL-synced filters. |
| `app/LiveTrace.tsx` | Deterministic replay of the fixture tail with Play / Pause / Step / Reset. |
| `app/BudgetMeters.tsx` | Token ceiling meters with remaining and used values. |
| `app/RequestChart.tsx` | Inline SVG allowed/blocked chart, no runtime chart library. |
| `app/Playground.tsx` | Simulator controls, log and generated config; results from `lib/simulation.ts`. |

## Data and logic

`lib/` holds every non-visual decision: `content.ts` (facts and copy), `ecosystem.ts`
(product and solution content), `docs.ts` (markdown loader, TOC, retired routes),
`routes.ts` (published route manifest), `simulation.ts` (pure budget simulation),
`telemetry.ts` (`TelemetryAdapter` + the simulated adapter), `format.ts`, `theme.ts`,
`site.ts`, `stack-icons.ts`.

## Deliberately absent

- No generic `Card`, `Button`, `Input` primitives. Each surface styles the two or three
  variants it actually uses; a shared primitive set would be a second design system.
- No component library runtime (Base UI, Radix, shadcn). Interactions are native elements
  plus the handful of behaviors listed above.
- No Storybook. States are exercised in `verify-web.py` and by screenshot review.
