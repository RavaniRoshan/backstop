import Link from "next/link";
import type { Doc } from "@/lib/docs";
import { docGroupOf, docNeighbours } from "@/lib/docs";
import { REPO } from "@/lib/content";

export function DocArticle({ doc }: { doc: Doc }) {
  const group = docGroupOf(doc.slug);
  const { previous, next } = docNeighbours(doc.slug);
  const toc = doc.headings.filter((heading) => heading.depth === 2);

  return (
    <article className="doc-article">
      <nav className="doc-crumbs" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/docs/">Docs</Link>
          </li>
          {group ? <li>{group}</li> : null}
          <li aria-current="page">{doc.title}</li>
        </ol>
      </nav>

      <header className="doc-head">
        <h1>{doc.title}</h1>
        <p className="doc-lede">{doc.description}</p>
        <a className="doc-source" href={`${REPO}/blob/main/docs/${doc.slug}.md`}>
          Edit this page on GitHub
        </a>
      </header>

      {toc.length > 2 ? (
        <nav className="doc-toc" aria-label="On this page">
          <p className="doc-toc-title">On this page</p>
          <ul>
            {toc.map((heading) => (
              <li key={heading.id}>
                <a href={`#${heading.id}`}>{heading.text}</a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <div className="doc-prose" dangerouslySetInnerHTML={{ __html: doc.html }} />

      <nav className="doc-pager" aria-label="Documentation pages">
        {previous ? (
          <Link className="doc-next" href={`/docs/${previous.slug === "index" ? "" : `${previous.slug}/`}`}>
            <span>Previous</span>
            {previous.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="doc-next" href={`/docs/${next.slug}/`}>
            <span>Next</span>
            {next.title}
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
