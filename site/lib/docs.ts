import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import GithubSlugger from "github-slugger";

/**
 * The documentation is the repository's `docs/*.md`, not a copy of it.
 * `docs/` is read on GitHub, by the CLI's llms.txt, and by this site.
 */
const DOCS_DIR = path.resolve(process.cwd(), "..", "docs");

export type DocHeading = { id: string; text: string; depth: number };

export type Doc = {
  slug: string;
  title: string;
  description: string;
  html: string;
  headings: DocHeading[];
};

export type DocGroup = { title: string; docs: Doc[] };

/** Reading order and grouping are editorial decisions, so they live here. */
const GROUPS: { title: string; slugs: string[] }[] = [
  { title: "Start", slugs: ["index", "quickstart", "install", "architecture"] },
  {
    title: "Enforcement",
    slugs: ["concurrency", "usd-budgets", "ledger", "detection", "alerts"],
  },
  {
    title: "Integration",
    slugs: ["frameworks", "integrations", "dashboard", "compatibility", "sdk-matrix"],
  },
  {
    title: "Reference",
    slugs: [
      "threat-model",
      "benchmarks",
      "benchmark-results-2026-10-20",
      "benchmark-results-2026-07-20",
    ],
  },
];

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, "").trim();
}

function rewriteLinks(html: string) {
  return html
    .replace(/(href|src)="\.\.\/README\.md"/g, '$1="https://github.com/RavaniRoshan/backstop"')
    .replace(/(href|src)="\.\.\/([^"#]+)"/g, (_m, attr, rest) => `${attr}="https://github.com/RavaniRoshan/backstop/${rest}"`)
    // Markdown files become docs routes; the filename is the slug.
    .replace(/href="([a-z0-9-]+)\.md(#[^"]*)?"/g, (_m, slug, hash) => `href="/docs/${slug}/${hash ?? ""}"`)
    // Images and other assets are served from /docs/assets.
    .replace(/(href|src)="assets\//g, '$1="/docs/assets/');
}

function wrapTables(html: string) {
  // Wide tables must scroll inside their own box, not push the page sideways on mobile.
  return html
    .replace(/<table>/g, '<div class="doc-table-scroll"><table>')
    .replace(/<\/table>/g, "</table></div>");
}

function addHeadingIds(html: string) {
  const slugger = new GithubSlugger();
  const headings: DocHeading[] = [];
  const withIds = html.replace(/<h([2-4])>([\s\S]*?)<\/h\1>/g, (_m, depth, inner) => {
    const text = stripTags(inner);
    const id = slugger.slug(text);
    headings.push({ id, text, depth: Number(depth) });
    return `<h${depth} id="${id}">${inner}<\/h${depth}>`;
  });
  return { html: withIds, headings };
}

function readDoc(slug: string): Doc {
  const raw = fs.readFileSync(path.join(DOCS_DIR, `${slug}.md`), "utf8");
  const lines = raw.split("\n");
  const titleLine = lines.findIndex((line) => line.startsWith("# "));
  const title = titleLine >= 0 ? lines[titleLine].replace(/^#\s+/, "").trim() : slug;
  const body = lines
    .filter((_line, index) => index !== titleLine)
    .join("\n")
    .trimStart();

  const blocks = body.split(/\n\s*\n/);
  const ledeIndex = blocks.findIndex((block) => {
    const text = block.trim();
    return text && !/^(#|```|\||>)/.test(text);
  });
  const ledeText =
    ledeIndex >= 0 ? stripTags(blocks[ledeIndex].trim()).replace(/\s+/g, " ") : "";
  const description = ledeText ? ledeText.slice(0, 220) : `Backstop documentation: ${title}.`;

  // The lede above repeats the opening paragraph; drop that paragraph rather than say it twice.
  // A paragraph longer than the lede stays: the lede is only an excerpt of it.
  const dropLede = ledeText.length > 0 && ledeText.length <= 220;
  const prose = dropLede
    ? [...blocks.slice(0, ledeIndex), ...blocks.slice(ledeIndex + 1)].join("\n\n").trimStart()
    : body;

  const rendered = marked.parse(prose, { async: false, gfm: true });
  const { html, headings } = addHeadingIds(wrapTables(rewriteLinks(rendered as string)));

  return { slug, title, description, html, headings };
}

let cache: Doc[] | null = null;

export function getDocs(): Doc[] {
  if (cache) return cache;
  const present = new Set(
    fs
      .readdirSync(DOCS_DIR)
      .filter((file) => file.endsWith(".md"))
      .map((file) => file.replace(/\.md$/, "")),
  );
  const ordered = GROUPS.flatMap((group) => group.slugs).filter((slug) => present.has(slug));
  cache = ordered.map(readDoc);
  return cache;
}

export function getDocGroups(): DocGroup[] {
  const docs = getDocs();
  return GROUPS.map((group) => ({
    title: group.title,
    docs: docs.filter((doc) => group.slugs.includes(doc.slug)),
  }));
}

export function getDoc(slug: string): Doc | undefined {
  return getDocs().find((doc) => doc.slug === slug);
}

export function docNeighbours(slug: string) {
  const docs = getDocs();
  const index = docs.findIndex((doc) => doc.slug === slug);
  return {
    previous: index > 0 ? docs[index - 1] : undefined,
    next: index >= 0 && index < docs.length - 1 ? docs[index + 1] : undefined,
  };
}

export function docGroupOf(slug: string): string | undefined {
  return GROUPS.find((group) => group.slugs.includes(slug))?.title;
}

/** Retired routes from the hand-written docs, mapped to the document that owns the content now. */
export const RETIRED_DOC_ROUTES: Record<string, string> = {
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
