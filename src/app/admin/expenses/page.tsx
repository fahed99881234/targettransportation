import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { expenseCategories, type ExpenseRow } from "@/lib/expenses";
import { paymentMethods } from "@/lib/invoice";
import { money, riyadhToday, type Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { btnSecondary, Card, Empty, fmtDate, inputCls, labelCls, Notice, PageHeader, SetupNeeded } from "../ui";
import ExpenseForm from "./ExpenseForm";

type Search = { month?: string; category?: string; vehicle?: string; saved?: string; error?: string };

function monthRange(m: string) {
  const [y, mo] = m.split("-").map(Number);
  const end = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
  return { from: `${m}-01`, to: end };
}

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin("expenses");
  const sp = await searchParams;
  const month = sp.month && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : riyadhToday().slice(0, 7);
  const { from, to } = monthRange(month);
  const db = adminDb();
  let q = db.from("expenses").select("*").gte("spent_on", from).lte("spent_on", to).order("spent_on", { ascending: false }).order("created_at", { ascending: false });
  if (sp.category && sp.category in expenseCategories) q = q.eq("category", sp.category);
  if (sp.vehicle && /^[0-9a-f-]{36}$/.test(sp.vehicle)) q = q.eq("vehicle_id", sp.vehicle);
  const [{ data, error }, vehicles, drivers, settings, tripPay] = await Promise.all([
    q,
    db.from("vehicles").select("id, name, plate").order("name"),
    db.from("drivers").select("id, name").neq("status", "left").order("name"),
    getSettings(),
    db.from("bookings").select("driver_pay_minor, currency").eq("status", "completed").gte("travel_date", from).lte("travel_date", to).not("driver_pay_minor", "is", null),
  ]);
  if (error) {
    return (
      <div>
        <PageHeader title="Expenses" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }
  const rows = (data ?? []) as ExpenseRow[];
  const vList = (vehicles.data ?? []).map((v) => ({ id: v.id as string, label: `${v.name}${v.plate ? ` · ${v.plate}` : ""}` }));
  const vName = new Map(vList.map((v) => [v.id, v.label]));
  const dList = (drivers.data ?? []) as { id: string; name: string }[];
  const dName = new Map(dList.map((d) => [d.id, d.name]));

  const byCur: Record<string, { total: number; cats: Record<string, number> }> = {};
  for (const e of rows) {
    const t = (byCur[e.currency] ??= { total: 0, cats: {} });
    t.total += Number(e.amount_minor);
    t.cats[e.category] = (t.cats[e.category] ?? 0) + Number(e.amount_minor);
  }
  const payByCur = new Map<string, number>();
  for (const b of tripPay.data ?? []) payByCur.set(b.currency ?? "SAR", (payByCur.get(b.currency ?? "SAR") ?? 0) + Number(b.driver_pay_minor));

  const [y, m] = month.split("-").map(Number);
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    return d.toISOString().slice(0, 7);
  };
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const qs = (mm: string) => `/admin/expenses/?month=${mm}${sp.category ? `&category=${sp.category}` : ""}${sp.vehicle ? `&vehicle=${sp.vehicle}` : ""}`;

  return (
    <div>
      <PageHeader title="Expenses" subtitle={`${label} · ${rows.length} entr${rows.length === 1 ? "y" : "ies"}`} />
      <div className="mb-4 space-y-3">
        {sp.saved && <Notice kind="success">Expense saved.</Notice>}
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
      </div>

      <Card title="Add expense" className="mb-6">
        <ExpenseForm vehicles={vList} drivers={dList} currency={settings.defaultCurrency} />
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={qs(shift(-1))} className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy hover:bg-cream">← {shift(-1)}</Link>
        <span className="rounded-full bg-navy px-4 py-1.5 text-sm font-medium text-white">{label}</span>
        <Link href={qs(shift(1))} className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy hover:bg-cream">{shift(1)} →</Link>
        <form className="ms-auto flex flex-wrap items-end gap-2">
          <input type="hidden" name="month" value={month} />
          <label className={labelCls}>
            Category
            <select name="category" defaultValue={sp.category ?? ""} className={inputCls}>
              <option value="">All</option>
              {Object.entries(expenseCategories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Vehicle
            <select name="vehicle" defaultValue={sp.vehicle ?? ""} className={inputCls}>
              <option value="">All</option>
              {vList.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
          <button className={btnSecondary}>Filter</button>
        </form>
      </div>

      {(Object.keys(byCur).length > 0 || payByCur.size > 0) && (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {[...new Set([...Object.keys(byCur), ...payByCur.keys()])].map((cur) => {
            const t = byCur[cur] ?? { total: 0, cats: {} };
            const pay = payByCur.get(cur) ?? 0;
            return (
              <div key={cur} className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-ink/55">Expenses this month · {cur}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-red-700">{money(t.total, cur as Currency)}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {Object.entries(t.cats)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, v]) => (
                      <li key={k} className="flex justify-between gap-3">
                        <span className="text-ink/70">{expenseCategories[k] ?? k}</span>
                        <span className="font-semibold tabular-nums text-navy">{money(v, cur as Currency)}</span>
                      </li>
                    ))}
                </ul>
                {pay > 0 && (
                  <p className="mt-3 border-t border-black/5 pt-2 text-xs text-ink/60">
                    Plus driver pay on completed trips (from Dispatch): <b className="text-navy">{money(pay, cur as Currency)}</b>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty title="No expenses in this month">Add fuel, tolls, border fees, maintenance and other costs above, so the reports can show real profit.</Empty>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Details</th>
                <th className="px-4 py-3 font-medium">Vehicle / driver</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/admin/expenses/${e.id}/`} className="text-navy hover:underline">{fmtDate(e.spent_on)}</Link>
                  </td>
                  <td className="px-4 py-3">{expenseCategories[e.category] ?? e.category}</td>
                  <td className="px-4 py-3">
                    {e.paid_to && <span className="block text-navy">{e.paid_to}</span>}
                    <span className="block text-xs text-ink/55">{[paymentMethods[e.method]?.en, e.reference, e.notes].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink/70">{[e.vehicle_id && vName.get(e.vehicle_id), e.driver_id && dName.get(e.driver_id)].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-navy">{money(Number(e.amount_minor), e.currency as Currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
