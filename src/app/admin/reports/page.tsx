import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { expenseCategories } from "@/lib/expenses";
import { paymentSummary, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { addDays, money, riyadhToday, type Currency } from "@/lib/quote";
import { monthsBetween, rank, routeKey, summarize, type Ranked, type RTrip, type Totals } from "@/lib/reports";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { btnSecondary, Card, inputCls, labelCls, PageHeader, SetupNeeded } from "../ui";

const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const monthEnd = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

function presets(today: string) {
  const ym = today.slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const back11 = new Date(Date.UTC(y, m - 12, 1)).toISOString().slice(0, 7);
  return [
    { label: "This month", from: `${ym}-01`, to: today },
    { label: "Last month", from: `${prev}-01`, to: monthEnd(prev) },
    { label: "This year", from: `${y}-01-01`, to: today },
    { label: "Last 12 months", from: `${back11}-01`, to: today },
  ];
}

const fmtMonth = (ym: string) => new Date(ym + "-15T00:00:00Z").toLocaleDateString("en-GB", { month: "short", year: "numeric" });
const moneyList = (v: Record<string, number>) =>
  Object.keys(v).length ? Object.entries(v).map(([c, n]) => money(n, c as Currency)).join(" + ") : "—";

function RankTable({ title, rows, head, valueLabel, extraLabel, empty }: { title: string; rows: Ranked[]; head: string; valueLabel?: string; extraLabel?: string; empty: string }) {
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <p className="text-sm text-ink/55">{empty}</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-ink/50">
            <tr>
              <th className="pb-2 font-medium">{head}</th>
              <th className="pb-2 text-right font-medium">Trips</th>
              {valueLabel && <th className="pb-2 text-right font-medium">{valueLabel}</th>}
              {extraLabel && <th className="pb-2 text-right font-medium">{extraLabel}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {rows.slice(0, 10).map((r) => (
              <tr key={r.key}>
                <td className="py-2 pe-3 text-navy">{r.key}</td>
                <td className="py-2 text-right font-semibold tabular-nums">{r.count}</td>
                {valueLabel && <td className="py-2 ps-3 text-right tabular-nums whitespace-nowrap">{moneyList(r.value)}</td>}
                {extraLabel && <td className="py-2 ps-3 text-right tabular-nums whitespace-nowrap">{moneyList(r.extra)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const today = riyadhToday();
  const list = presets(today);
  const from = isDate(sp.from) ? sp.from! : list[0].from;
  const to = isDate(sp.to) && sp.to! >= from ? sp.to! : isDate(sp.to) ? from : list[0].to;
  const db = adminDb();
  const settings = await getSettings();

  const [inv, pay, trips, exp, quotes, open, drivers, vehicles] = await Promise.all([
    db.from("invoices").select("issue_date, currency, subtotal_minor, vat_minor, total_minor, bill_to").eq("status", "issued").gte("issue_date", from).lte("issue_date", to).limit(10000),
    db.from("payments").select("paid_on, kind, amount_minor, method, invoices(currency)").gte("paid_on", from).lte("paid_on", to).limit(10000),
    db.from("bookings").select("travel_date, currency, status, amount_minor, driver_pay_minor, pickup, dropoff, vehicle, vehicle_id, driver_id").gte("travel_date", from).lte("travel_date", to).neq("status", "new").limit(10000),
    db.from("expenses").select("spent_on, currency, category, amount_minor").gte("spent_on", from).lte("spent_on", to).limit(10000),
    db.from("quotations").select("status, created_at").gte("created_at", from).lte("created_at", to + "T23:59:59").limit(10000),
    db.from("invoices").select("currency, total_minor, due_date, bill_to, customer_id, payments(kind, amount_minor)").eq("status", "issued").limit(10000),
    db.from("drivers").select("id, name"),
    db.from("vehicles").select("id, name"),
  ]);
  const err = inv.error ?? pay.error ?? exp.error ?? trips.error;
  if (err) {
    return (
      <div>
        <PageHeader title="Reports" />
        <SetupNeeded error={err.message} />
      </div>
    );
  }

  const dName = new Map((drivers.data ?? []).map((d) => [d.id, d.name as string]));
  const vName = new Map((vehicles.data ?? []).map((v) => [v.id, v.name as string]));
  const invRows = (inv.data ?? []).map((i) => ({ ...i, customer: (i.bill_to as { name?: string; company?: string })?.company || (i.bill_to as { name?: string })?.name || "—" }));
  const payRows = (pay.data ?? []).map((p) => ({ ...p, currency: (p.invoices as unknown as { currency: string } | null)?.currency ?? settings.defaultCurrency })) as unknown as Parameters<typeof summarize>[1];
  const tripRows: RTrip[] = (trips.data ?? []).map((b) => ({
    travel_date: b.travel_date,
    currency: b.currency,
    status: b.status,
    amount_minor: b.amount_minor,
    driver_pay_minor: b.driver_pay_minor,
    route: routeKey(b.pickup, b.dropoff),
    vehicle: (b.vehicle_id && vName.get(b.vehicle_id)) || b.vehicle || "Not set",
    driver: (b.driver_id && dName.get(b.driver_id)) || "",
  }));
  const { byCur, byMonth } = summarize(invRows, payRows, tripRows, (exp.data ?? []) as Parameters<typeof summarize>[3], settings.defaultCurrency);
  const months = monthsBetween(from, to);

  const done = tripRows.filter((t) => t.status === "completed");
  const cur = (t: RTrip) => t.currency ?? settings.defaultCurrency;
  const routes = rank(done, (t) => t.route, (t) => (t.amount_minor ? [cur(t), Number(t.amount_minor)] : null));
  const vehiclesR = rank(done, (t) => t.vehicle, (t) => (t.amount_minor ? [cur(t), Number(t.amount_minor)] : null));
  const driversR = rank(done.filter((t) => t.driver), (t) => t.driver, (t) => (t.amount_minor ? [cur(t), Number(t.amount_minor)] : null), (t) => (t.driver_pay_minor ? [cur(t), Number(t.driver_pay_minor)] : null));
  const customersR = rank(invRows, (i) => i.customer, (i) => [i.currency, Number(i.subtotal_minor)]).sort((a, b) => (Object.values(b.value)[0] ?? 0) - (Object.values(a.value)[0] ?? 0));
  const expCats = rank((exp.data ?? []) as { category: string; currency: string; amount_minor: number }[], (e) => expenseCategories[e.category] ?? e.category, (e) => [e.currency, Number(e.amount_minor)]).sort((a, b) => (Object.values(b.value)[0] ?? 0) - (Object.values(a.value)[0] ?? 0));

  const tripCount = (st: string) => tripRows.filter((t) => t.status === st).length;
  const q = quotes.data ?? [];
  const won = q.filter((x) => x.status === "accepted" || x.status === "converted").length;
  const decided = q.filter((x) => ["accepted", "converted", "rejected", "expired"].includes(x.status)).length;

  // Who owes money now (not limited to the dates).
  const owed = rank(
    ((open.data ?? []) as unknown as (InvoiceRow & { payments: PaymentRow[] })[]).filter((i) => paymentSummary(i, i.payments ?? []).balance > 0),
    (i) => i.bill_to?.company || i.bill_to?.name || "—",
    (i) => [i.currency, paymentSummary(i, i.payments ?? []).balance],
    (i) => (i.due_date && i.due_date < today ? [i.currency, paymentSummary(i, i.payments ?? []).balance] : null),
  ).sort((a, b) => (Object.values(b.value)[0] ?? 0) - (Object.values(a.value)[0] ?? 0));

  const currencies = Object.keys(byCur).length ? Object.keys(byCur) : [settings.defaultCurrency];
  const exportLink = (kind: string) => `/admin/reports/export/?kind=${kind}&from=${from}&to=${to}`;
  const row = (label: string, k: keyof Totals, c: string, cls = "") => (
    <div className={`flex justify-between gap-3 py-1 ${cls}`}>
      <span className="text-ink/65">{label}</span>
      <span className="tabular-nums">{money(byCur[c]?.[k] ?? 0, c as Currency)}</span>
    </div>
  );

  return (
    <div>
      <PageHeader title="Reports" subtitle={`${from} to ${to}`} />

      <div className="flex flex-wrap items-end gap-2">
        {list.map((p) => (
          <Link key={p.label} href={`/admin/reports/?from=${p.from}&to=${p.to}`} className={`rounded-full px-4 py-1.5 text-sm font-medium ${p.from === from && p.to === to ? "bg-navy text-white" : "bg-white text-navy hover:bg-cream"}`}>
            {p.label}
          </Link>
        ))}
        <form className="ms-auto flex flex-wrap items-end gap-2">
          <label className={labelCls}>
            From
            <input type="date" name="from" defaultValue={from} className={inputCls} />
          </label>
          <label className={labelCls}>
            To
            <input type="date" name="to" defaultValue={to} max={addDays(today, 365)} className={inputCls} />
          </label>
          <button className={btnSecondary}>Show</button>
        </form>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {currencies.map((c) => {
          const t = byCur[c];
          return (
            <section key={c} className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-ink/55">Profit · {c}</p>
                  <p className={`mt-1 text-3xl font-bold tabular-nums ${t && t.profit < 0 ? "text-red-700" : "text-green-700"}`}>{money(t?.profit ?? 0, c as Currency)}</p>
                </div>
                <p className="text-end text-xs text-ink/55">
                  Cash in − out<br />
                  <b className="text-sm text-navy">{money(t?.cash ?? 0, c as Currency)}</b>
                </p>
              </div>
              <div className="mt-4 grid gap-x-6 text-sm sm:grid-cols-2">
                <div>
                  {row("Sales (invoiced, without VAT)", "revenue", c, "font-semibold text-navy")}
                  {row("VAT on invoices", "vat", c)}
                  {row("Payments received", "received", c)}
                  {row("Refunds", "refunded", c)}
                </div>
                <div>
                  {row("Driver pay (completed trips)", "driverPay", c)}
                  {row("Expenses", "expenses", c)}
                  <div className="flex justify-between gap-3 border-t border-black/10 py-1 font-semibold text-navy">
                    <span>Total costs</span>
                    <span className="tabular-nums">{money((t?.driverPay ?? 0) + (t?.expenses ?? 0), c as Currency)}</span>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-ink/50">Profit = sales invoiced in these dates (without VAT) − driver pay − expenses. Cash = money received − refunds − driver pay − expenses.</p>
            </section>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {(
          [
            ["Trips completed", done.length],
            ["Cancelled", tripCount("cancelled")],
            ["No show", tripCount("no_show")],
            ["Quotations made", q.length],
            ["Quotation conversion", decided ? `${Math.round((won / decided) * 100)}%` : "—"],
          ] as [string, string | number][]
        ).map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wider text-ink/55">{k}</p>
            <p className="mt-1 text-xl font-bold text-navy">{v}</p>
          </div>
        ))}
      </div>

      {months.length > 1 && (
        <Card title="Month by month" className="mt-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink/50">
                <tr>
                  <th className="pb-2 font-medium">Month</th>
                  <th className="pb-2 font-medium">Currency</th>
                  <th className="pb-2 text-right font-medium">Sales</th>
                  <th className="pb-2 text-right font-medium">Received</th>
                  <th className="pb-2 text-right font-medium">Driver pay</th>
                  <th className="pb-2 text-right font-medium">Expenses</th>
                  <th className="pb-2 text-right font-medium">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {months.flatMap((m) =>
                  currencies.map((c) => {
                    const t = byMonth[m]?.[c];
                    return (
                      <tr key={m + c} className={t ? "" : "text-ink/35"}>
                        <td className="py-2">{fmtMonth(m)}</td>
                        <td className="py-2 text-xs">{c}</td>
                        <td className="py-2 text-right tabular-nums">{money(t?.revenue ?? 0, c as Currency)}</td>
                        <td className="py-2 text-right tabular-nums">{money((t?.received ?? 0) - (t?.refunded ?? 0), c as Currency)}</td>
                        <td className="py-2 text-right tabular-nums">{money(t?.driverPay ?? 0, c as Currency)}</td>
                        <td className="py-2 text-right tabular-nums">{money(t?.expenses ?? 0, c as Currency)}</td>
                        <td className={`py-2 text-right font-semibold tabular-nums ${t && t.profit < 0 ? "text-red-700" : "text-navy"}`}>{money(t?.profit ?? 0, c as Currency)}</td>
                      </tr>
                    );
                  }),
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <RankTable title="Top routes (completed trips)" rows={routes} head="Route" valueLabel="Trip value" empty="No completed trips in these dates." />
        <RankTable title="Vehicles" rows={vehiclesR} head="Vehicle" valueLabel="Trip value" empty="No completed trips in these dates." />
        <RankTable title="Drivers" rows={driversR} head="Driver" valueLabel="Trip value" extraLabel="Driver pay" empty="No completed trips with a driver in these dates." />
        <Card title="Expenses by category">
          {expCats.length === 0 ? (
            <p className="text-sm text-ink/55">No expenses entered for these dates. <Link href="/admin/expenses/" className="text-gold-dark hover:underline">Add expenses</Link></p>
          ) : (
            <ul className="divide-y divide-black/5 text-sm">
              {expCats.map((e) => (
                <li key={e.key} className="flex justify-between gap-3 py-2">
                  <span className="text-navy">{e.key} <span className="text-xs text-ink/45">({e.count})</span></span>
                  <span className="font-semibold tabular-nums">{moneyList(e.value)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Top customers (invoiced, without VAT)">
          {customersR.length === 0 ? (
            <p className="text-sm text-ink/55">No invoices issued in these dates.</p>
          ) : (
            <ul className="divide-y divide-black/5 text-sm">
              {customersR.slice(0, 10).map((c) => (
                <li key={c.key} className="flex justify-between gap-3 py-2">
                  <span className="text-navy">{c.key} <span className="text-xs text-ink/45">({c.count} invoice{c.count === 1 ? "" : "s"})</span></span>
                  <span className="font-semibold tabular-nums">{moneyList(c.value)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Who owes money (today)">
          {owed.length === 0 ? (
            <p className="text-sm text-ink/55">Nothing outstanding.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink/50">
                <tr>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 text-right font-medium">Balance</th>
                  <th className="pb-2 text-right font-medium">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {owed.slice(0, 10).map((o) => (
                  <tr key={o.key}>
                    <td className="py-2 text-navy">{o.key} <span className="text-xs text-ink/45">({o.count})</span></td>
                    <td className="py-2 text-right font-semibold tabular-nums">{moneyList(o.value)}</td>
                    <td className="py-2 text-right tabular-nums text-red-700">{Object.keys(o.extra).length ? moneyList(o.extra) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Link href="/admin/invoices/?status=unpaid" className="mt-3 block text-sm text-gold-dark hover:underline">Unpaid invoices →</Link>
        </Card>
      </div>

      <Card title="Download for Excel" className="mt-6">
        <p className="mb-3 text-sm text-ink/60">CSV files for {from} to {to}. They open in Excel and Google Sheets (Arabic text included).</p>
        <div className="flex flex-wrap gap-2">
          {[
            ["invoices", "Invoices"],
            ["payments", "Payments & refunds"],
            ["expenses", "Expenses"],
            ["trips", "Trips"],
          ].map(([k, l]) => (
            <a key={k} href={exportLink(k)} className={btnSecondary}>⬇ {l}</a>
          ))}
        </div>
      </Card>
    </div>
  );
}
