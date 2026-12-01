import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SolutionPageView } from "@/components/site/SolutionPageView";
import { solutionBySlug, solutionPages } from "@/lib/ecosystem";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return solutionPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = solutionBySlug(slug);
  if (!page) return {};
  return { title: page.title, description: page.lede };
}

export default async function SolutionPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const page = solutionBySlug(slug);
  if (!page) notFound();

  return <SolutionPageView page={page} />;
}
