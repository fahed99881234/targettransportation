import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase";

type Row = { slug: string; title: string; nav_title: string; type: string; region: string | null; published: boolean; modified: string };

export default async function PagesList() {
  await requireAdmin("pages");
  const { data, error } = await adminDb()
    .from("pages")
    .select("slug,title,nav_title,type,region,published,modified")
    .order("type")
    .order("region", { nullsFirst: false })
    .order("menu_order");
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Pages &amp; Blog</h1>
        <div className="flex gap-2">
          <Link href="/admin/pages/new/?type=post" className="btn-gold !py-2">+ New blog post</Link>
          <Link href="/admin/pages/new/" className="btn-navy !py-2">+ New page</Link>
        </div>
      </div>
      <p className="mt-2 text-sm text-ink/60">
        Homepage, About, Services and Contact are designed pages and are changed in the code. Everything below can be edited here.
      </p>

      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">Could not load pages: {error.message}. Did you run supabase/schema.sql?</p>}
      {!error && rows.length === 0 && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          No pages in the database yet. Run <code>npm run seed</code> once to import the current pages.
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-navy text-white">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Menu</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} className="border-t border-black/5 hover:bg-cream/50">
                <td className="px-4 py-3">
                  <Link href={`/admin/pages/${r.slug}/`} className="font-medium text-navy hover:text-gold-dark">{r.nav_title || r.title}</Link>
                  <div className="text-xs text-ink/50">/{r.slug}/</div>
                </td>
                <td className="px-4 py-3 capitalize">{r.type === "post" ? "Blog post" : "Page"}</td>
                <td className="px-4 py-3 text-ink/70">{r.region ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.published ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-700"}`}>
                    {r.published ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink/60">{new Date(r.modified).toLocaleDateString("en-GB")}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <Link href={`/admin/pages/${r.slug}/`} className="text-gold-dark hover:underline">Edit</Link>
                  {r.published && <a href={`/${r.slug}/`} target="_blank" className="ml-4 text-ink/60 hover:underline">View ↗</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
