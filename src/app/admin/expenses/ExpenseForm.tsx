import { expenseCategories, type ExpenseRow } from "@/lib/expenses";
import { paymentMethods } from "@/lib/invoice";
import { currencies, riyadhToday, toMajor, type Currency } from "@/lib/quote";
import { saveExpense } from "../expense-actions";
import { btnPrimary, inputCls, labelCls } from "../ui";

/** Add / edit form (server component, posts to saveExpense). */
export default function ExpenseForm({ e, vehicles, drivers, currency }: { e?: ExpenseRow | null; vehicles: { id: string; label: string }[]; drivers: { id: string; name: string }[]; currency: Currency }) {
  const cur = (e?.currency as Currency) ?? currency;
  return (
    <form action={saveExpense} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="id" value={e?.id ?? ""} />
      <label className={labelCls}>
        Date
        <input type="date" name="spent_on" required defaultValue={e?.spent_on ?? riyadhToday()} className={inputCls} />
      </label>
      <label className={labelCls}>
        Category
        <select name="category" defaultValue={e?.category ?? "fuel"} className={inputCls}>
          {Object.entries(expenseCategories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className={labelCls}>
        Amount
        <input name="amount" inputMode="decimal" required defaultValue={e ? toMajor(Number(e.amount_minor), cur) : ""} className={`${inputCls} tabular-nums`} placeholder="0" />
      </label>
      <label className={labelCls}>
        Currency
        <select name="currency" defaultValue={cur} className={inputCls}>
          {currencies.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className={labelCls}>
        Vehicle (optional)
        <select name="vehicle_id" defaultValue={e?.vehicle_id ?? ""} className={inputCls}>
          <option value="">—</option>
          {vehicles.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
      </label>
      <label className={labelCls}>
        Driver (optional)
        <select name="driver_id" defaultValue={e?.driver_id ?? ""} className={inputCls}>
          <option value="">—</option>
          {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>
      <label className={labelCls}>
        Paid to
        <input name="paid_to" defaultValue={e?.paid_to ?? ""} className={inputCls} placeholder="e.g. Aldrees station" />
      </label>
      <label className={labelCls}>
        Paid by
        <select name="method" defaultValue={e?.method ?? "cash"} className={inputCls}>
          {Object.entries(paymentMethods).map(([k, m]) => <option key={k} value={k}>{m.en}</option>)}
        </select>
      </label>
      <label className={`${labelCls} sm:col-span-2`}>
        Reference / bill no.
        <input name="reference" defaultValue={e?.reference ?? ""} className={inputCls} />
      </label>
      <label className={`${labelCls} sm:col-span-2`}>
        Notes
        <input name="notes" defaultValue={e?.notes ?? ""} className={inputCls} />
      </label>
      <div className="sm:col-span-2 lg:col-span-4">
        <button className={btnPrimary}>{e ? "Save expense" : "Add expense"}</button>
      </div>
    </form>
  );
}
