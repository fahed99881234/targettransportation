import fs from "node:fs";
import path from "node:path";

// Content converted from the WordPress site by _wp/convert.js.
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
  faqs: { q: string; a: string }[];
};

const dir = path.join(process.cwd(), "src", "content");

/** Pages rendered by their own route, not by the generic [slug] page. */
export const customRoutes = new Set(["services", "contact", "blog", "about"]);

export function getPage(slug: string): Page | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(dir, `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as Page;
}

export function allPages(): Page[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Page);
}

export const allPosts = () =>
  allPages()
    .filter((p) => p.type === "post")
    .sort((a, b) => b.date.localeCompare(a.date));
