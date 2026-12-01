#!/usr/bin/env node
// Gate: demo fixtures must never reach a live console build.
// Usage: node scripts/verify-workspace.mjs --expect=clean|demo

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const SENTINELS = ["research-agent", "batch-indexer", "req_09f41c", "budget-research"];

const expectArg = process.argv.find((arg) => arg.startsWith("--expect="));
const expect = expectArg?.slice("--expect=".length);

if (expect !== "clean" && expect !== "demo") {
  console.error("usage: node scripts/verify-workspace.mjs --expect=clean|demo");
  process.exit(2);
}

const assets = fileURLToPath(new URL("../apps/console/dist/console-assets", import.meta.url));

if (!existsSync(assets)) {
  console.error(`missing build output: ${assets}`);
  process.exit(2);
}

const files = readdirSync(assets).filter((name) => name.endsWith(".js"));

if (files.length === 0) {
  console.error(`no JavaScript bundles in ${assets}`);
  process.exit(2);
}

const hits = [];
for (const name of files) {
  const source = readFileSync(join(assets, name), "utf8");
  for (const sentinel of SENTINELS) {
    if (source.includes(sentinel)) hits.push({ file: name, sentinel });
  }
}

if (expect === "clean") {
  if (hits.length > 0) {
    console.error("FAIL: live build contains demo fixtures");
    for (const hit of hits) console.error(`  ${hit.file}: ${hit.sentinel}`);
    process.exit(1);
  }
  console.log(`clean: ${files.length} bundles carry no fixture sentinels`);
  process.exit(0);
}

if (hits.length === 0) {
  console.error("FAIL: demo build is missing its fixtures");
  process.exit(1);
}
console.log(`demo fixtures present: ${hits.length} sentinel hits across ${new Set(hits.map((h) => h.file)).size} bundles`);
process.exit(0);
