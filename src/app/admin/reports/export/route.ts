import { requireAdmin } from "@/lib/auth";
import { bookingStatusLabel, type BookingStatus } from "@/lib/dispatch";
import { expenseCategories } from "@/lib/expenses";
import { paymentMethods, paymentSummary, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { currencyDecimals, type Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";

// CSV downloads for Excel: invoices, payments, expenses, trips in a date range.

const cell = (v: unknown) => {
  const t = v === null || v === undefined ? "" : String(v);
  // Quote everything; stop Excel from running cells that start with = + - @ as formulas.
  return `"${(/^[=+\-@]/.test(t) && !/^-?\d/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`;
};
const amount = (minor: number | null | undefined, cur: string) => {
  if (minor === null || minor === undefined) return "";
  const d = currencyDecimals[cur as Currency] ?? 2;
  return (Number(minor) / 10 ** d).toFixed(d);
};
const isDate = (v: string | null) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

export async function GET(req: Request) {
  await requireAdmin("reports");
  const u = new URL(req.url);
  const kind = u.searchParams.get("kind") ?? "";
  const from = u.searchParams.get("from");
  const to = u.searchParams.get("to");
  if (!isDate(from) || !isDate(to)) return new Response("from and to dates are required", { status: 400 });
  const db = adminDb();
  let head: string[] = [];
  let rows: unknown[][] = [];

  if (kind === "invoices") {
    const { data } = await db.from("invoices").select("*, payments(kind, amount_minor)").eq("status", "issued").gte("issue_date", from).lte("issue_date", to).order("issue_date");
    head = ["Invoice", "Issue date", "Due date", "Customer", "Company", "Phone", "Customer VAT no.", "Currency", "Subtotal", "VAT", "Total", "Paid (net)", "Balance", "Status"];
    rows = ((data ?? []) as (InvoiceRow & { payments: PaymentRow[] })[]).map((i) => {
      const s = paymentSummary(i, i.payments ?? []);
      return [i.number, i.issue_date, i.due_date, i.bill_to?.name, i.bill_to?.company, i.bill_to?.phone, i.bill_to?.vatNumber, i.currency, amount(i.subtotal_minor, i.currency), amount(i.vat_minor, i.currency), amount(i.total_minor, i.currency), amount(s.net, i.currency), amount(s.balance, i.currency), s.status];
    });
  } else if (kind === "payments") {
    const { data } = await db.from("payments").select("*, invoices(number, currency, bill_to)").gte("paid_on", from).lte("paid_on", to).order("paid_on");
    head = ["Receipt", "Date", "Type", "Customer", "Invoice", "Method", "Reference", "Currency", "Amount", "Notes"];
    rows = ((data ?? []) as (PaymentRow & { invoices: { number: string; currency: string; bill_to: { name?: string } } })[]).map((p) => [
      p.receipt_number,
      p.paid_on,
      p.kind,
      p.invoices?.bill_to?.name,
      p.invoices?.number,
      paymentMethods[p.method]?.en ?? p.method,
      p.reference,
      p.invoices?.currency,
      (p.kind === "refund" ? "-" : "") + amount(p.amount_minor, p.invoices?.currency ?? "SAR"),
      p.notes,
    ]);
  } else if (kind === "expenses") {
    const [{ data }, v, d] = await Promise.all([
      db.from("expenses").select("*").gte("spent_on", from).lte("spent_on", to).order("spent_on"),
      db.from("vehicles").select("id, name, plate"),
      db.from("drivers").select("id, name"),
    ]);
    const vn = new Map((v.data ?? []).map((x) => [x.id, `${x.name}${x.plate ? " " + x.plate : ""}`]));
    const dn = new Map((d.data ?? []).map((x) => [x.id, x.name]));
    head = ["Date", "Category", "Paid to", "Vehicle", "Driver", "Method", "Reference", "Currency", "Amount", "Notes"];
    rows = (data ?? []).map((e) => [e.spent_on, expenseCategories[e.category] ?? e.category, e.paid_to, vn.get(e.vehicle_id), dn.get(e.driver_id), paymentMethods[e.method]?.en ?? e.method, e.reference, e.currency, amount(e.amount_minor, e.currency), e.notes]);
  } else if (kind === "trips") {
    const [{ data }, v, d] = await Promise.all([
      db.from("bookings").select("*").gte("travel_date", from).lte("travel_date", to).neq("status", "new").order("travel_date").order("travel_time"),
      db.from("vehicles").select("id, name, plate"),
      db.from("drivers").select("id, name"),
    ]);
    const vn = new Map((v.data ?? []).map((x) => [x.id, `${x.name}${x.plate ? " " + x.plate : ""}`]));
    const dn = new Map((d.data ?? []).map((x) => [x.id, x.name]));
    head = ["Date", "Time", "From", "To", "Customer", "Phone", "Passengers", "Status", "Driver", "Vehicle", "Currency", "Trip price", "Driver pay"];
    rows = (data ?? []).map((b) => [b.travel_date, b.travel_time, b.pickup, b.dropoff, b.name, b.phone, b.passengers, bookingStatusLabel[b.status as BookingStatus] ?? b.status, dn.get(b.driver_id), vn.get(b.vehicle_id) ?? b.vehicle, b.currency, amount(b.amount_minor, b.currency ?? "SAR"), amount(b.driver_pay_minor, b.currency ?? "SAR")]);
  } else {
    return new Response("Unknown report", { status: 400 });
  }

  const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${kind}-${from}-to-${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
