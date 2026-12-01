import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");
const site = join(root, "apps/site/dist");
const consoleDist = join(root, "apps/console/dist");

for (const source of [site, consoleDist]) {
  if (!existsSync(source)) {
    console.error(`[compose] missing build output: ${source}`);
    process.exit(1);
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

cpSync(site, out, { recursive: true });
cpSync(consoleDist, out, { recursive: true });

writeFileSync(join(out, ".nojekyll"), "");

/**
 * Blume's sitemap covers `/docs/**` only. Extend it with every indexable page
 * in the composed output (console entries carry `noindex`), so the marketing
 * routes are discoverable too.
 */
const siteBase = "https://ravaniroshan.github.io/backstop";
const pages = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (entry === "index.html") pages.push(path);
  }
};
walk(out);
const urls = new Set();
for (const file of pages) {
  const html = readFileSync(file, "utf8");
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) continue;
  const rel = relative(out, file).replace(/index\.html$/, "").replace(/\/$/, "");
  urls.add(rel ? `${siteBase}/${rel}` : `${siteBase}/`);
}
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls].sort().map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`;
writeFileSync(join(out, "sitemap.xml"), xml);
console.log(`[compose] sitemap: ${urls.size} indexable pages`);

console.log("[compose] merged site + console into web/dist");
