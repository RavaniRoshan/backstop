import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { globSync } from "node:fs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

if (!existsSync(dist)) {
  console.error("[verify] dist/ is missing — run `pnpm build` first");
  process.exit(1);
}

const pages = globSync("**/index.html", { cwd: dist }).map((file) =>
  file.replace(/index\.html$/, ""),
);

const required = [
  "",
  "architecture/",
  "benchmarks/",
  "changelog/",
  "get-started/",
  "guardrails/",
  "integrations/",
  "runtime/",
  "security/",
  "product/budget-enforcement/",
  "product/circuit-breaking/",
  "product/concurrency-control/",
  "product/agent-isolation/",
  "product/observability/",
  "solutions/ai-agents/",
  "solutions/coding-agents/",
  "solutions/multi-agent-systems/",
  "solutions/production-llm-applications/",
  "docs/",
  "dashboard/",
  "dashboard/live-traces/",
  "dashboard/requests/",
  "dashboard/analytics/",
  "dashboard/audit-logs/",
  "dashboard/budgets/",
  "dashboard/policies/",
  "dashboard/agents/",
  "dashboard/circuit-breakers/",
  "dashboard/concurrency/",
  "dashboard/providers/",
  "dashboard/observability/",
  "dashboard/alerts/",
  "dashboard/integrations/",
  "dashboard/settings/",
  "playground/",
];

const missingRoutes = required.filter(
  (route) => !existsSync(join(dist, route, "index.html")),
);

const assetExtensions =
  /\.(svg|png|jpe?g|webp|avif|gif|ico|css|js|mjs|json|xml|txt|webmanifest|pdf|md|woff2?|ttf|map)$/i;

function resolveHref(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (!clean.startsWith("/")) return true;
  if (assetExtensions.test(clean)) return true;
  if (clean === "/") return existsSync(join(dist, "index.html"));
  if (clean.endsWith("/")) {
    return existsSync(join(dist, clean, "index.html"));
  }
  if (existsSync(join(dist, clean, "index.html"))) return true;
  return existsSync(join(dist, clean));
}

const broken = new Map();
for (const page of pages) {
  const file = join(dist, page, "index.html");
  const html = readFileSync(file, "utf8");
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1];
    if (href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#")) {
      continue;
    }
    if (!resolveHref(href)) {
      if (!broken.has(href)) broken.set(href, []);
      broken.get(href).push(`/${page}`);
    }
  }
}

const emptyAnchors = [];
for (const page of pages) {
  const html = readFileSync(join(dist, page, "index.html"), "utf8");
  if (html.includes('id="root"')) continue;
  if (!/<main[\s>]/.test(html)) emptyAnchors.push(`/${page}`);
}

console.log(`[verify] ${pages.length} pages in dist/`);
console.log(`[verify] ${required.length} required routes`);

if (missingRoutes.length) {
  console.error("[verify] missing routes:");
  for (const route of missingRoutes) console.error(`  /${route}`);
}

if (broken.size) {
  console.error(`[verify] ${broken.size} broken internal link(s):`);
  let shown = 0;
  for (const [href, sources] of broken) {
    console.error(`  ${href}  <- ${[...new Set(sources)].slice(0, 3).join(", ")}`);
    if (++shown >= 30) break;
  }
}

if (emptyAnchors.length) {
  console.warn(`[verify] pages without <main>: ${emptyAnchors.length}`);
}

if (missingRoutes.length || broken.size) {
  process.exit(1);
}

console.log("[verify] all required routes present and internal links resolve");
