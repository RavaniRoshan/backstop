import { DocsSide } from "@/components/site/DocsSide";
import { getDocGroups } from "@/lib/docs";

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const groups = getDocGroups().map((group) => ({
    title: group.title,
    links: group.docs.map((doc) => ({
      label: doc.title,
      href: doc.slug === "index" ? "/docs/" : `/docs/${doc.slug}/`,
    })),
  }));

  const entries = getDocGroups()
    .flatMap((group) => group.docs)
    .map((doc) => ({
      slug: doc.slug,
      title: doc.title,
      description: doc.description,
      headings: doc.headings.map((heading) => heading.text),
    }));

  return (
    <div className="shell docs-shell">
      <DocsSide groups={groups} entries={entries} />
      <div className="docs-content" data-reveal>{children}</div>
    </div>
  );
}
