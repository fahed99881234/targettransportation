"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { sendDocumentEmail } from "@/lib/email";
import { invoiceTotals, paymentMethods, paymentSummary, splitVatInclusive, type BillTo, type InvoiceInput, type InvoiceItem, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { currencies, money, riyadhToday, addDays, type Currency } from "@/lib/quote";
import { site } from "@/lib/site";
import { adminDb } from "@/lib/supabase";
import { audit, findOrCreateCustomer, getSettings, nextNumber } from "@/lib/tbms";
import type { ActionResult } from "./tbms-actions";

const s = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

function clean(i: InvoiceInput) {
  const currency: Currency = (currencies as readonly string[]).includes(i.currency) ? i.currency : "SAR";
  const items = (Array.isArray(i.items) ? i.items : [])
    .map((x) => ({
      id: s(x.id, 40) || crypto.randomUUID(),
      description: s(x.description, 300),
      qty: Math.min(1000, Math.max(1, Math.round(Number(x.qty) || 1))),
      unit: Math.max(-1e11, Math.min(1e11, Math.round(Number(x.unit) || 0))),
    }))
    .filter((x) => x.description || x.unit)
    .slice(0, 50);
  const vat = Math.min(100, Math.max(0, Number(Number(i.vatPercent || 0).toFixed(2))));
  const tot = invoiceTotals(items, vat);
  const b = i.billTo ?? ({} as BillTo);
  return {
    customer_id: s(i.customerId, 40) || null,
    quotation_id: s(i.quotationId, 40) || null,
    booking_id: s(i.bookingId, 40) || null,
    language: i.language === "ar" ? "ar" : "en",
    currency,
    items,
    vat_percent: vat,
    subtotal_minor: tot.subtotal,
    vat_minor: tot.vat,
    total_minor: tot.total,
    bill_to: {
      name: s(b.name, 120),
      company: s(b.company, 120),
      phone: s(b.phone, 40),
      email: s(b.email, 200),
      address: s(b.address, 300),
      vatNumber: s(b.vatNumber, 30),
    },
    trip: s(i.trip, 1000) || null,
    notes: s(i.notes, 2000) || null,
    terms: (Array.isArray(i.terms) ? i.terms : []).map((x) => s(x, 400)).filter(Boolean).slice(0, 20),
    due_date: date(i.dueDate) || null,
    internal_notes: s(i.internalNotes, 2000) || null,
  };
}

export async function saveInvoiceDraft(id: string | null, input: InvoiceInput): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const row = clean(input);
  if (!row.bill_to.name) return { ok: false, error: "Enter who the invoice is for (Bill to name)." };
  if (!row.items.length) return { ok: false, error: "Add at least one line." };
  if (id) {
    const { data: old } = await db.from("invoices").select("status").eq("id", id).single();
    if (!old) return { ok: false, error: "Invoice not found." };
    if (old.status !== "draft") return { ok: false, error: "An issued invoice cannot be changed. Void it and create a new one." };
    const { error } = await db.from("invoices").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { ok: false, error: error.message };
    await audit(actor, "invoice.update", "invoice", id);
    revalidatePath("/admin/invoices/");
    return { ok: true, id, message: "Draft saved." };
  }
  const { data, error } = await db.from("invoices").insert({ ...row, status: "draft", created_by: actor }).select("id").single();
  if (error) return { ok: false, error: error.message + (error.message.includes("invoices") ? " — run supabase/tbms.sql again." : "") };
  await audit(actor, "invoice.create", "invoice", data.id, { quotation: row.quotation_id });
  revalidatePath("/admin/invoices/");
  return { ok: true, id: data.id, message: "Draft created." };
}

/** Draft → issued: gives the invoice its number and date. After this it is a fixed record. */
export async function issueInvoice(id: string): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const { data } = await db.from("invoices").select("status, total_minor, due_date, items").eq("id", id).single();
  if (!data) return { ok: false, error: "Invoice not found." };
  if (data.status !== "draft") return { ok: false, error: "This invoice is already issued." };
  if (!(data.items as InvoiceItem[]).length || Number(data.total_minor) <= 0) return { ok: false, error: "The invoice total must be more than zero." };
  const settings = await getSettings();
  const number = await nextNumber("INV");
  const today = riyadhToday();
  const { data: done, error } = await db
    .from("invoices")
    .update({ status: "issued", number, issue_date: today, due_date: data.due_date ?? addDays(today, settings.invoiceDueDays), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "draft")
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (!done?.length) return { ok: false, error: "This invoice was just issued by someone else." };
  await audit(actor, "invoice.issue", "invoice", id, { number });
  revalidatePath("/admin/invoices/");
  return { ok: true, id, message: `Invoice ${number} issued.` };
}

export async function voidInvoice(id: string, reason: string): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const [{ data: inv }, { data: pays }] = await Promise.all([
    db.from("invoices").select("status, total_minor").eq("id", id).single(),
    db.from("payments").select("kind, amount_minor").eq("invoice_id", id),
  ]);
  if (!inv) return { ok: false, error: "Invoice not found." };
  if (inv.status !== "issued") return { ok: false, error: "Only an issued invoice can be voided." };
  const sum = paymentSummary(inv as InvoiceRow, (pays ?? []) as PaymentRow[]);
  if (sum.net > 0) return { ok: false, error: "This invoice has payments. Record a refund first, then void it." };
  const why = s(reason, 300);
  if (!why) return { ok: false, error: "Give a reason for voiding." };
  await db.from("invoices").update({ status: "void", void_reason: why, updated_at: new Date().toISOString() }).eq("id", id);
  await audit(actor, "invoice.void", "invoice", id, { reason: why });
  revalidatePath("/admin/invoices/");
  return { ok: true, id, message: "Invoice voided." };
}

export async function deleteDraftInvoice(id: string) {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const { data } = await db.from("invoices").select("status").eq("id", id).single();
  if (data?.status === "draft") {
    await db.from("invoices").delete().eq("id", id);
    await audit(actor, "invoice.delete", "invoice", id);
  }
  redirect("/admin/invoices/");
}

export type PaymentInput = { kind: "payment" | "refund"; amount: number; method: string; reference: string; paidOn: string; notes: string };

export async function recordPayment(invoiceId: string, p: PaymentInput): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const [{ data: inv }, { data: pays }] = await Promise.all([
    db.from("invoices").select("status, total_minor, number").eq("id", invoiceId).single(),
    db.from("payments").select("kind, amount_minor").eq("invoice_id", invoiceId),
  ]);
  if (!inv) return { ok: false, error: "Invoice not found." };
  if (inv.status === "draft") return { ok: false, error: "Issue the invoice before recording payments." };
  const kind = p.kind === "refund" ? "refund" : "payment";
  if (inv.status === "void" && kind === "payment") return { ok: false, error: "This invoice is void." };
  const amount = Math.round(Number(p.amount) || 0);
  if (amount <= 0) return { ok: false, error: "Enter the amount." };
  const sum = paymentSummary(inv as InvoiceRow, (pays ?? []) as PaymentRow[]);
  if (kind === "refund" && amount > sum.net) return { ok: false, error: "A refund cannot be more than what was paid." };
  const paidOn = date(p.paidOn) || riyadhToday();
  if (paidOn > addDays(riyadhToday(), 1)) return { ok: false, error: "The payment date cannot be in the future." };
  const method = p.method in paymentMethods ? p.method : "other";
  const receipt = await nextNumber(kind === "refund" ? "RFD" : "RCT");
  const { data, error } = await db
    .from("payments")
    .insert({
      invoice_id: invoiceId,
      kind,
      receipt_number: receipt,
      amount_minor: amount,
      method,
      reference: s(p.reference, 120) || null,
      paid_on: paidOn,
      notes: s(p.notes, 500) || null,
      created_by: actor,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  await audit(actor, `invoice.${kind}`, "invoice", invoiceId, { receipt, amount });
  revalidatePath("/admin/invoices/");
  revalidatePath("/admin/receipts/");
  return { ok: true, id: data.id, message: `${kind === "refund" ? "Refund" : "Payment"} recorded. Receipt ${receipt}.` };
}

export async function markInvoiceSent(id: string): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  await adminDb().from("invoices").update({ sent_at: new Date().toISOString() }).eq("id", id);
  await audit(actor, "invoice.send.whatsapp", "invoice", id);
  return { ok: true, id };
}

export async function emailInvoice(id: string): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const { data } = await db.from("invoices").select("*").eq("id", id).single();
  if (!data) return { ok: false, error: "Invoice not found." };
  const inv = data as InvoiceRow;
  if (inv.status !== "issued") return { ok: false, error: "Only an issued invoice can be sent." };
  if (!inv.bill_to.email) return { ok: false, error: "No email address on this invoice." };
  const settings = await getSettings();
  const ar = inv.language === "ar";
  const res = await sendDocumentEmail({
    to: inv.bill_to.email,
    subject: ar ? `فاتورة ${inv.number} – ${settings.displayName}` : `Invoice ${inv.number} – ${settings.displayName}`,
    heading: ar ? "الفاتورة" : "Your invoice",
    greeting: ar ? `مرحباً ${inv.bill_to.name}،` : `Dear ${inv.bill_to.name},`,
    text: ar ? `مرفق رابط الفاتورة رقم ${inv.number}. يمكنك مشاهدتها وتحميلها بصيغة PDF.` : `Please find your invoice ${inv.number} at the link below. You can view and download it as PDF.`,
    button: ar ? "عرض الفاتورة" : "View invoice",
    link: `${site.url}/i/${inv.public_token}/`,
    rtl: ar,
  });
  if (!res.sent) return { ok: false, error: "Email not sent: " + (res.error ?? "") };
  await db.from("invoices").update({ sent_at: new Date().toISOString() }).eq("id", id);
  await audit(actor, "invoice.send.email", "invoice", id, { to: inv.bill_to.email });
  return { ok: true, id, message: `Emailed to ${inv.bill_to.email}.` };
}

// ───────────── Receipts ─────────────

export type QuickReceiptInput = {
  name: string;
  company: string;
  phone: string;
  email: string;
  language: "en" | "ar";
  currency: Currency;
  /** Total received, in minor units. */
  amount: number;
  /** Add the company VAT % inside the amount (amount stays the same). */
  includesVat: boolean;
  service: string;
  method: string;
  reference: string;
  paidOn: string;
  notes: string;
  bookingId: string | null;
};

/**
 * Money received without an invoice first (e.g. cash for a trip). Creates a paid invoice and the receipt
 * in one go, so the books stay complete. Returns the receipt number.
 */
export async function quickReceipt(i: QuickReceiptInput): Promise<ActionResult & { receipt?: string }> {
  const actor = await requireAdmin("invoices");
  const db = adminDb();
  const name = s(i.name, 120);
  const service = s(i.service, 1000);
  const amount = Math.round(Number(i.amount) || 0);
  const currency: Currency = (currencies as readonly string[]).includes(i.currency) ? i.currency : "SAR";
  if (!name) return { ok: false, error: "Enter who paid." };
  if (amount <= 0) return { ok: false, error: "Enter the amount received." };
  if (!service) return { ok: false, error: "Enter what the payment is for." };
  const paidOn = date(i.paidOn) || riyadhToday();
  if (paidOn > addDays(riyadhToday(), 1)) return { ok: false, error: "The date cannot be in the future." };

  const settings = await getSettings();
  const vatPercent = i.includesVat ? settings.vatPercent : 0;
  const { subtotal, vat } = splitVatInclusive(amount, vatPercent);
  const phone = s(i.phone, 40);
  const email = s(i.email, 200);
  let customerId: string | null = null;
  try {
    customerId = (await findOrCreateCustomer({ name, phone, email }))?.id ?? null;
  } catch {
    /* receipt still works without a CRM link */
  }
  const bookingId = s(i.bookingId, 40) || null;

  const number = await nextNumber("INV");
  const { data: inv, error } = await db
    .from("invoices")
    .insert({
      number,
      status: "issued",
      created_by: actor,
      issue_date: paidOn,
      due_date: paidOn,
      customer_id: customerId,
      booking_id: bookingId,
      language: i.language === "ar" ? "ar" : "en",
      currency,
      items: [{ id: crypto.randomUUID(), description: service.split("\n")[0].slice(0, 300), qty: 1, unit: subtotal }],
      vat_percent: vatPercent,
      subtotal_minor: subtotal,
      vat_minor: vat,
      total_minor: amount,
      bill_to: { name, company: s(i.company, 120), phone, email, address: "", vatNumber: "" },
      trip: service,
      terms: [],
      internal_notes: "Created from a quick receipt.",
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message + (error.message.includes("invoices") ? " — run supabase/tbms.sql again." : "") };

  const receipt = await nextNumber("RCT");
  const method = i.method in paymentMethods ? i.method : "cash";
  const { error: payErr } = await db.from("payments").insert({
    invoice_id: inv.id,
    kind: "payment",
    receipt_number: receipt,
    amount_minor: amount,
    method,
    reference: s(i.reference, 120) || null,
    paid_on: paidOn,
    notes: s(i.notes, 500) || null,
    created_by: actor,
  });
  if (payErr) {
    await db.from("invoices").delete().eq("id", inv.id);
    return { ok: false, error: payErr.message };
  }
  await audit(actor, "invoice.quick_receipt", "invoice", inv.id, { number, receipt, amount });
  revalidatePath("/admin/receipts/");
  revalidatePath("/admin/invoices/");
  return { ok: true, id: inv.id, receipt, message: `Receipt ${receipt} created.` };
}

async function loadReceipt(paymentId: string) {
  const { data } = await adminDb().from("payments").select("*, invoices(*)").eq("id", paymentId).maybeSingle();
  return data as (PaymentRow & { invoices: InvoiceRow }) | null;
}

export async function markReceiptSent(paymentId: string): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  await adminDb().from("payments").update({ sent_at: new Date().toISOString() }).eq("id", paymentId);
  await audit(actor, "receipt.send.whatsapp", "payment", paymentId);
  return { ok: true };
}

export async function emailReceipt(paymentId: string): Promise<ActionResult> {
  const actor = await requireAdmin("invoices");
  const p = await loadReceipt(paymentId);
  if (!p) return { ok: false, error: "Receipt not found." };
  const inv = p.invoices;
  if (!inv.bill_to?.email) return { ok: false, error: "No email address for this customer." };
  const settings = await getSettings();
  const ar = inv.language === "ar";
  const refund = p.kind === "refund";
  const amount = money(Number(p.amount_minor), inv.currency, inv.language);
  const res = await sendDocumentEmail({
    to: inv.bill_to.email,
    subject: ar ? `${refund ? "سند استرداد" : "سند قبض"} ${p.receipt_number} – ${settings.displayName}` : `${refund ? "Refund receipt" : "Receipt"} ${p.receipt_number} – ${settings.displayName}`,
    heading: ar ? (refund ? "سند استرداد" : "سند قبض") : refund ? "Refund receipt" : "Payment receipt",
    greeting: ar ? `مرحباً ${inv.bill_to.name}،` : `Dear ${inv.bill_to.name},`,
    text: ar
      ? refund
        ? `تم استرداد مبلغ ${amount}. يمكنك مشاهدة السند وتحميله من الرابط.`
        : `شكراً لكم، استلمنا مبلغ ${amount}. يمكنك مشاهدة السند وتحميله من الرابط.`
      : refund
        ? `We have refunded ${amount}. You can view and download the receipt at the link below.`
        : `Thank you, we have received ${amount}. You can view and download your receipt at the link below.`,
    button: ar ? "عرض السند" : "View receipt",
    link: `${site.url}/i/${inv.public_token}/r/${p.receipt_number}/`,
    rtl: ar,
  });
  if (!res.sent) return { ok: false, error: "Email not sent: " + (res.error ?? "") };
  await adminDb().from("payments").update({ sent_at: new Date().toISOString() }).eq("id", paymentId);
  await audit(actor, "receipt.send.email", "payment", paymentId, { to: inv.bill_to.email });
  return { ok: true, message: `Emailed to ${inv.bill_to.email}.` };
}
