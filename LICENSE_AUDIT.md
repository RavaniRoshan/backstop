# License Audit

Scope: everything compiled into or served by the web ecosystem (`web/apps/site`,
`web/apps/console`, `web/packages/*`). Verify before any public redistribution.

## Runtime dependencies

Versions are the resolved versions in the current workspace (pnpm 10.15.0).

| Package | Version | License | Use | Compatible |
|---|---|---|---|---|
| astro | 7.4.13 | MIT | Marketing + docs framework, static output | Yes |
| blume | 2.2.7 | MIT | Documentation shell, search index | Yes |
| react / react-dom | 19.3.1 | MIT | UI runtime (single copy in the tree) | Yes |
| vite | 8.4.0 | MIT | Console multi-page build | Yes |
| tailwindcss | 4.3.5 | MIT | Styling | Yes |
| @base-ui-components/react | 1.0.0-rc.0 | MIT | Dialogs, menus, selects, switches | Yes |
| @tanstack/react-table | 8.21.3 | MIT | Request explorer table | Yes |
| cmdk | 1.1.1 | MIT | Command palette | Yes |
| sonner | 2.0.8 | MIT | Toasts | Yes |
| uplot | 1.6.32 | MIT | Analytics time series | Yes |
| motion | 14.14.0 | MIT | Page/section transitions, microinteractions | Yes |
| lucide-react | 0.468.0 | ISC | Icon set (marketing) | Yes |
| lenis | 1.3.29 | MIT | Smooth scrolling (reduced-motion aware) | Yes |
| @orama/orama | 3.1.18 | Apache-2.0 | Blume docs search index | Yes |
| @fontsource-variable/hubot-sans | 5.3.0 | SIL OFL 1.1 | Self-hosted display font | Yes (OFL) |
| @fontsource-variable/geist | 5.3.0 | SIL OFL 1.1 | Self-hosted interface font | Yes (OFL) |
| @fontsource-variable/geist-mono | 5.3.0 | SIL OFL 1.1 | Self-hosted code font | Yes (OFL) |
| gsap | 3.15.1 | GreenSock Standard "no charge" license | Scroll reveals in `Reveal.tsx` and scene flows | Caution — see note |
| typescript | 5.9.3 (dev) | Apache-2.0 | Type checking | Yes |

### GSAP note

GSAP is distributed under the GreenSock Standard "no charge" license, not an OSI-approved
license. It permits no-charge use, including commercial sites, but it is not open source
and its redistribution terms differ from MIT. Backstop is an MIT-licensed project; if the
dependency policy requires OSI-only licenses, replace the reveal system with CSS
transitions plus IntersectionObserver. No GSAP plugin (ScrollTrigger, SplitText) is
imported at runtime — only the core timeline API is used.

## Full-tree scan

`pnpm licenses list --json` over the workspace: **802 package instances**.

| License family | Count |
|---|---|
| MIT | 627 |
| ISC | 64 |
| Apache-2.0 | 32 |
| BSD / CC / OFL / Python / 0BSD / Unlicense | remainder |

- No GPL or AGPL package in the runtime graph.
- Copyleft-adjacent entries are all dual-licensed and usable under the permissive branch:
  `jszip` (MIT OR GPL-3.0), `elkjs` (EPL-2.0 OR GPL-3.0).
- `sharp` pulls LGPL-3.0 prebuilt libvips binaries. It is a build-time image dependency of
  Astro/Blume and is not shipped to the browser.
- `khroma@2.1.0` reports `license: Unknown` in its manifest but ships an MIT `LICENSE`
  file; treated as MIT.
- One version each of `react`, `motion` and `tslib`; no duplicated runtime frameworks.

## Vendored code

| Item | Location | License | Notes |
|---|---|---|---|
| stageshow runtime | `apps/site/src/vendor/stageshow/` | Included `LICENSE` and `NOTICE.md` preserved | Powers scene playback |
| Cryptocurrency/flat brand marks | `apps/site/src/vendor/stageshow/brands/` | `LICENSE-CRYPTO-FLAT.txt` | Present in vendor tree; not referenced by Backstop pages |
| SVG Logos set | `apps/site/src/vendor/stageshow/brands/` | `LICENSE-SVGL.txt` | Same; unused |
| Simple Icons subset | `apps/site/src/vendor/stageshow/brands/` | `LICENSE-SIMPLE-ICONS.txt` | Same; unused |
| Payment icons | `apps/site/src/vendor/stageshow/brands/` | `LICENSE-PAYMENT-ICONS.txt` | Same; unused |

Unused brand assets inside the vendored folder are retained because the vendor folder is
kept intact; they are not shipped unless imported by a page. Re-verify before publishing
any new scene that imports them.

## Brand and media assets

| Asset | Source | Status |
|---|---|---|
| `apps/site/public/mark.svg`, `public/assets/mark.svg` | Backstop brand mark | Project asset |
| `apps/site/public/assets/terrain.webp` | Derived from the user-supplied retro moonscape artwork | Provided by the project owner for this site; confirm rights before external redistribution |
| `apps/site/public/assets/og.jpg` | Social preview composed for this site | Project asset; regenerating it requires the same artwork rights |

## Product claims / trademark

- OpenAI, Anthropic, Redis, Python, TypeScript and GitHub names are used descriptively to
  state actual compatibility. No logos implying endorsement are displayed.
- No customer names, testimonials or logos appear anywhere.
- Benchmark figures (0.0972 ms p50, 8/10 offline blocks, 500-token budget) originate from
  repository documentation. Do not add numbers that cannot be traced to the repository.
- Simple Icons-style provider marks are not bundled into the site; integrations are
  presented with typographic labels instead, avoiding trademark reuse questions.

## Fonts served

Fonts are self-hosted via Fontsource packages; no third-party font CDN is contacted at
runtime. OFL requires retaining copyright notices in the font binaries, which the
Fontsource packages include. Families served: Hubot Sans (display), Geist (interface),
Geist Mono (code).
