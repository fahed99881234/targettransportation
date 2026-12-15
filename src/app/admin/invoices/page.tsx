import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { paymentSummary, payStatusBadge, payStatusLabel, type InvoiceRow, type PaymentRow, type PayStatus } from "@/lib/invoice";
import { money, riyadhToday, type Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { btnGold, btnSecondary, Empty, fmtDate, inputCls, labelCls, PageHeader, SetupNeeded } from "../ui";
import { invoiceTotalsByCurrency } from "./load";

type Row = InvoiceRow & { payments: PaymentRow[] };

const groups: Record<string, { label: string; match?: (s: PayStatus, overdue: boolean) => boolean }> = {
  all: { label: "All" },
  unpaid: { label: "Not fully paid", match: (s) => s === "unpaid" || s === "partial" },
  overdue: { label: "Overdue", match: (_, o) => o },
  paid: { label: "Paid", match: (s) => s === "paid" || s === "overpaid" },
  draft: { label: "Drafts", match: (s) => s === "draft" },
  void: { label: "Void / refunded", match: (s) => s === "void" || s === "refunded" },
};

type Search = { status?: string; q?: string; from?: string; to?: string };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin("invoices");
  const sp = await searchParams;
  const status = sp.status && sp.status in groups ? sp.status : "all";
  let query = adminDb().from("invoices").select("*, payments(kind, amount_minor)").order("created_at", { ascending: false }).limit(1000);
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) query = query.gte("created_at", sp.from);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) query = query.lte("created_at", sp.to + "T23:59:59");
  const { data, error } = await query;
  if (error) {
    return (
      <div>
        <PageHeader title="Invoices" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }

  const today = riyadhToday();
  const all = (data ?? []) as Row[];
  const totals = invoiceTotalsByCurrency(all);
  const term = (sp.q ?? "").trim().toLowerCase();
  const digits = term.replace(/\D/g, "");
  const rows = all
    .map((r) => {
      const sum = paymentSummary(r, r.payments ?? []);
      const overdue = r.status === "issued" && sum.balance > 0 && !!r.due_date && r.due_date < today;
      return { r, sum, overdue };
    })
    .filter(({ r, sum, overdue }) => {
      if (groups[status].match && !groups[status].match!(sum.status, overdue)) return false;
      if (!term) return true;
      const hay = [r.number, r.bill_to?.name, r.bill_to?.company, r.bill_to?.email, r.trip].join(" ").toLowerCase();
      return hay.includes(term) || (digits.length >= 4 && (r.bill_to?.phone ?? "").replace(/\D/g, "").includes(digits));
    });

  const qs = (patch: Partial<Search>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v && !(k === "status" && v === "all")) p.set(k, v);
    const s = p.toString();
    return `/admin/invoices/${s ? "?" + s : ""}`;
  };

  return (
    <div>
      <PageHeader title="Invoices" subtitle={`${rows.length} shown`} actions={<Link href="/admin/invoices/new/" className={btnGold}>+ New invoice</Link>} />

      {Object.keys(totals).length > 0 && (
        <div className="mb-6 space-y-3">
          {Object.entries(totals).map(([cur, t]) => (
            <div key={cur} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Invoiced", t.invoiced, `${t.count} issued invoice${t.count === 1 ? "" : "s"}`, "text-navy"],
                ["Collected", t.collected - t.refunded, t.refunded ? `after ${money(t.refunded, cur as Currency)} refunds` : "payments received", "text-green-700"],
                ["Outstanding", t.outstanding, "still to be paid", "text-amber-700"],
                ["Overdue", t.overdue, "past the due date", t.overdue ? "text-red-700" : "text-navy"],
              ].map(([k, val, sub, cls]) => (
                <div key={k as string} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-ink/55">{k} · {cur}</p>
                  <p className={`mt-1 text-xl font-bold tabular-nums ${cls}`}>{money(val as number, cur as Currency)}</p>
                  <p className="text-xs text-ink/50">{sub}</p>
                </div>
              ))}
            </div>
          ))}
          {(sp.from || sp.to) && <p className="text-xs text-ink/50">Totals cover invoices created in the selected dates.</p>}
        </div>
      )}

      <nav className="flex flex-wrap gap-2">
        {Object.entries(groups).map(([k, g]) => (
          <Link key={k} href={qs({ status: k })} className={`rounded-full px-4 py-1.5 text-sm font-medium ${status === k ? "bg-navy text-white" : "bg-white text-navy hover:bg-cream"}`}>
            {g.label}
          </Link>
        ))}
      </nav>

      <form className="mt-4 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <input type="hidden" name="status" value={status} />
        <label className={`${labelCls} lg:col-span-2`}>
          Search
          <input name="q" defaultValue={sp.q} placeholder="Invoice no., customer, phone, route" className={inputCls} />
        </label>
        <label className={labelCls}>
          Created from
          <input type="date" name="from" defaultValue={sp.from} className={inputCls} />
        </label>
        <label className={labelCls}>
          to
          <input type="date" name="to" defaultValue={sp.to} className={inputCls} />
        </label>
        <div className="flex items-end gap-2">
          <button className={`${btnSecondary} flex-1`}>Filter</button>
          <Link href="/admin/invoices/" className="px-2 py-2 text-sm text-ink/60 hover:underline">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty title="No invoices found" href="/admin/invoices/new/" cta="New invoice">
            {term || sp.from || sp.to || status !== "all" ? "Try a different search or filter." : "Create an invoice from an accepted quotation, a booking, or from scratch."}
          </Empty>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Issued</th>
                <th className="px-4 py-3 font-medium">Due</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Balance</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map(({ r, sum, overdue }) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/invoices/${r.id}/`} className="font-mono text-xs font-semibold text-navy hover:text-gold-dark">
                      {r.number ?? "Draft"}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/invoices/${r.id}/`} className="block font-medium text-navy hover:underline">{r.bill_to?.name || "—"}</Link>
                    <span className="block text-xs text-ink/50">{r.bill_to?.company || r.bill_to?.phone || ""}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{fmtDate(r.issue_date)}</td>
                  <td className={`px-4 py-3 whitespace-nowrap ${overdue ? "font-semibold text-red-700" : ""}`}>{fmtDate(r.due_date)}</td>
                  <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-navy">{money(Number(r.total_minor), r.currency)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{r.status === "issued" && sum.balance !== 0 ? money(sum.balance, r.currency) : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${payStatusBadge[sum.status]}`}>{payStatusLabel[sum.status]}</span>
                    {overdue && <span className="mt-1 block text-xs text-red-600">Overdue</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
