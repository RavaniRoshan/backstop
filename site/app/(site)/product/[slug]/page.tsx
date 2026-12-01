import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/site/ProductPageView";
import { capabilityBySlug, capabilityPages } from "@/lib/ecosystem";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return capabilityPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = capabilityBySlug(slug);
  if (!page) return {};
  return { title: page.title, description: page.lede };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const page = capabilityBySlug(slug);
  if (!page) notFound();

  return <ProductPageView page={page} />;
}
