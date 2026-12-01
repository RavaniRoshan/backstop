# License Audit

Scope: everything compiled into or served by the site (`backstop-site`). Verify before
any public redistribution.

## Runtime dependencies

| Package | Version | License | Use | Compatible |
|---|---|---|---|---|
| next | 16.4.6 | MIT | App framework, static export | Yes |
| react / react-dom | 19.3.1 | MIT | UI runtime | Yes |
| typescript | 5.9.3 (dev) | Apache-2.0 | Type checking | Yes |
| lucide-react | 0.468.0 | ISC | Icon set | Yes |
| lenis | 1.3.29 | MIT | Smooth scrolling (reduced-motion aware) | Yes |
| gsap | 3.15.1 | GreenSock Standard "no charge" license | Reveal animations | Caution — see note |
| @fontsource-variable/inter-tight | 5.3.0 | SIL OFL 1.1 | Self-hosted font | Yes (OFL) |
| @fontsource-variable/geist-mono | 5.3.0 | SIL OFL 1.1 | Self-hosted font | Yes (OFL) |

### GSAP note

GSAP is distributed under the GreenSock Standard "no charge" license, not an OSI-approved
license. It permits no-charge use, including commercial sites, but it is not open source
and redistribution terms differ from MIT. The site is an open-source project; if the
license policy requires OSI-only dependencies, replace the reveal system with CSS
transitions and IntersectionObserver. No GSAP plugin (ScrollTrigger, SplitText) is used.

## Vendored code

| Item | Location | License | Notes |
|---|---|---|---|
| stageshow runtime | `src/vendor/stageshow/` | Included `LICENSE` and `NOTICE.md` preserved | Powers scene playback |
| Cryptocurrency/flat brand marks | `src/vendor/stageshow/brands/` | `LICENSE-CRYPTO-FLAT.txt` | Present in vendor tree; not referenced by Backstop pages |
| SVG Logos set | `src/vendor/stageshow/brands/` | `LICENSE-SVGL.txt` | Same; unused |
| Simple Icons subset | `src/vendor/stageshow/brands/` | `LICENSE-SIMPLE-ICONS.txt` | Same; unused |
| Payment icons | `src/vendor/stageshow/brands/` | `LICENSE-PAYMENT-ICONS.txt` | Same; unused |

Unused brand assets inside the vendored folder are retained because the vendor folder is
kept intact; they are not shipped in built pages unless imported. Re-verify before
publishing any new scene that imports them.

## Brand and media assets

| Asset | Source | Status |
|---|---|---|
| `public/assets/mark.svg` | Backstop brand mark | Project asset |
| `public/assets/terrain.webp` | Derived from the user-supplied retro moonscape artwork | Provided by the project owner for this site; confirm rights before external redistribution |
| `public/assets/og.jpg` | Social preview composed for this site | Project asset; regenerating it requires the same artwork rights |
| `legacy/` | Original Blume site export | Reference only; not built or served |

## Product claims / trademark

- OpenAI, Anthropic, Redis, Python, TypeScript and GitHub names are used descriptively to
  state actual compatibility. No logos implying endorsement are displayed.
- No customer names, testimonials or logos appear anywhere.
- Benchmark figures (0.0972 ms p50, 8/10 offline blocks, 500-token budget) originate from
  repository documentation. Do not add numbers that cannot be traced to the repository.

## Fonts served

Fonts are self-hosted via Fontsource packages; no third-party font CDN is contacted at
runtime. OFL requires retaining copyright notices in the font binaries, which the
Fontsource packages include.
