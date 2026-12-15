import type { MetadataRoute } from "next";
import { allPages } from "@/lib/content";
import { site } from "@/lib/site";

const staticRoutes = ["about", "services", "contact", "blog"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = (await allPages()).map((p) => ({
    url: `${site.url}/${p.slug}/`,
    lastModified: new Date(p.modified),
    changeFrequency: "monthly" as const,
    priority: p.type === "post" ? 0.6 : 0.8,
  }));
  return [
    { url: `${site.url}/`, changeFrequency: "weekly", priority: 1 },
    ...staticRoutes.map((s) => ({ url: `${site.url}/${s}/`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...pages,
  ];
}
