import fs from "node:fs";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { regions, services as staticServices, type Region, type ServiceLink } from "./site";
import { hasSupabase, publicDb } from "./supabase";

export type Faq = { q: string; a: string };

export type Page = {
  slug: string;
  type: "page" | "post";
  date: string;
  modified: string;
  navTitle: string;
  heroTitle: string;
  title: string;
  heroImage: string | null;
  seo: { title: string; description: string; ogImage: string | null };
  html: string;
  faqs: Faq[];
  region: Region | null;
  menuOrder: number;
  published: boolean;
};

/** Row of the Supabase `pages` table. */
export type PageRow = {
  slug: string;
  type: "page" | "post";
  nav_title: string;
  hero_title: string;
  title: string;
  hero_image: string | null;
  seo_title: string;
  seo_description: string;
  og_image: string | null;
  html: string;
  faqs: Faq[];
  region: string | null;
  menu_order: number;
  published: boolean;
  date: string;
  modified: string;
};

export const CONTENT_TAG = "content";

/** Slugs served by their own route, never by the generic [slug] page. */
export const reservedSlugs = new Set(["services", "contact", "blog", "about", "admin", "api", "sitemap", "robots", "ar", "q", "i"]);

export const rowToPage = (r: PageRow): Page => ({
  slug: r.slug,
  type: r.type,
  date: r.date,
  modified: r.modified,
  navTitle: r.nav_title,
  heroTitle: r.hero_title,
  title: r.title,
  heroImage: r.hero_image,
  seo: { title: r.seo_title, description: r.seo_description, ogImage: r.og_image },
  html: r.html,
  faqs: Array.isArray(r.faqs) ? r.faqs : [],
  region: regions.includes(r.region as Region) ? (r.region as Region) : null,
  menuOrder: r.menu_order,
  published: r.published,
});

// ── Fallback: JSON files converted from WordPress (used when Supabase is not set up) ──
const dir = path.join(process.cwd(), "src", "content");

function jsonPages(): Page[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .map((f) => {
      const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      const i = staticServices.findIndex((s) => s.slug === p.slug);
      const s = staticServices[i];
      return { ...p, navTitle: s?.name ?? p.navTitle, region: s?.region ?? null, menuOrder: i >= 0 ? i : 100, published: true } as Page;
    });
}

const dbPages = unstable_cache(
  async (): Promise<Page[] | null> => {
    const { data, error } = await publicDb().from("pages").select("*").eq("published", true);
    if (error) {
      console.error("Supabase pages query failed:", error.message);
      return null;
    }
    return (data as PageRow[]).map(rowToPage);
  },
  ["pages-v1"],
  { tags: [CONTENT_TAG], revalidate: 3600 }
);

/** All published pages and posts. Supabase first; JSON files if Supabase is not configured, fails or is still empty. */
export async function allPages(): Promise<Page[]> {
  if (hasSupabase) {
    const rows = await dbPages();
    if (rows && rows.length) return rows;
  }
  return jsonPages();
}

export async function getPage(slug: string): Promise<Page | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  return (await allPages()).find((p) => p.slug === slug) ?? null;
}

export async function allPosts(): Promise<Page[]> {
  return (await allPages()).filter((p) => p.type === "post").sort((a, b) => b.date.localeCompare(a.date));
}

/** Services menu: pages with a region, plus the homepage route (Khobar to Bahrain). */
export async function getServices(): Promise<ServiceLink[]> {
  const pages = await allPages();
  const fromPages = pages
    .filter((p) => p.type === "page" && p.region)
    .sort((a, b) => a.menuOrder - b.menuOrder || a.navTitle.localeCompare(b.navTitle))
    .map((p) => ({ slug: p.slug, name: p.navTitle || p.title, region: p.region! }));
  return [staticServices[0], ...fromPages];
}
