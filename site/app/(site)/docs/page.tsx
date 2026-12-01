import type { Metadata } from "next";
import { DocArticle } from "@/components/site/DocArticle";
import { getDoc } from "@/lib/docs";

const doc = getDoc("index");

export const metadata: Metadata = {
  title: doc ? doc.title : "Documentation",
  description: doc?.description,
};

export default function DocsIndexPage() {
  if (!doc) return null;
  return <DocArticle doc={doc} />;
}
