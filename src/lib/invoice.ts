// Invoices, payments and receipts: data model and arithmetic. Pure code (client + server).
// Money in minor units (halalas / fils) as integers.
import { optionTotals, uid, type Currency, type VehicleOption } from "./quote";

export type InvoiceItem = {
  id: string;
  description: string;
  qty: number;
  /** Unit price in minor units. Negative for a discount line. */
  unit: number;
};

export type BillTo = { name: string; company: string; phone: string; email: string; address: string; vatNumber: string };

export const emptyBillTo = (): BillTo => ({ name: "", company: "", phone: "", email: "", address: "", vatNumber: "" });

/** What the invoice editor sends to the server. */
export type InvoiceInput = {
  customerId: string | null;
  quotationId: string | null;
  bookingId: string | null;
  billTo: BillTo;
  language: "en" | "ar";
  currency: Currency;
  items: InvoiceItem[];
  vatPercent: number;
  trip: string;
  notes: string;
  terms: string[];
  /** Empty = issue date + the due days in settings. */
  dueDate: string;
  internalNotes: string;
};

/** File name for the PDF: "INV-2026-00001 - Customer". */
export function invoiceFileName(prefix: string, number: string | null, customer: string | null | undefined): string {
  return [number ?? prefix, customer?.trim()]
    .filter(Boolean)
    .join(" - ")
    .replace(/[\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export type InvoiceRow = {
  id: string;
  number: string | null;
  status: "draft" | "issued" | "void";
  created_at: string;
  updated_at: string;
  created_by: string | null;
  issue_date: string | null;
  due_date: string | null;
  customer_id: string | null;
  quotation_id: string | null;
  booking_id: string | null;
  language: "en" | "ar";
  currency: Currency;
  items: InvoiceItem[];
  vat_percent: number;
  subtotal_minor: number;
  vat_minor: number;
  total_minor: number;
  bill_to: BillTo;
  trip: string | null;
  notes: string | null;
  terms: string[];
  internal_notes: string | null;
  public_token: string;
  sent_at: string | null;
  void_reason: string | null;
};

export type PaymentRow = {
  id: string;
  created_at: string;
  created_by: string | null;
  invoice_id: string;
  kind: "payment" | "refund";
  receipt_number: string | null;
  amount_minor: number;
  method: string;
  reference: string | null;
  paid_on: string;
  notes: string | null;
};

export const paymentMethods: Record<string, { en: string; ar: string }> = {
  cash: { en: "Cash", ar: "نقداً" },
  bank_transfer: { en: "Bank transfer", ar: "تحويل بنكي" },
  card: { en: "Card", ar: "بطاقة" },
  stc_pay: { en: "STC Pay", ar: "STC Pay" },
  online: { en: "Online payment", ar: "دفع إلكتروني" },
  other: { en: "Other", ar: "أخرى" },
};

/** Line amount, subtotal, VAT and total. VAT rounds half-up on the subtotal. */
export function invoiceTotals(items: InvoiceItem[], vatPercent: number) {
  const lines = items.map((i) => ({ ...i, amount: Math.round(i.unit) * Math.max(0, Math.round(i.qty)) }));
  const subtotal = Math.max(0, lines.reduce((a, l) => a + l.amount, 0));
  const vat = Math.round((subtotal * (Number(vatPercent) || 0)) / 100);
  return { lines, subtotal, vat, total: subtotal + vat };
}

export type PayStatus = "draft" | "void" | "unpaid" | "partial" | "paid" | "overpaid" | "refunded";

export const payStatusLabel: Record<PayStatus, string> = {
  draft: "Draft",
  void: "Void",
  unpaid: "Unpaid",
  partial: "Partly paid",
  paid: "Paid",
  overpaid: "Overpaid",
  refunded: "Refunded",
};

export const payStatusBadge: Record<PayStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  void: "bg-slate-200 text-slate-500 line-through",
  unpaid: "bg-red-100 text-red-700",
  partial: "bg-amber-100 text-amber-800",
  paid: "bg-green-100 text-green-800",
  overpaid: "bg-violet-100 text-violet-800",
  refunded: "bg-slate-200 text-slate-700",
};

/** What was received, refunded and is still owed on one invoice. */
export function paymentSummary(inv: Pick<InvoiceRow, "status" | "total_minor">, payments: Pick<PaymentRow, "kind" | "amount_minor">[]) {
  const paid = payments.filter((p) => p.kind === "payment").reduce((a, p) => a + Number(p.amount_minor), 0);
  const refunded = payments.filter((p) => p.kind === "refund").reduce((a, p) => a + Number(p.amount_minor), 0);
  const net = paid - refunded;
  const balance = Number(inv.total_minor) - net;
  let status: PayStatus;
  if (inv.status === "draft") status = "draft";
  else if (inv.status === "void") status = refunded > 0 && net <= 0 ? "refunded" : "void";
  else if (paid > 0 && net <= 0 && refunded > 0) status = "refunded";
  else if (net <= 0) status = "unpaid";
  else if (balance > 0) status = "partial";
  else if (balance < 0) status = "overpaid";
  else status = "paid";
  return { paid, refunded, net, balance, status };
}

/** Invoice lines from a quotation's vehicle option (percent lines become fixed amounts). */
export function itemsFromOption(o: VehicleOption): InvoiceItem[] {
  const t = optionTotals(o, 0);
  return t.lines.map((l) => {
    const qty = l.signed >= 0 ? l.qty : 1;
    return { id: uid(), description: l.label, qty, unit: Math.round(l.signed / qty) };
  });
}

/** ZATCA (Saudi e-invoicing, phase 1) QR payload: TLV of seller, VAT no., time, total, VAT, base64. */
export function zatcaQrPayload(seller: string, vatNumber: string, timestampIso: string, total: string, vat: string): string {
  const enc = new TextEncoder();
  const parts = [seller, vatNumber, timestampIso, total, vat].map((v, i) => {
    const bytes = enc.encode(v);
    return [i + 1, bytes.length, ...bytes];
  });
  const all = Uint8Array.from(parts.flat());
  let bin = "";
  for (const b of all) bin += String.fromCharCode(b);
  return btoa(bin);
}

export const emptyItem = (): InvoiceItem => ({ id: uid(), description: "", qty: 1, unit: 0 });
