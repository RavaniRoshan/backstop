import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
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

console.log("[compose] merged site + console into web/dist");
