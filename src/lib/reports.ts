// Report arithmetic: profit per currency and per month, from invoices, payments, trips and expenses.
// Pure code so it can be tested without the database.

export type RInvoice = { issue_date: string; currency: string; subtotal_minor: number; vat_minor: number; total_minor: number; customer: string };
export type RPayment = { paid_on: string; currency: string; kind: "payment" | "refund"; amount_minor: number; method: string };
export type RTrip = { travel_date: string; currency: string | null; status: string; amount_minor: number | null; driver_pay_minor: number | null; route: string; vehicle: string; driver: string };
export type RExpense = { spent_on: string; currency: string; category: string; amount_minor: number };

export type Totals = {
  revenue: number; // invoiced, without VAT
  vat: number;
  invoiced: number; // with VAT
  received: number;
  refunded: number;
  driverPay: number;
  expenses: number;
  profit: number; // revenue − driver pay − expenses
  cash: number; // received − refunded − driver pay − expenses
};

const empty = (): Totals => ({ revenue: 0, vat: 0, invoiced: 0, received: 0, refunded: 0, driverPay: 0, expenses: 0, profit: 0, cash: 0 });

function finish(t: Totals) {
  t.profit = t.revenue - t.driverPay - t.expenses;
  t.cash = t.received - t.refunded - t.driverPay - t.expenses;
  return t;
}

/** Totals per currency, and per month (YYYY-MM) per currency. */
export function summarize(inv: RInvoice[], pay: RPayment[], trips: RTrip[], exp: RExpense[], fallbackCurrency = "SAR") {
  const byCur: Record<string, Totals> = {};
  const byMonth: Record<string, Record<string, Totals>> = {};
  const add = (cur: string, date: string, f: (t: Totals) => void) => {
    f((byCur[cur] ??= empty()));
    const m = date.slice(0, 7);
    f(((byMonth[m] ??= {})[cur] ??= empty()));
  };
  for (const i of inv)
    add(i.currency, i.issue_date, (t) => {
      t.revenue += Number(i.subtotal_minor);
      t.vat += Number(i.vat_minor);
      t.invoiced += Number(i.total_minor);
    });
  for (const p of pay)
    add(p.currency, p.paid_on, (t) => {
      if (p.kind === "refund") t.refunded += Number(p.amount_minor);
      else t.received += Number(p.amount_minor);
    });
  for (const b of trips) if (b.status === "completed" && b.driver_pay_minor) add(b.currency ?? fallbackCurrency, b.travel_date, (t) => (t.driverPay += Number(b.driver_pay_minor)));
  for (const e of exp) add(e.currency, e.spent_on, (t) => (t.expenses += Number(e.amount_minor)));
  Object.values(byCur).forEach(finish);
  Object.values(byMonth).forEach((m) => Object.values(m).forEach(finish));
  return { byCur, byMonth };
}

export type Ranked = { key: string; count: number; value: Record<string, number>; extra: Record<string, number> };

/** Counts and sums per key (route, vehicle, driver…), biggest first. */
export function rank<T>(rows: T[], key: (r: T) => string, value?: (r: T) => [string, number] | null, extra?: (r: T) => [string, number] | null): Ranked[] {
  const m = new Map<string, Ranked>();
  for (const r of rows) {
    const k = key(r);
    if (!k) continue;
    const e = m.get(k) ?? { key: k, count: 0, value: {}, extra: {} };
    e.count++;
    const v = value?.(r);
    if (v) e.value[v[0]] = (e.value[v[0]] ?? 0) + v[1];
    const x = extra?.(r);
    if (x) e.extra[x[0]] = (e.extra[x[0]] ?? 0) + x[1];
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

/** "Khobar → Bahrain" with spacing and capitals tidied, so the same route groups together. */
export const routeKey = (from: string, to: string) => {
  const t = (s: string) => s.trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return `${t(from)} → ${t(to)}`;
};

/** Months (YYYY-MM) from one date to another, oldest first. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.slice(0, 7).split("-").map(Number);
  const [ey, em] = to.slice(0, 7).split("-").map(Number);
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
    if (out.length > 60) break;
  }
  return out;
}
