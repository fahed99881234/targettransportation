import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { phoneDigits } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { customerTypes, type Customer } from "@/lib/tbms";
import { btnGold, btnSecondary, Empty, fmtDate, inputCls, labelCls, PageHeader, SetupNeeded } from "../ui";

type Row = Customer & { quotations: { count: number }[]; bookings: { count: number }[] };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; tag?: string }> }) {
  await requireAdmin("customers");
  const sp = await searchParams;
  let query = adminDb().from("customers").select("*, quotations(count), bookings(count)").order("updated_at", { ascending: false }).limit(300);
  const term = (sp.q ?? "").replace(/[%,()]/g, " ").trim();
  if (term) {
    const d = phoneDigits(term);
    const ors = [`name.ilike.%${term}%`, `email.ilike.%${term}%`, `company.ilike.%${term}%`, `code.ilike.%${term}%`];
    if (d.length >= 4) ors.push(`phone_digits.like.%${d}%`);
    query = query.or(ors.join(","));
  }
  if (sp.type && sp.type in customerTypes) query = query.eq("type", sp.type);
  if (sp.tag === "vip") query = query.eq("vip", true);
  if (sp.tag === "blocked") query = query.eq("blocked", true);
  const { data, error } = await query;
  if (error) {
    return (
      <div>
        <PageHeader title="Customers" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <PageHeader title="Customers" subtitle={`${rows.length} shown`} actions={<Link href="/admin/customers/new/" className={btnGold}>+ New customer</Link>} />
      <form className="mb-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-4">
        <label className={`${labelCls} sm:col-span-2`}>
          Search
          <input name="q" defaultValue={sp.q} placeholder="Name, phone, email, company or CU-number" className={inputCls} />
        </label>
        <label className={labelCls}>
          Type
          <select name="type" defaultValue={sp.type ?? ""} className={inputCls}>
            <option value="">All</option>
            {Object.entries(customerTypes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <select name="tag" defaultValue={sp.tag ?? ""} className={inputCls} aria-label="Flag">
            <option value="">Any flag</option>
            <option value="vip">VIP</option>
            <option value="blocked">Restricted</option>
          </select>
          <button className={btnSecondary}>Filter</button>
        </div>
      </form>

      {rows.length === 0 ? (
        <Empty title={term ? "No customers match" : "No customers yet"} href="/admin/customers/new/" cta="Add customer">
          Customers are also created automatically from website booking requests and new quotations.
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 text-center font-medium">Quotes</th>
                <th className="px-4 py-3 text-center font-medium">Bookings</th>
                <th className="px-4 py-3 font-medium">Since</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/customers/${c.id}/`} className="font-medium text-navy hover:text-gold-dark">{c.name || "(no name)"}</Link>
                    {c.vip && <span className="ms-2 rounded bg-gold/20 px-1.5 text-xs text-gold-dark">VIP</span>}
                    {c.blocked && <span className="ms-2 rounded bg-red-100 px-1.5 text-xs text-red-700">Restricted</span>}
                    <span className="block text-xs text-ink/50">{[c.code, c.company].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block" dir="ltr">{c.phone ?? ""}</span>
                    <span className="block text-xs text-ink/50">{c.email ?? ""}</span>
                  </td>
                  <td className="px-4 py-3">{customerTypes[c.type] ?? c.type}</td>
                  <td className="px-4 py-3 text-center">{c.quotations?.[0]?.count ?? 0}</td>
                  <td className="px-4 py-3 text-center">{c.bookings?.[0]?.count ?? 0}</td>
                  <td className="px-4 py-3 text-ink/60">{fmtDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
