import type { MetadataRoute } from "next";
import { siteBase } from "@/lib/site";
import { publishedRoutes } from "@/lib/routes";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return publishedRoutes.map((route) => ({
    url: new URL(route.path.replace(/^\//, ""), siteBase).toString(),
    lastModified: new Date("2026-12-01"),
    changeFrequency: "monthly",
    priority: route.priority ?? 0.5,
  }));
}
