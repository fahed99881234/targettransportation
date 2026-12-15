import "server-only";
import QRCode from "qrcode";
import type { InvoiceDocData, ReceiptDocData } from "@/components/InvoiceDocument";
import { emptyBillTo, itemsFromOption, paymentSummary, zatcaQrPayload, type InvoiceInput, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { headlineOption, routeText, toMajor, tripTypes, type QuotationRow } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import type { CompanySettings } from "@/lib/tbms";

type Cust = { id: string; name: string; company: string | null; email: string | null; phone: string | null; billing_address?: string | null };

function billFrom(c: Cust | null | undefined, fallback?: { name?: string | null; phone?: string | null; email?: string | null }) {
  const b = emptyBillTo();
  b.name = c?.name || fallback?.name || "";
  b.company = c?.company ?? "";
  b.phone = c?.phone || fallback?.phone || "";
  b.email = c?.email || fallback?.email || "";
  b.address = c?.billing_address ?? "";
  return b;
}

function tripFromQuote(q: QuotationRow): string {
  const j = q.journey;
  const o = headlineOption(q);
  const lines = [
    `${routeText(j)}${q.trip_type ? ` (${tripTypes[q.trip_type] ?? q.trip_type})` : ""}`,
    [j?.pickupDate, j?.pickupTime].filter(Boolean).join(" "),
    o?.vehicleName || o?.category || "",
    j?.passengers ? `${j.passengers} passenger${j.passengers === 1 ? "" : "s"}` : "",
    q.number ? `Ref. quotation ${q.number}` : "",
  ];
  if (q.language === "ar") {
    lines[3] = j?.passengers ? `عدد الركاب: ${j.passengers}` : "";
    lines[4] = q.number ? `مرجع عرض السعر ${q.number}` : "";
  }
  return lines.filter(Boolean).join("\n");
}

async function customer(id: string | null | undefined): Promise<Cust | null> {
  if (!id) return null;
  const { data } = await adminDb().from("customers").select("*").eq("id", id).maybeSingle();
  return (data as Cust) ?? null;
}

/** A new invoice, filled from a quotation, booking or customer when given. */
export async function newInvoiceInput(s: CompanySettings, src: { quotation?: string; booking?: string; customer?: string }): Promise<{ input: InvoiceInput; from: string; existing: { id: string; number: string | null; status: string }[] }> {
  const db = adminDb();
  const input: InvoiceInput = {
    customerId: null,
    quotationId: null,
    bookingId: null,
    billTo: emptyBillTo(),
    language: s.defaultLanguage,
    currency: s.defaultCurrency,
    items: [],
    vatPercent: s.vatPercent,
    trip: "",
    notes: "",
    terms: [],
    dueDate: "",
    internalNotes: "",
  };
  let from = "";
  const uuid = (v?: string) => (v && /^[0-9a-f-]{36}$/.test(v) ? v : undefined);
  let quoteId = uuid(src.quotation);

  if (uuid(src.booking)) {
    const { data: b } = await db.from("bookings").select("*").eq("id", src.booking).maybeSingle();
    if (b) {
      input.bookingId = b.id;
      quoteId = quoteId ?? b.quotation_id ?? undefined;
      const c = await customer(b.customer_id);
      input.customerId = c?.id ?? null;
      input.billTo = billFrom(c, b);
      from = `booking ${b.pickup} → ${b.dropoff}`;
      if (!quoteId) {
        input.trip = [`${b.pickup} → ${b.dropoff}`, [b.travel_date, b.travel_time].filter(Boolean).join(" "), b.vehicle ?? ""].filter(Boolean).join("\n");
        if (b.currency) input.currency = b.currency;
        input.items = [{ id: crypto.randomUUID(), description: `Private transfer ${b.pickup} → ${b.dropoff}`, qty: 1, unit: Number(b.amount_minor) || 0 }];
      }
    }
  }

  if (quoteId) {
    const { data } = await db.from("quotations").select("*").eq("id", quoteId).maybeSingle();
    if (data) {
      const q = data as QuotationRow;
      const o = headlineOption(q);
      input.quotationId = q.id;
      input.bookingId = input.bookingId ?? q.booking_id ?? null;
      input.language = q.language;
      input.currency = q.currency;
      input.vatPercent = Number(q.vat_percent);
      input.items = o ? itemsFromOption(o) : [];
      input.trip = tripFromQuote(q);
      const c = await customer(q.customer_id);
      input.customerId = c?.id ?? input.customerId;
      if (c) input.billTo = billFrom(c);
      from = `quotation ${q.number}`;
    }
  }

  if (!from && uuid(src.customer)) {
    const c = await customer(src.customer);
    if (c) {
      input.customerId = c.id;
      input.billTo = billFrom(c);
      from = `customer ${c.name}`;
    }
  }

  // Warn before billing the same job twice.
  let existing: { id: string; number: string | null; status: string }[] = [];
  if (input.quotationId || input.bookingId) {
    let q = db.from("invoices").select("id, number, status").neq("status", "void");
    q = input.quotationId ? q.eq("quotation_id", input.quotationId) : q.eq("booking_id", input.bookingId!);
    existing = (await q).data ?? [];
  }
  return { input, from, existing };
}

export function rowToInput(r: InvoiceRow): InvoiceInput {
  return {
    customerId: r.customer_id,
    quotationId: r.quotation_id,
    bookingId: r.booking_id,
    billTo: { ...emptyBillTo(), ...r.bill_to },
    language: r.language,
    currency: r.currency,
    items: r.items ?? [],
    vatPercent: Number(r.vat_percent),
    trip: r.trip ?? "",
    notes: r.notes ?? "",
    terms: r.terms ?? [],
    dueDate: r.due_date ?? "",
    internalNotes: r.internal_notes ?? "",
  };
}

/** ZATCA phase-1 QR, only for a VAT-registered company issuing an invoice with VAT. */
export async function invoiceQr(r: InvoiceRow, s: CompanySettings): Promise<string | undefined> {
  if (r.status !== "issued" || !s.taxNumber || !(Number(r.vat_percent) > 0)) return undefined;
  const payload = zatcaQrPayload(
    s.legalName || s.displayName,
    s.taxNumber,
    new Date(r.issue_date ? `${r.issue_date}T12:00:00+03:00` : r.created_at).toISOString(),
    toMajor(Number(r.total_minor), r.currency),
    toMajor(Number(r.vat_minor), r.currency),
  );
  return QRCode.toString(payload, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
}

export function invoiceDoc(r: InvoiceRow, payments: PaymentRow[], qrSvg?: string): InvoiceDocData {
  return {
    number: r.number,
    status: r.status,
    issueDate: r.issue_date,
    dueDate: r.due_date,
    language: r.language,
    currency: r.currency,
    items: r.items ?? [],
    vatPercent: Number(r.vat_percent),
    billTo: { ...emptyBillTo(), ...r.bill_to },
    trip: r.trip ?? "",
    notes: r.notes ?? "",
    terms: r.terms ?? [],
    payments: payments.map((p) => ({ receipt_number: p.receipt_number, kind: p.kind, amount_minor: Number(p.amount_minor), method: p.method, paid_on: p.paid_on })),
    qrSvg,
    totals: r.status === "draft" ? undefined : { subtotal: Number(r.subtotal_minor), vat: Number(r.vat_minor), total: Number(r.total_minor) },
  };
}

/** Totals by currency for a set of invoices and their payments. */
export function invoiceTotalsByCurrency(rows: (InvoiceRow & { payments: PaymentRow[] })[]) {
  const by: Record<string, { invoiced: number; collected: number; refunded: number; outstanding: number; count: number; overdue: number }> = {};
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  for (const r of rows) {
    if (r.status !== "issued") continue;
    const t = (by[r.currency] ??= { invoiced: 0, collected: 0, refunded: 0, outstanding: 0, count: 0, overdue: 0 });
    const sum = paymentSummary(r, r.payments);
    t.count++;
    t.invoiced += Number(r.total_minor);
    t.collected += sum.paid;
    t.refunded += sum.refunded;
    if (sum.balance > 0) {
      t.outstanding += sum.balance;
      if (r.due_date && r.due_date < today) t.overdue += sum.balance;
    }
  }
  return by;
}

/** Data for one receipt; "paid to date" is as it stood when that receipt was made. */
export function receiptDoc(inv: InvoiceRow, payments: PaymentRow[], idx: number): ReceiptDocData {
  const p = payments[idx];
  const upTo = paymentSummary(inv, payments.slice(0, idx + 1));
  const b = inv.bill_to ?? emptyBillTo();
  return {
    kind: p.kind,
    receiptNumber: p.receipt_number ?? "",
    paidOn: p.paid_on,
    amount: Number(p.amount_minor),
    method: p.method,
    reference: p.reference ?? "",
    notes: p.notes ?? "",
    currency: inv.currency,
    language: inv.language,
    payer: b.company ? `${b.name} – ${b.company}` : b.name,
    payerPhone: b.phone,
    service: inv.trip || (inv.items ?? []).map((i) => i.description).filter(Boolean).slice(0, 3).join("\n"),
    invoiceNumber: inv.number ?? "",
    invoiceTotal: Number(inv.total_minor),
    totalPaid: upTo.net,
    invoiceVoid: inv.status === "void",
  };
}
