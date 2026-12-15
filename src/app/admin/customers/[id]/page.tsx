import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { currencies, headlineOption, money, optionTotals, routeText, statusBadge, statusLabel, type Currency, type QuotationRow } from "@/lib/quote";
import { paymentSummary, payStatusBadge, payStatusLabel, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { adminDb } from "@/lib/supabase";
import { customerTypes, type Customer } from "@/lib/tbms";
import { ConfirmButton } from "../../bookings/BookingControls";
import { deleteCustomer, saveCustomer } from "../../tbms-actions";
import { btnGold, btnPrimary, Card, fmtDate, inputCls, labelCls, Notice } from "../../ui";

type Booking = { id: string; created_at: string; pickup: string; dropoff: string; travel_date: string | null; status: string; vehicle: string | null; amount_minor: number | null; currency: string | null };

export default async function CustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdmin("customers");
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = adminDb();

  let c: Customer | null = null;
  let quotes: QuotationRow[] = [];
  let bookings: Booking[] = [];
  let invoices: (InvoiceRow & { payments: PaymentRow[] })[] = [];
  if (!isNew) {
    const [cr, qr, br, ir] = await Promise.all([
      db.from("customers").select("*").eq("id", id).maybeSingle(),
      db.from("quotations").select("*").eq("customer_id", id).order("created_at", { ascending: false }).limit(100),
      db.from("bookings").select("id, created_at, pickup, dropoff, travel_date, status, vehicle, amount_minor, currency").eq("customer_id", id).order("created_at", { ascending: false }).limit(100),
      db.from("invoices").select("*, payments(kind, amount_minor)").eq("customer_id", id).order("created_at", { ascending: false }).limit(100),
    ]);
    if (!cr.data) notFound();
    c = cr.data as Customer;
    quotes = (qr.data ?? []) as QuotationRow[];
    bookings = (br.data ?? []) as Booking[];
    invoices = (ir.data ?? []) as typeof invoices;
  }
  const owed = new Map<string, number>();
  for (const i of invoices) {
    const b = paymentSummary(i, i.payments ?? []).balance;
    if (i.status === "issued" && b > 0) owed.set(i.currency, (owed.get(i.currency) ?? 0) + b);
  }

  const value = new Map<string, number>();
  for (const b of bookings) if (b.amount_minor && b.currency && b.status !== "cancelled") value.set(b.currency, (value.get(b.currency) ?? 0) + b.amount_minor);
  const lastTrip = bookings.find((b) => ["completed", "confirmed", "assigned", "on_the_way", "picked_up"].includes(b.status));
  const vehicleCounts = new Map<string, number>();
  for (const b of bookings) if (b.vehicle) vehicleCounts.set(b.vehicle, (vehicleCounts.get(b.vehicle) ?? 0) + 1);
  const preferred = [...vehicleCounts].sort((a, b) => b[1] - a[1])[0]?.[0];
  const wa = (c?.phone ?? "").replace(/\D/g, "");

  return (
    <div>
      <Link href="/admin/customers/" className="text-sm text-ink/60 hover:underline">← All customers</Link>
      <div className="mb-6 mt-1 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{isNew ? "New customer" : c!.name || "(no name)"}</h1>
          {c && (
            <p className="mt-1 text-sm text-ink/60">
              {c.code} · {customerTypes[c.type]} · customer since {fmtDate(c.created_at)}
              {c.vip && <span className="ms-2 rounded bg-gold/20 px-1.5 text-xs text-gold-dark">VIP</span>}
            </p>
          )}
        </div>
        {c && (
          <div className="flex flex-wrap gap-2">
            {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="inline-flex items-center rounded-lg bg-[#25D366] px-4 py-2 text-sm font-medium text-white">WhatsApp</a>}
            <Link href={`/admin/invoices/new/?customer=${c.id}`} className="inline-flex items-center rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-cream">+ Invoice</Link>
            <Link href={`/admin/quotations/new/?customer=${c.id}`} className={btnGold}>+ New quotation</Link>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
        {sp.saved && <Notice kind="success">Saved.</Notice>}
        {c?.blocked && <Notice kind="error"><b>Restricted customer.</b> {c.blocked_reason}</Notice>}
      </div>

      {c && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Quotations", String(quotes.length)],
            ["Bookings", String(bookings.length)],
            ["Booking value", value.size ? [...value].map(([cur, v]) => money(v, cur as Currency)).join(" + ") : "—"],
            ["Balance due", owed.size ? [...owed].map(([cur, v]) => money(v, cur as Currency)).join(" + ") : "—"],
            ["Last trip", lastTrip ? `${fmtDate(lastTrip.travel_date ?? lastTrip.created_at)}` : "—"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-wider text-ink/55">{k}</p>
              <p className="mt-1 text-lg font-bold text-navy">{v}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card title="Profile">
          <form action={saveCustomer} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={c?.id ?? ""} />
            <label className={`${labelCls} sm:col-span-2`}>
              Full name *
              <input name="name" required defaultValue={c?.name} className={inputCls} />
            </label>
            <label className={labelCls}>
              WhatsApp (with country code)
              <input name="phone" defaultValue={c?.phone ?? ""} className={inputCls} dir="ltr" placeholder="+966 5…" />
            </label>
            <label className={labelCls}>
              Alternative number
              <input name="alt_phone" defaultValue={c?.alt_phone ?? ""} className={inputCls} dir="ltr" />
            </label>
            <label className={labelCls}>
              Email
              <input name="email" type="email" defaultValue={c?.email ?? ""} className={inputCls} />
            </label>
            <label className={labelCls}>
              Company
              <input name="company" defaultValue={c?.company ?? ""} className={inputCls} />
            </label>
            <label className={labelCls}>
              Type
              <select name="type" defaultValue={c?.type ?? "individual"} className={inputCls}>
                {Object.entries(customerTypes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Nationality
              <input name="nationality" defaultValue={c?.nationality ?? ""} className={inputCls} />
            </label>
            <label className={labelCls}>
              Preferred currency
              <select name="preferred_currency" defaultValue={c?.preferred_currency ?? ""} className={inputCls}>
                <option value="">—</option>
                {currencies.map((x) => <option key={x}>{x}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Tags (comma separated)
              <input name="tags" defaultValue={c?.tags?.join(", ")} className={inputCls} placeholder="corporate, airport, repeat" />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Billing address
              <textarea name="billing_address" rows={2} defaultValue={c?.billing_address ?? ""} className={inputCls} />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Internal notes (staff only)
              <textarea name="notes" rows={3} defaultValue={c?.notes ?? ""} className={inputCls} />
            </label>
            <div className="flex flex-wrap gap-5 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-navy">
                <input type="checkbox" name="vip" defaultChecked={c?.vip} /> VIP customer
              </label>
              <label className="flex items-center gap-2 text-sm text-navy">
                <input type="checkbox" name="blocked" defaultChecked={c?.blocked} /> Restricted (warn before booking)
              </label>
            </div>
            <label className={`${labelCls} sm:col-span-2`}>
              Restriction reason
              <input name="blocked_reason" defaultValue={c?.blocked_reason ?? ""} className={inputCls} />
            </label>
            <div className="flex items-center justify-between sm:col-span-2">
              <button className={btnPrimary}>{isNew ? "Create customer" : "Save profile"}</button>
            </div>
          </form>
          {c && quotes.length === 0 && bookings.length === 0 && (
            <form action={deleteCustomer} className="mt-3 text-end">
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton message="Delete this customer permanently?" className="text-xs text-red-600 hover:underline">Delete customer</ConfirmButton>
            </form>
          )}
        </Card>

        {c && (
          <div className="space-y-6">
            <Card title="Quotations">
              {quotes.length === 0 ? (
                <p className="text-sm text-ink/55">No quotations yet.</p>
              ) : (
                <ul className="divide-y divide-black/5 text-sm">
                  {quotes.map((q) => {
                    const o = headlineOption(q);
                    return (
                      <li key={q.id}>
                        <Link href={`/admin/quotations/${q.id}/`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 hover:bg-slate-50">
                          <span className="w-32 font-mono text-xs">{q.number}</span>
                          <span className="flex-1 text-navy">{routeText(q.journey)}</span>
                          <span className="font-semibold">{o ? money(optionTotals(o, Number(q.vat_percent)).total, q.currency) : ""}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs ${statusBadge[q.status]}`}>{statusLabel[q.status]}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
            <Card title="Invoices">
              {invoices.length === 0 ? (
                <p className="text-sm text-ink/55">No invoices yet.</p>
              ) : (
                <ul className="divide-y divide-black/5 text-sm">
                  {invoices.map((i) => {
                    const s = paymentSummary(i, i.payments ?? []);
                    return (
                      <li key={i.id}>
                        <Link href={`/admin/invoices/${i.id}/`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 hover:bg-slate-50">
                          <span className="w-32 font-mono text-xs">{i.number ?? "Draft"}</span>
                          <span className="flex-1 text-xs text-ink/60">{fmtDate(i.issue_date ?? i.created_at)}</span>
                          <span className="font-semibold">{money(Number(i.total_minor), i.currency)}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs ${payStatusBadge[s.status]}`}>{payStatusLabel[s.status]}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
            <Card title="Bookings & travel history">
              {preferred && <p className="mb-3 text-xs text-ink/60">Most booked vehicle: <b>{preferred}</b></p>}
              {bookings.length === 0 ? (
                <p className="text-sm text-ink/55">No bookings yet.</p>
              ) : (
                <ul className="divide-y divide-black/5 text-sm">
                  {bookings.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center gap-x-4 py-2.5">
                      <span className="w-28 text-xs text-ink/60">{fmtDate(b.travel_date ?? b.created_at)}</span>
                      <span className="flex-1 text-navy">{b.pickup} → {b.dropoff}</span>
                      <span className="text-xs">{b.amount_minor && b.currency ? money(b.amount_minor, b.currency as Currency) : ""}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs capitalize">{b.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
