// Post-export fixes the static output needs and Next cannot express in `output: "export"`.
// 1. `.nojekyll` so GitHub Pages serves `_next/`.
// 2. A canonical URL and og:url on every page — per-page metadata only sets the rest.
// 3. Meta-refresh stubs for docs routes that were retired when docs moved to `docs/*.md`.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "..", "out");
const site = (process.env.SITE_URL ?? "https://ravaniroshan.github.io/backstop").replace(/\/$/, "");

fs.writeFileSync(path.join(out, ".nojekyll"), "");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : full.endsWith(".html") ? [full] : [];
  });
}

const pages = walk(out).filter((file) => path.basename(file) !== "404.html");
let injected = 0;

for (const file of pages) {
  const relative = path.relative(out, file).replace(/index\.html$/, "");
  const url = `${site}/${relative}`.replace(/\/?$/, "/");
  let html = fs.readFileSync(file, "utf8");
  if (html.includes('rel="canonical"')) continue;
  const tags = `<link rel="canonical" href="${url}"/><meta property="og:url" content="${url}"/>`;
  html = html.replace("</head>", `${tags}</head>`);
  fs.writeFileSync(file, html);
  injected += 1;
}

// Retired docs slugs. Keep the map in sync with RETIRED_DOC_ROUTES in lib/docs.ts.
const retired = {
  installation: "install",
  concepts: "architecture",
  "budget-enforcement": "quickstart",
  "circuit-breakers": "architecture",
  "agent-isolation": "architecture",
  "python-sdk": "quickstart",
  "typescript-sdk": "compatibility",
  configuration: "architecture",
  observability: "dashboard",
  examples: "quickstart",
  api: "architecture",
  troubleshooting: "quickstart",
  contributing: "index",
};

for (const [from, to] of Object.entries(retired)) {
  const dir = path.join(out, "docs", from);
  fs.mkdirSync(dir, { recursive: true });
  const target = `/docs/${to}/`;
  fs.writeFileSync(
    path.join(dir, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>Moved — Backstop</title><link rel="canonical" href="${site}${target}"/><meta http-equiv="refresh" content="0; url=${target}"/></head><body><p>This page moved to <a href="${target}">${target}</a>.</p></body></html>`,
  );
}

console.log(`postbuild: ${injected} canonical tags, ${Object.keys(retired).length} redirects, .nojekyll written`);
