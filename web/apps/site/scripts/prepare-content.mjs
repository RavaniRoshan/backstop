import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoDocs = join(here, "..", "..", "..", "..", "docs");
const repoRoot = join(repoDocs, "..");
const contentDir = join(here, "..", ".content");
const publicDir = join(here, "..", "public");
const REPO = "https://github.com/RavaniRoshan/backstop";

await rm(contentDir, { recursive: true, force: true });
await mkdir(contentDir, { recursive: true });

async function isDirectory(path) {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/** Drop a leading H1 that repeats the frontmatter title; the docs layout prints the title. */
function stripDuplicateTitle(markdown) {
  const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---\n/);
  if (!frontmatter) return markdown;
  const title = /^title:\s*(.+)$/m.exec(frontmatter[1])?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!title) return markdown;
  const body = markdown.slice(frontmatter[0].length);
  const heading = body.match(/^\s*#\s+(.+?)\s*\n/);
  if (!heading || heading[1] !== title) return markdown;
  return frontmatter[0] + body.slice(heading[0].length).replace(/^\n/, "");
}

/** Point repo-relative links at GitHub so the published docs never 404. */
async function rewriteLinks(markdown) {
  const pattern = /\]\((\.\.\/[^)\s]+|\.\/[^)\s]+)\)/g;
  let output = "";
  let cursor = 0;
  for (const match of markdown.matchAll(pattern)) {
    const target = match[1];
    const absolute = resolve(repoDocs, target);
    const repoPath = relative(repoRoot, absolute).replaceAll("\\", "/");
    const directory = absolute.endsWith("/") || (await isDirectory(absolute));
    const url = `${REPO}/${directory ? "tree" : "blob"}/main/${repoPath}`;
    output += markdown.slice(cursor, match.index) + `](${url})`;
    cursor = match.index + match[0].length;
  }
  return output + markdown.slice(cursor);
}

for (const entry of await readdir(repoDocs, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith(".md")) {
    const source = join(repoDocs, entry.name);
    const markdown = await readFile(source, "utf8");
    await writeFile(
      join(contentDir, entry.name),
      stripDuplicateTitle(await rewriteLinks(markdown)),
    );
  }
}

const assets = join(repoDocs, "assets");
await rm(join(publicDir, "docs", "assets"), { recursive: true, force: true });
await mkdir(join(publicDir, "docs"), { recursive: true });
await cp(assets, join(publicDir, "docs", "assets"), { recursive: true });

await cp(join(repoDocs, "..", "llms.txt"), join(publicDir, "llms.txt")).catch(
  () => {},
);

console.log("prepared docs content");
