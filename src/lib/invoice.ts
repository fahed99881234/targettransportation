// Invoices, payments and receipts: data model and arithmetic. Pure code (client + server).
// Money in minor units (halalas / fils) as integers.
import { currencyDecimals, optionTotals, uid, type Currency, type VehicleOption } from "./quote";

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
  sent_at?: string | null;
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

// ───────────── Receipts ─────────────

/** Splits a VAT-inclusive total into subtotal + VAT so that they add up exactly. */
export function splitVatInclusive(total: number, vatPercent: number): { subtotal: number; vat: number } {
  const v = Number(vatPercent) || 0;
  if (v <= 0) return { subtotal: total, vat: 0 };
  // Back-calculated like a till receipt; the invoice stores these exact figures.
  const subtotal = Math.round((total * 100) / (100 + v));
  return { subtotal, vat: total - subtotal };
}

const currencyWords: Record<Currency, { en: [string, string, string, string]; ar: [string, string] }> = {
  // en: [major singular, major plural, minor singular, minor plural]; ar: [major, minor]
  SAR: { en: ["Saudi Riyal", "Saudi Riyals", "Halala", "Halalas"], ar: ["ريال سعودي", "هللة"] },
  BHD: { en: ["Bahraini Dinar", "Bahraini Dinars", "Fils", "Fils"], ar: ["دينار بحريني", "فلس"] },
  QAR: { en: ["Qatari Riyal", "Qatari Riyals", "Dirham", "Dirhams"], ar: ["ريال قطري", "درهم"] },
  KWD: { en: ["Kuwaiti Dinar", "Kuwaiti Dinars", "Fils", "Fils"], ar: ["دينار كويتي", "فلس"] },
  AED: { en: ["UAE Dirham", "UAE Dirhams", "Fils", "Fils"], ar: ["درهم إماراتي", "فلس"] },
  OMR: { en: ["Omani Rial", "Omani Rials", "Baisa", "Baisa"], ar: ["ريال عماني", "بيسة"] },
  USD: { en: ["US Dollar", "US Dollars", "Cent", "Cents"], ar: ["دولار أمريكي", "سنت"] },
};

const enOnes = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const enTens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function enBelow1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${enOnes[h]} Hundred`);
  if (r) parts.push(r < 20 ? enOnes[r] : enTens[Math.floor(r / 10)] + (r % 10 ? `-${enOnes[r % 10]}` : ""));
  return parts.join(" ");
}

export function numberWordsEn(n: number): string {
  if (n === 0) return "Zero";
  const scales: [number, string][] = [[1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"], [1, ""]];
  const out: string[] = [];
  let rest = Math.floor(n);
  for (const [size, name] of scales) {
    const g = Math.floor(rest / size);
    rest %= size;
    if (g) out.push(`${enBelow1000(g)}${name ? " " + name : ""}`);
  }
  return out.join(" ");
}

const arOnes = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const arTeens = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const arTens = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const arHundreds = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

function arBelow1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(arHundreds[h]);
  if (r) {
    if (r < 10) parts.push(arOnes[r]);
    else if (r < 20) parts.push(arTeens[r - 10]);
    else parts.push(r % 10 ? `${arOnes[r % 10]} و${arTens[Math.floor(r / 10)]}` : arTens[Math.floor(r / 10)]);
  }
  return parts.join(" و");
}

function arScale(g: number, one: string, two: string, few: string, many: string): string {
  if (g === 1) return one;
  if (g === 2) return two;
  if (g % 100 >= 3 && g % 100 <= 10) return `${arBelow1000(g)} ${few}`;
  return `${arBelow1000(g)} ${many}`;
}

export function numberWordsAr(n: number): string {
  if (n === 0) return "صفر";
  const out: string[] = [];
  let rest = Math.floor(n);
  const b = Math.floor(rest / 1e9); rest %= 1e9;
  const m = Math.floor(rest / 1e6); rest %= 1e6;
  const t = Math.floor(rest / 1e3); rest %= 1e3;
  if (b) out.push(arScale(b, "مليار", "ملياران", "مليارات", "مليار"));
  if (m) out.push(arScale(m, "مليون", "مليونان", "ملايين", "مليون"));
  if (t) out.push(arScale(t, "ألف", "ألفان", "آلاف", "ألف"));
  if (rest) out.push(arBelow1000(rest));
  return out.join(" و");
}

/** "One Thousand Five Hundred Saudi Riyals and Fifty Halalas Only" / "فقط ألف وخمسمائة ريال سعودي وخمسون هللة لا غير". */
export function amountInWords(minor: number, currency: Currency, lang: "en" | "ar"): string {
  const d = currencyDecimals[currency] ?? 2;
  const abs = Math.abs(Math.round(minor));
  const major = Math.floor(abs / 10 ** d);
  const sub = abs % 10 ** d;
  const w = currencyWords[currency] ?? currencyWords.SAR;
  if (lang === "ar") {
    const main = major === 1 ? `${w.ar[0]} واحد` : major ? `${numberWordsAr(major)} ${w.ar[0]}` : "";
    const minorPart = sub ? `${numberWordsAr(sub)} ${w.ar[1]}` : "";
    return `فقط ${[main, minorPart].filter(Boolean).join(" و")} لا غير`;
  }
  const main = major || !sub ? `${numberWordsEn(major)} ${major === 1 ? w.en[0] : w.en[1]}` : "";
  const minorPart = sub ? `${numberWordsEn(sub)} ${sub === 1 ? w.en[2] : w.en[3]}` : "";
  return `${[main, minorPart].filter(Boolean).join(" and ")} Only`;
}

export function receiptWhatsappText(o: { lang: "en" | "ar"; name: string; receipt: string; amount: string; refund: boolean; link: string; company: string }): string {
  if (o.lang === "ar")
    return o.refund
      ? `مرحباً ${o.name}،\nتم استرداد مبلغ ${o.amount}. سند الاسترداد رقم ${o.receipt}:\n${o.link}\n\n${o.company}`
      : `مرحباً ${o.name}،\nشكراً لكم، استلمنا مبلغ ${o.amount}. سند القبض رقم ${o.receipt}:\n${o.link}\n\n${o.company}`;
  return o.refund
    ? `Hello ${o.name},\nWe have refunded ${o.amount}. Your refund receipt ${o.receipt}:\n${o.link}\n\n${o.company}`
    : `Hello ${o.name},\nThank you, we have received ${o.amount}. Your receipt ${o.receipt}:\n${o.link}\n\n${o.company}`;
}
