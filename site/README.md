# Backstop website

The Backstop marketing site, documentation and interactive demos. Built with Next.js (App Router) and exported as a static site.

## Run locally

Use Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Next.

## Build the static site

```bash
npm run build
npx --yes serve out
```

`npm run build` writes the static export to `out/`. Serve that directory as the web root.

## Structure

- `app/(site)/` — marketing and docs routes: `/`, `/product/*`, `/solutions/*`, `/integrations`,
  `/benchmarks`, `/security`, `/architecture`, `/get-started`, `/guardrails`, `/runtime`, `/docs/*`.
- `app/(app)/` — the console: `/dashboard/*` and `/playground`.
- `components/site/` — page sections and site chrome.
- `src/scenes/` — animated product scenes built with the stageshow kit.
- `src/vendor/stageshow/` — vendored stageshow 1.1.1 (MIT). See its `LICENSE` and `NOTICE.md`.
- `lib/` — product copy, docs navigation and site URL helpers.
- `public/assets/` — the Backstop mark, the social card (`og.jpg`) and the moonscape artwork (`terrain.webp`).
- The repository root holds the runtime (`src/backstop`), the TypeScript SDK (`ts/`), the
  documentation source (`docs/`), and the eight decision documents (`DESIGN.md`,
  `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `IMPLEMENTATION_PROGRESS.md`,
  `DEPENDENCY_DECISIONS.md`, `LICENSE_AUDIT.md`, `TEST_REPORT.md`, `KNOWN_LIMITATIONS.md`).

## Design

The page composition follows Cursor's centered hero and product-window reveal. Type, color and spacing follow Render's system: Inter Tight in place of the commercial PP Neue Montreal, Geist Mono, `#0d0d0d` ink, `#6c35f5` accent, `#cdcefb` lavender, `#332d5d` indigo and `#f5f5f5` surface.

The moonscape in `public/assets/terrain.webp` is the supplied `Retro Purple Mountain Moonscape.png`, optimized to WebP. The Cursor screenshot was used as a composition reference only.

## Deploy

The export is static. Set `NEXT_PUBLIC_SITE_URL` before building to change metadata and sitemap URLs; it defaults to the product's GitHub Pages origin. Upload `out/` to any static host.
