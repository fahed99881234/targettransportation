import type { MetadataRoute } from "next";
import { allPages } from "@/lib/content";
import { arPages } from "@/lib/content-ar";
import { site } from "@/lib/site";

const staticRoutes = ["about", "services", "contact", "blog"];
/** English pages that have an Arabic twin at /ar/<same path>. */
const pairedStatic = new Set(["services", "contact"]);

const langs = (en: string, ar: string) => ({ languages: { en: site.url + en, ar: site.url + ar } });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ar = arPages();
  const arSet = new Set(ar.map((p) => p.slug));

  const pages = (await allPages()).map((p) => ({
    url: `${site.url}/${p.slug}/`,
    lastModified: new Date(p.modified),
    changeFrequency: "monthly" as const,
    priority: p.type === "post" ? 0.6 : 0.8,
    alternates: arSet.has(p.slug) ? langs(`/${p.slug}/`, `/ar/${p.slug}/`) : undefined,
  }));

  const arabic: MetadataRoute.Sitemap = [
    { url: `${site.url}/ar/`, changeFrequency: "weekly", priority: 0.9, alternates: langs("/", "/ar/") },
    ...[...pairedStatic].map((s) => ({
      url: `${site.url}/ar/${s}/`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: langs(`/${s}/`, `/ar/${s}/`),
    })),
    ...ar.map((p) => ({
      url: `${site.url}/ar/${p.slug}/`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      // The English Khobar to Bahrain page is the homepage, which pairs with /ar/.
      alternates: p.slug === "khobar-to-bahrain-taxi" ? undefined : langs(`/${p.slug}/`, `/ar/${p.slug}/`),
    })),
  ];

  return [
    { url: `${site.url}/`, changeFrequency: "weekly", priority: 1, alternates: langs("/", "/ar/") },
    ...staticRoutes.map((s) => ({
      url: `${site.url}/${s}/`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: pairedStatic.has(s) ? langs(`/${s}/`, `/ar/${s}/`) : undefined,
    })),
    ...pages,
    ...arabic,
  ];
}
