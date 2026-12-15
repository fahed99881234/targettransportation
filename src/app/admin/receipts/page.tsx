import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { paymentMethods, receiptWhatsappText, type BillTo, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { money, riyadhToday, type Currency } from "@/lib/quote";
import { site } from "@/lib/site";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { ReceiptSend } from "../invoices/InvoiceActions";
import { btnGold, btnSecondary, Empty, fmtDate, inputCls, labelCls, Notice, PageHeader, SetupNeeded } from "../ui";

type Row = PaymentRow & { invoices: Pick<InvoiceRow, "id" | "number" | "currency" | "language" | "public_token" | "status" | "trip"> & { bill_to: BillTo } };
type Search = { q?: string; from?: string; to?: string; method?: string; kind?: string; created?: string };

const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

export default async function ReceiptsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin("invoices");
  const sp = await searchParams;
  let query = adminDb()
    .from("payments")
    .select("*, invoices(id, number, currency, language, public_token, status, trip, bill_to)")
    .order("paid_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1000);
  if (isDate(sp.from)) query = query.gte("paid_on", sp.from);
  if (isDate(sp.to)) query = query.lte("paid_on", sp.to);
  if (sp.method && sp.method in paymentMethods) query = query.eq("method", sp.method);
  if (sp.kind === "payment" || sp.kind === "refund") query = query.eq("kind", sp.kind);
  const [{ data, error }, settings] = await Promise.all([query, getSettings()]);
  if (error) {
    return (
      <div>
        <PageHeader title="Receipts" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }

  const term = (sp.q ?? "").trim().toLowerCase();
  const digits = term.replace(/\D/g, "");
  const rows = ((data ?? []) as Row[]).filter((p) => {
    if (!term) return true;
    const b = p.invoices?.bill_to;
    const hay = [p.receipt_number, p.reference, p.notes, p.invoices?.number, b?.name, b?.company, b?.email, p.invoices?.trip].join(" ").toLowerCase();
    return hay.includes(term) || (digits.length >= 4 && (b?.phone ?? "").replace(/\D/g, "").includes(digits));
  });

  // Totals of what is shown, per currency, and how it was paid.
  const totals: Record<string, { received: number; refunded: number; count: number; byMethod: Record<string, number> }> = {};
  for (const p of rows) {
    const cur = p.invoices?.currency ?? "SAR";
    const t = (totals[cur] ??= { received: 0, refunded: 0, count: 0, byMethod: {} });
    const amt = Number(p.amount_minor);
    t.count++;
    if (p.kind === "refund") t.refunded += amt;
    else t.received += amt;
    t.byMethod[p.method] = (t.byMethod[p.method] ?? 0) + (p.kind === "refund" ? -amt : amt);
  }

  const today = riyadhToday();
  const monthStart = today.slice(0, 8) + "01";
  const qs = (patch: Partial<Search>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, created: undefined, ...patch })) if (v) p.set(k, v);
    const s = p.toString();
    return `/admin/receipts/${s ? "?" + s : ""}`;
  };
  const ranges = [
    { label: "Today", from: today, to: today },
    { label: "This month", from: monthStart, to: today },
    { label: "All dates", from: undefined, to: undefined },
  ];
  const created = rows.find((r) => r.receipt_number === sp.created);

  return (
    <div>
      <PageHeader
        title="Receipts"
        subtitle={`${rows.length} shown${sp.from || sp.to ? ` · ${sp.from ? fmtDate(sp.from) : "…"} – ${sp.to ? fmtDate(sp.to) : "…"}` : ""}`}
        actions={<Link href="/admin/receipts/new/" className={btnGold}>+ New receipt</Link>}
      />

      {created && (
        <div className="mb-5">
          <Notice kind="success">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                Receipt <b className="font-mono">{created.receipt_number}</b> created for {money(Number(created.amount_minor), created.invoices.currency)}. Send it to the customer:
              </span>
              <ReceiptSend
                paymentId={created.id}
                link={`/i/${created.invoices.public_token}/r/${created.receipt_number}/`}
                whatsappText={receiptWhatsappText({ lang: created.invoices.language, name: created.invoices.bill_to?.name ?? "", receipt: created.receipt_number ?? "", amount: money(Number(created.amount_minor), created.invoices.currency, created.invoices.language), refund: false, link: `${site.url}/i/${created.invoices.public_token}/r/${created.receipt_number}/`, company: settings.displayName })}
                phone={created.invoices.bill_to?.phone ?? ""}
                email={created.invoices.bill_to?.email ?? ""}
                sentAt={created.sent_at ?? null}
              />
            </div>
          </Notice>
        </div>
      )}

      {Object.keys(totals).length > 0 && (
        <div className="mb-6 space-y-3">
          {Object.entries(totals).map(([cur, t]) => (
            <div key={cur} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-ink/55">Received · {cur}</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-green-700">{money(t.received, cur as Currency)}</p>
                <p className="text-xs text-ink/50">{t.count} receipt{t.count === 1 ? "" : "s"}</p>
              </div>
              <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-ink/55">Refunded · {cur}</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-red-700">{money(t.refunded, cur as Currency)}</p>
              </div>
              <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-ink/55">Net · {cur}</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-navy">{money(t.received - t.refunded, cur as Currency)}</p>
              </div>
              <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-ink/55">By method · {cur}</p>
                <ul className="mt-1 space-y-0.5 text-sm">
                  {Object.entries(t.byMethod).map(([m, v]) => (
                    <li key={m} className="flex justify-between gap-2">
                      <span className="text-ink/65">{paymentMethods[m]?.en ?? m}</span>
                      <span className="font-semibold tabular-nums text-navy">{money(v, cur as Currency)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      <nav className="flex flex-wrap gap-2">
        {ranges.map((r) => {
          const on = (sp.from ?? undefined) === r.from && (sp.to ?? undefined) === r.to;
          return (
            <Link key={r.label} href={qs({ from: r.from, to: r.to })} className={`rounded-full px-4 py-1.5 text-sm font-medium ${on ? "bg-navy text-white" : "bg-white text-navy hover:bg-cream"}`}>
              {r.label}
            </Link>
          );
        })}
      </nav>

      <form className="mt-4 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <label className={`${labelCls} lg:col-span-2`}>
          Search
          <input name="q" defaultValue={sp.q} placeholder="Receipt no., customer, phone, reference" className={inputCls} />
        </label>
        <label className={labelCls}>
          Paid from
          <input type="date" name="from" defaultValue={sp.from} className={inputCls} />
        </label>
        <label className={labelCls}>
          to
          <input type="date" name="to" defaultValue={sp.to} className={inputCls} />
        </label>
        <label className={labelCls}>
          Method
          <select name="method" defaultValue={sp.method ?? ""} className={inputCls}>
            <option value="">Any</option>
            {Object.entries(paymentMethods).map(([k, m]) => <option key={k} value={k}>{m.en}</option>)}
          </select>
        </label>
        <label className={labelCls}>
          Type
          <select name="kind" defaultValue={sp.kind ?? ""} className={inputCls}>
            <option value="">Payments &amp; refunds</option>
            <option value="payment">Payments</option>
            <option value="refund">Refunds</option>
          </select>
        </label>
        <div className="flex items-end gap-2 lg:col-span-6">
          <button className={btnSecondary}>Filter</button>
          <Link href="/admin/receipts/" className="px-2 py-2 text-sm text-ink/60 hover:underline">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty title="No receipts found" href="/admin/receipts/new/" cta="New receipt">
            {term || sp.from || sp.to || sp.method || sp.kind ? "Try a different search or filter." : "A receipt is made every time you record a payment on an invoice, or with + New receipt for money received directly."}
          </Empty>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Receipt</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 text-right font-medium">Send</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((p) => {
                const inv = p.invoices;
                const refund = p.kind === "refund";
                const link = `/i/${inv.public_token}/r/${p.receipt_number}/`;
                return (
                  <tr key={p.id} className={`hover:bg-slate-50 ${p.receipt_number === sp.created ? "bg-green-50" : ""}`}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-navy">{p.receipt_number}</span>
                      {refund && <span className="ms-1.5 rounded bg-red-100 px-1.5 text-[10px] font-semibold text-red-700">Refund</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{fmtDate(p.paid_on)}</td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-navy">{inv.bill_to?.name || "—"}</span>
                      <span className="block text-xs text-ink/50">{inv.bill_to?.phone || inv.bill_to?.company || ""}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/invoices/${inv.id}/`} className="font-mono text-xs text-gold-dark hover:underline">{inv.number ?? "—"}</Link>
                      {inv.status === "void" && <span className="ms-1 text-[10px] text-ink/50">void</span>}
                    </td>
                    <td className="px-4 py-3">
                      {paymentMethods[p.method]?.en ?? p.method}
                      {p.reference && <span className="block text-xs text-ink/50">{p.reference}</span>}
                    </td>
                    <td className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${refund ? "text-red-700" : "text-navy"}`}>
                      {refund ? "−" : ""}{money(Number(p.amount_minor), inv.currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ReceiptSend
                        paymentId={p.id}
                        link={link}
                        whatsappText={receiptWhatsappText({ lang: inv.language, name: inv.bill_to?.name ?? "", receipt: p.receipt_number ?? "", amount: money(Number(p.amount_minor), inv.currency, inv.language), refund, link: site.url + link, company: settings.displayName })}
                        phone={inv.bill_to?.phone ?? ""}
                        email={inv.bill_to?.email ?? ""}
                        sentAt={p.sent_at ?? null}
                      />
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
