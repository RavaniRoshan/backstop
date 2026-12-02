# Component Inventory

Ownership rule: a component lives in the app that renders it. `apps/site` and
`apps/console` never import each other; shared visual decisions live in
`packages/tokens`, `packages/typography` and `packages/icons`.
Styling comes from `packages/tokens/src/marketing.css` (public scope) or
`console.css` (`.app-theme` scope). No component ships its own color values.

## Shells

| Component | App | Responsibility |
|---|---|---|
| `site/Nav.tsx` | site | Header behavior: hide on scroll down, return on scroll up, near-top always visible. Owns mega-menu state and the mobile drawer. No scroll-progress line. |
| `site/MegaMenu.tsx` | site | Hover-opened mega panels for Product, Solutions and Resources, with click and keyboard fallbacks. Links come from published routes only. |
| `site/Footer.tsx` | site | Approved legacy-structure footer: brand block, four link columns, license line, version, theme control. |
| `site/ThemeToggle.tsx` | site | Light / dark / system control; writes the storage key `lib/theme.ts` reads. |
| `app/AppShell.tsx` | console | Console sidebar, topbar, breadcrumb, connection badge, mobile drawer, Motion page wrapper, lazy sonner `Toaster`, lazy palette mount. |
| `app/CommandPalette.tsx` | console | Base UI `Dialog` + cmdk palette: Cmd/Ctrl+K, `/` outside inputs, `app:command-open` event, grouped console and guide routes, client-side navigation. |
| `app/CommandPaletteTrigger.tsx` | console | Topbar trigger for the palette; the palette itself is lazy-loaded. |
| `app/ConnectRuntime.tsx` | console | Base UI `Dialog` for the live transport: endpoint and bearer token, connect/disconnect, error display. Writes `localStorage` only; never transmits on its own. |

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
| `app/RequestsExplorer.tsx` | TanStack Table v8 (`useReactTable`) over the fixture: global search, outcome/provider column filters, sortable headers, selection detail, URL-synced filters; provider filter is a Base UI `Select`; reset fires a sonner toast. |
| `app/LiveTrace.tsx` | Deterministic replay of the fixture tail with Play / Pause / Step / Reset; replay reports through sonner. |
| `app/BudgetMeters.tsx` | Token ceiling meters with remaining and used values. |
| `app/TrafficChart.tsx` | uPlot allowed/blocked time series; reads console CSS variables, rebuilds on theme change, exposes a textual summary. Used by `/dashboard/analytics/`. |
| `app/Playground.tsx` | Simulator controls, decision log and generated config; config export confirms through sonner. |

## Data and logic

`apps/site/src/lib/`: `content.ts` (facts and copy), `ecosystem.ts` (product and
solution content), `releases.ts` (the release timeline rendered at `/changelog/`,
mirroring `CHANGELOG.md`), `site.ts` (site origin helpers), `theme.ts`, `format.ts`,
`stack-icons.ts`.

`apps/console/src/lib/`: `telemetry.ts` (shared adapter surface and types),
`simulation.ts` (pure budget/admission arithmetic), `nav.ts` (console section
manifest shared by the sidebar and palette), `preferences.ts` (browser-local
density and reduced-motion overrides), `use-theme.ts` (resolved theme observer),
`content.ts`, `theme.ts`, `format.ts`, `link.tsx`.

`apps/console/src/data/`: `demo.ts` (fixtures, resolved for the demo build) and
`live.ts` (the `GET /api/snapshot` polling transport, resolved for production).
The `@workspace` build alias chooses one; pages import the shared surface only.

## Deliberately absent

- No generic `Card`, `Button`, `Input` primitives. Each surface styles the two or three
  variants it uses; a shared primitive set would be a second design system.
- No Tailwind/shadcn component registry. Base UI supplies behavior for the dialog, select
  and switch; its markup is styled by Backstop tokens in `app-theme.css`. cmdk supplies
  filtering for the palette, TanStack Table the explorer model, sonner the toast layer,
  uPlot the analytics canvas.
- No Storybook. States are exercised by `scripts/verify.mjs`, Playwright browser smoke
  scripts and screenshot review.
