// Imports the pages in src/content/*.json into the Supabase `pages` table.
// Usage:  npm run seed            (adds pages that are not in the database yet)
//         npm run seed -- --force (also overwrites pages that already exist)
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const force = process.argv.includes("--force");
const root = process.cwd();

// Menu names and regions come from the static services list in src/lib/site.ts.
const siteTs = fs.readFileSync(path.join(root, "src/lib/site.ts"), "utf8");
const services = [...siteTs.matchAll(/\{ slug: "([^"]+)", name: "([^"]+)", region: "([^"]+)" \}/g)].map((m, i) => ({
  slug: m[1],
  name: m[2],
  region: m[3],
  order: i,
}));

const dir = path.join(root, "src/content");
const rows = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
  .map((f) => {
    const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const s = services.find((x) => x.slug === p.slug);
    return {
      slug: p.slug,
      type: p.type,
      nav_title: s?.name ?? p.navTitle ?? "",
      hero_title: p.heroTitle ?? "",
      title: p.title,
      hero_image: p.heroImage,
      seo_title: p.seo.title,
      seo_description: p.seo.description,
      og_image: p.seo.ogImage,
      html: p.html,
      faqs: p.faqs ?? [],
      region: s?.region ?? null,
      menu_order: s ? s.order : 100,
      published: true,
      date: p.date ? new Date(p.date + (p.date.endsWith("Z") ? "" : "Z")).toISOString() : new Date().toISOString(),
      modified: p.modified ? new Date(p.modified + (p.modified.endsWith("Z") ? "" : "Z")).toISOString() : new Date().toISOString(),
    };
  });

const db = createClient(url, key, { auth: { persistSession: false } });
const { error, data } = await db
  .from("pages")
  .upsert(rows, { onConflict: "slug", ignoreDuplicates: !force })
  .select("slug");
if (error) {
  console.error("Seed failed:", error.message);
  process.exit(1);
}
console.log(`${force ? "Imported/overwrote" : "Imported"} ${data.length} of ${rows.length} pages${force ? "" : " (existing pages were left unchanged)"}.`);
