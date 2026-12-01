// Makes the repository files the site serves, so there is exactly one copy.
// The docs prose lives in ../docs/*.md and is rendered by lib/docs.ts;
// only their images and the agent-facing llms.txt are copied into public/.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const source = path.join(root, "docs", "assets");
const target = path.join(root, "site", "public", "docs", "assets");

fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });
fs.cpSync(source, target, { recursive: true });

const llms = path.join(root, "llms.txt");
const llmsTarget = path.join(root, "site", "public", "llms.txt");
fs.copyFileSync(llms, llmsTarget);

console.log(`prepare-docs: ${fs.readdirSync(target).length} assets, llms.txt synced`);
