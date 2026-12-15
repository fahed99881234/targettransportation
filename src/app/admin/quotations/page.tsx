import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import {
  headlineOption,
  isExpired,
  money,
  optionTotals,
  quoteStatuses,
  routeText,
  statusBadge,
  statusLabel,
  tripTypes,
  type QuotationRow,
  type QuoteStatus,
} from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { expireOldQuotes } from "@/lib/tbms";
import { btnGold, btnSecondary, Empty, fmtDate, inputCls, labelCls, PageHeader, SetupNeeded } from "../ui";

type Row = QuotationRow & { customers: { name: string; phone: string | null; email: string | null } | null };

const groups: Record<string, { label: string; statuses?: QuoteStatus[] }> = {
  all: { label: "All" },
  draft: { label: "Drafts", statuses: ["draft", "pending_approval", "approved"] },
  open: { label: "Waiting for customer", statuses: ["sent", "viewed"] },
  accepted: { label: "Accepted", statuses: ["accepted", "converted"] },
  closed: { label: "Rejected / expired", statuses: ["rejected", "expired", "cancelled"] },
};

type Search = { status?: string; q?: string; from?: string; to?: string; trip?: string; country?: string };

export default async function QuotationsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin("quotations");
  await expireOldQuotes().catch(() => {});
  const sp = await searchParams;
  const status = sp.status && (sp.status in groups || (quoteStatuses as readonly string[]).includes(sp.status)) ? sp.status : "all";
  const db = adminDb();

  let query = db
    .from("quotations")
    .select("*, customers(name, phone, email)")
    .order("created_at", { ascending: false })
    .limit(500);
  const set = groups[status]?.statuses ?? ((quoteStatuses as readonly string[]).includes(status) ? [status] : null);
  if (set) query = query.in("status", set);
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) query = query.gte("created_at", sp.from);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) query = query.lte("created_at", sp.to + "T23:59:59");
  if (sp.trip && sp.trip in tripTypes) query = query.eq("trip_type", sp.trip);

  const { data, error } = await query;
  if (error) {
    return (
      <div>
        <PageHeader title="Quotations" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }

  const term = (sp.q ?? "").trim().toLowerCase();
  const digits = term.replace(/\D/g, "");
  const country = (sp.country ?? "").trim().toLowerCase();
  const rows = ((data ?? []) as Row[]).filter((r) => {
    if (country && ![r.journey?.pickupCountry, r.journey?.destCountry].some((c) => c?.toLowerCase() === country)) return false;
    if (!term) return true;
    const hay = [r.number, r.customers?.name, r.customers?.email, routeText(r.journey), r.journey?.pickupAddress, r.journey?.destAddress, ...(r.options ?? []).map((o) => o.vehicleName)]
      .join(" ")
      .toLowerCase();
    return hay.includes(term) || (digits.length >= 4 && (r.customers?.phone ?? "").replace(/\D/g, "").includes(digits));
  });

  const qs = (patch: Partial<Search>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v && !(k === "status" && v === "all")) p.set(k, v);
    const s = p.toString();
    return `/admin/quotations/${s ? "?" + s : ""}`;
  };

  return (
    <div>
      <PageHeader title="Quotations" subtitle={`${rows.length} shown`} actions={<Link href="/admin/quotations/new/" className={btnGold}>+ New quotation</Link>} />

      <nav className="flex flex-wrap gap-2">
        {Object.entries(groups).map(([k, g]) => (
          <Link key={k} href={qs({ status: k })} className={`rounded-full px-4 py-1.5 text-sm font-medium ${status === k ? "bg-navy text-white" : "bg-white text-navy hover:bg-cream"}`}>
            {g.label}
          </Link>
        ))}
      </nav>

      <form className="mt-4 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <input type="hidden" name="status" value={status} />
        <label className={`${labelCls} lg:col-span-2`}>
          Search
          <input name="q" defaultValue={sp.q} placeholder="Quote no., customer, phone, city, vehicle" className={inputCls} />
        </label>
        <label className={labelCls}>
          Created from
          <input type="date" name="from" defaultValue={sp.from} className={inputCls} />
        </label>
        <label className={labelCls}>
          to
          <input type="date" name="to" defaultValue={sp.to} className={inputCls} />
        </label>
        <label className={labelCls}>
          Trip type
          <select name="trip" defaultValue={sp.trip ?? ""} className={inputCls}>
            <option value="">Any</option>
            {Object.entries(tripTypes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button className={`${btnSecondary} flex-1`}>Filter</button>
          <Link href="/admin/quotations/" className="px-2 py-2 text-sm text-ink/60 hover:underline">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty title="No quotations found" href="/admin/quotations/new/" cta="New quotation">
            {term || sp.from || sp.to ? "Try a different search or filter." : "Create a quotation from scratch or from a website booking request."}
          </Empty>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Quote</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">Trip date</th>
                <th className="px-4 py-3 font-medium">Vehicle</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((r) => {
                const o = headlineOption(r);
                const total = o ? optionTotals(o, Number(r.vat_percent)).total : null;
                const shown = (r.options ?? []).filter((x) => x.showInPdf).length;
                const expired = isExpired(r);
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/quotations/${r.id}/`} className="font-mono text-xs font-semibold text-navy hover:text-gold-dark">
                        {r.number}
                      </Link>
                      {r.revision > 0 && <span className="ms-1 text-xs text-ink/45">rev {r.revision}</span>}
                      {r.created_by === "website" && <span className="mt-0.5 block w-fit rounded bg-sky-100 px-1.5 text-[10px] font-semibold text-sky-800">From website</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-navy">{r.customers?.name ?? "—"}</span>
                      <span className="block text-xs text-ink/50">{r.customers?.phone ?? r.customers?.email ?? ""}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/quotations/${r.id}/`} className="text-navy hover:underline">{routeText(r.journey)}</Link>
                      <span className="block text-xs text-ink/50">{tripTypes[r.trip_type]}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{fmtDate(r.journey?.pickupDate)}</td>
                    <td className="px-4 py-3">
                      {o?.vehicleName || o?.title || "—"}
                      {shown > 1 && <span className="block text-xs text-ink/50">{shown} options</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-navy">{total === null ? "—" : money(total, r.currency)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink/60">{fmtDate(r.created_at)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${statusBadge[r.status]}`}>{statusLabel[r.status]}</span>
                      {expired && <span className="mt-1 block text-xs text-red-600">Past validity</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
