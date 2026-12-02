import { defineConfig } from "blume";

/**
 * Docs are mounted at /docs; the marketing pages in src/pages own the root.
 * Content is copied from the repository's `docs/` folder by
 * scripts/prepare-content.mjs so there is exactly one source of truth.
 */
export default defineConfig({
  title: "Backstop",
  description:
    "Hard limits for AI agents. Token and dollar budgets, circuit breaking, priority admission and a spend ledger — in-process, with no proxy.",

  logo: {
    image: "/mark.svg",
    text: "Backstop",
    href: "/",
  },

  basePath: "/docs",

  content: {
    root: ".content",
  },

  theme: {
    accent: "violet",
    radius: "sm",
    mode: "system",
    // Match the marketing interface: Geist for text and display, Geist Mono
    // for code. Blume self-hosts these through Astro's Fonts API.
    fonts: {
      body: "geist",
      display: "geist",
      mono: "geist-mono",
    },
  },

  markdown: {
    code: {
      theme: { light: "github-light-high-contrast", dark: "github-dark" },
    },
  },

  github: {
    owner: "RavaniRoshan",
    repo: "backstop",
    branch: "main",
  },

  footer: {
    copyright: `© ${new Date().getFullYear()} Backstop — MIT licensed`,
    links: [
      { label: "Product", href: "/" },
      { label: "Get started", href: "/get-started/" },
      { label: "Security", href: "/security/" },
      { label: "Benchmarks", href: "/benchmarks/" },
      { label: "Console", href: "/dashboard/" },
    ],
    socials: {
      github: "https://github.com/RavaniRoshan/backstop",
    },
  },

  seo: {
    sitemap: true,
    robots: true,
    structuredData: true,
  },

  agents: {
    llmsTxt: true,
    // `Content-Signal` is not part of the robots.txt spec and makes strict
    // validators reject the file. `Allow: /` already permits search and agents,
    // and llms.txt advertises the machine-readable docs.
    contentSignals: false,
  },

  feedback: false,

  deployment: {
    site: process.env.SITE_URL ?? "https://ravaniroshan.github.io/backstop",
    base: process.env.SITE_BASE ?? "",
  },
});
