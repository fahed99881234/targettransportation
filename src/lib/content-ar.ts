import fs from "node:fs";
import path from "node:path";
import type { Faq } from "./content";
import { services as staticServices, type Region, type ServiceLink } from "./site";

/** Arabic route page, stored in src/content/ar/<slug>.json (same slug as the English page). */
export type ArPage = {
  slug: string;
  /** Short Arabic name for menus, e.g. "تاكسي الدمام إلى البحرين". */
  name: string;
  region: Region;
  from: string;
  to: string;
  title: string;
  heroTitle: string;
  heroImage: string;
  seo: { title: string; description: string };
  html: string;
  faqs: Faq[];
};

const dir = path.join(process.cwd(), "src", "content", "ar");

/** All Arabic route pages, in the same order as the English services menu. */
export function arPages(): ArPage[] {
  if (!fs.existsSync(dir)) return [];
  const order = (slug: string) => {
    const i = staticServices.findIndex((s) => s.slug === slug);
    return i < 0 ? 999 : i;
  };
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as ArPage)
    .sort((a, b) => order(a.slug) - order(b.slug));
}

export const getArPage = (slug: string) => arPages().find((p) => p.slug === slug) ?? null;

export const arServices = (): ServiceLink[] => arPages().map((p) => ({ slug: p.slug, name: p.name, region: p.region }));

export const arSlugs = () => arPages().map((p) => p.slug);
