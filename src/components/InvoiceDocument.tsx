/* eslint-disable @next/next/no-img-element -- printable document */
// Invoice (A4) and payment receipt, in the same formal style as the quotation.
import { amountInWords, invoiceTotals, paymentMethods, type BillTo, type InvoiceItem, type PaymentRow } from "@/lib/invoice";
import { currencyDecimals, type Currency } from "@/lib/quote";
import type { DocSettings } from "./QuoteDocument";

const L = {
  en: {
    invoice: "Invoice",
    taxInvoice: "Tax Invoice",
    draft: "Draft",
    void: "Void",
    number: "Invoice No.",
    issueDate: "Issue date",
    dueDate: "Due date",
    billTo: "Bill to",
    vatNo: "VAT No.",
    crNo: "CR No.",
    trip: "Service",
    no: "#",
    description: "Description",
    qty: "Qty",
    rate: "Unit price",
    amount: "Amount",
    subtotal: "Subtotal",
    vat: (p: number) => `VAT (${p}%)`,
    total: "Total",
    paid: "Paid",
    balance: "Balance due",
    payments: "Payments received",
    receiptNo: "Receipt",
    date: "Date",
    method: "Method",
    notes: "Notes",
    terms: "Terms",
    forCompany: (c: string) => `For ${c}`,
    authorised: "Authorised signature",
    payDetails: "Payment details",
  },
  ar: {
    invoice: "فاتورة",
    taxInvoice: "فاتورة ضريبية",
    draft: "مسودة",
    void: "ملغاة",
    number: "رقم الفاتورة",
    issueDate: "تاريخ الإصدار",
    dueDate: "تاريخ الاستحقاق",
    billTo: "فاتورة إلى",
    vatNo: "الرقم الضريبي",
    crNo: "السجل التجاري",
    trip: "الخدمة",
    no: "#",
    description: "البيان",
    qty: "الكمية",
    rate: "سعر الوحدة",
    amount: "المبلغ",
    subtotal: "المجموع قبل الضريبة",
    vat: (p: number) => `ضريبة القيمة المضافة (${p}%)`,
    total: "الإجمالي",
    paid: "المدفوع",
    balance: "المبلغ المستحق",
    payments: "الدفعات المستلمة",
    receiptNo: "سند القبض",
    date: "التاريخ",
    method: "طريقة الدفع",
    notes: "ملاحظات",
    terms: "الشروط",
    forCompany: (c: string) => `عن ${c}`,
    authorised: "التوقيع المعتمد",
    payDetails: "تفاصيل الدفع",
  },
};

function num(minor: number, cur: Currency) {
  const d = currencyDecimals[cur] ?? 2;
  return (minor / 10 ** d).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

function day(d: string | null | undefined, lang: "en" | "ar") {
  if (!d) return "—";
  const x = new Date(d.length === 10 ? d + "T12:00:00Z" : d);
  return x.toLocaleDateString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Riyadh" });
}

/** Multi-line text where each line keeps its own direction (dates and English inside Arabic). */
function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((l, i) => (
        <span key={i} className="block">
          <bdi dir={/[؀-ۿ]/.test(l) ? "rtl" : "ltr"}>{l}</bdi>
        </span>
      ))}
    </>
  );
}

function Letterhead({ settings, lang }: { settings: DocSettings; lang: "en" | "ar" }) {
  const t = L[lang];
  const brand = settings.brandColor || "#0f172a";
  const company = settings.legalName || settings.displayName;
  const web = settings.website.replace(/^https?:\/\//, "");
  return (
    <>
      <header className="flex items-start justify-between gap-6">
        {settings.logo ? <img src={settings.logo} alt={settings.displayName} className="h-14 w-auto max-w-[45%] object-contain" /> : <p className="text-xl font-bold" style={{ color: brand }}>{settings.displayName}</p>}
        <div className="text-end text-[11px] leading-snug text-slate-600">
          <p className="text-[13.5px] font-bold" style={{ color: brand }}>{company}</p>
          {settings.address && <p><bdi>{settings.address}</bdi></p>}
          <p>
            {[settings.phone, settings.email, web].filter(Boolean).map((x, i) => (
              <span key={x}>{i > 0 && "  ·  "}<bdi>{x}</bdi></span>
            ))}
          </p>
          {(settings.crNumber || settings.taxNumber) && (
            <p>{[settings.crNumber && `${t.crNo} ${settings.crNumber}`, settings.taxNumber && `${t.vatNo} ${settings.taxNumber}`].filter(Boolean).join("  ·  ")}</p>
          )}
        </div>
      </header>
      <div className="mt-4 h-[3px]" style={{ background: brand }} />
      <div className="mt-[2px] h-px" style={{ background: settings.accentColor || "#dca54a" }} />
    </>
  );
}

function Signature({ settings, lang }: { settings: DocSettings; lang: "en" | "ar" }) {
  const t = L[lang];
  const company = settings.legalName || settings.displayName;
  return (
    <div className="w-64">
      <p className="text-[11px] font-semibold text-slate-800"><bdi>{t.forCompany(company)}</bdi></p>
      <div className="relative mt-2 flex h-16 items-end border-b border-slate-400">
        {settings.stamp && <img src={settings.stamp} alt="" className="absolute end-0 bottom-[-14px] max-h-24 max-w-[45%] rotate-[-6deg] object-contain opacity-85" />}
        {settings.signature && <img src={settings.signature} alt={t.authorised} className="relative max-h-16 max-w-[65%] object-contain" />}
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        {settings.signatoryName ? <bdi>{[settings.signatoryName, settings.signatoryTitle].filter(Boolean).join(" · ")}</bdi> : t.authorised}
      </p>
    </div>
  );
}

export type InvoiceDocData = {
  number: string | null;
  status: "draft" | "issued" | "void";
  issueDate: string | null;
  dueDate: string | null;
  language: "en" | "ar";
  currency: Currency;
  items: InvoiceItem[];
  vatPercent: number;
  billTo: BillTo;
  trip: string;
  notes: string;
  terms: string[];
  payments?: Pick<PaymentRow, "receipt_number" | "kind" | "amount_minor" | "method" | "paid_on">[];
  /** SVG markup of the ZATCA QR code (tax invoices only). */
  qrSvg?: string;
  /** Stored figures of an issued invoice; they win over the recalculation. */
  totals?: { subtotal: number; vat: number; total: number };
};

export function InvoiceDocument({ data, settings }: { data: InvoiceDocData; settings: DocSettings }) {
  const lang = data.language;
  const ar = lang === "ar";
  const t = L[lang];
  const brand = settings.brandColor || "#0f172a";
  const cur = data.currency;
  const tot = { ...invoiceTotals(data.items, data.vatPercent), ...data.totals };
  const isTax = data.vatPercent > 0 && !!settings.taxNumber;
  const title = isTax ? t.taxInvoice : t.invoice;
  const payments = data.payments ?? [];
  const paid = payments.reduce((a, p) => a + (p.kind === "payment" ? 1 : -1) * Number(p.amount_minor), 0);
  const th = "px-3 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500";
  const b = data.billTo;

  return (
    <article
      lang={lang}
      dir={ar ? "rtl" : "ltr"}
      className="quote-doc relative mx-auto w-full max-w-[210mm] bg-white px-[12mm] py-[11mm] text-[12px] leading-relaxed text-slate-800 shadow-sm print:p-0 print:shadow-none"
      style={ar ? { fontFamily: "var(--font-arabic), sans-serif" } : undefined}
    >
      {data.status !== "issued" && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[110px] font-black uppercase text-slate-200/70 [transform:rotate(-24deg)]">
          {data.status === "void" ? t.void : t.draft}
        </span>
      )}
      <Letterhead settings={settings} lang={lang} />

      <section className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[26px] font-bold leading-none tracking-tight" style={{ color: brand }}>{title}</h1>
          {isTax && !ar && <p className="mt-1.5 text-[12px] text-slate-500">فاتورة ضريبية</p>}
          {isTax && ar && <p className="mt-1.5 text-[12px] text-slate-500">Tax Invoice</p>}
        </div>
        <div className="flex items-end gap-5">
          <table className="text-[11.5px]">
            <tbody>
              {(
                [
                  [t.number, <span key="n" dir="ltr" className="font-semibold">{data.number ?? "—"}</span>],
                  [t.issueDate, day(data.issueDate, lang)],
                  [t.dueDate, day(data.dueDate, lang)],
                ] as [string, React.ReactNode][]
              ).map(([k, v]) => (
                <tr key={k}>
                  <td className="py-0.5 pe-6 text-slate-500">{k}</td>
                  <td className="py-0.5 text-end font-medium text-slate-900">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.qrSvg && <div className="h-24 w-24 shrink-0" dangerouslySetInnerHTML={{ __html: data.qrSvg }} />}
        </div>
      </section>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 border-b pb-1 text-[12.5px] font-bold" style={{ color: brand, borderColor: brand }}>{t.billTo}</h2>
          <p className="text-[13px] font-bold text-slate-900"><bdi>{b.name || "—"}</bdi></p>
          {b.company && <p><bdi>{b.company}</bdi></p>}
          {b.address && <p className="text-slate-600"><bdi>{b.address}</bdi></p>}
          {b.phone && <p className="text-slate-600"><bdi dir="ltr">{b.phone}</bdi></p>}
          {b.email && <p className="text-slate-600">{b.email}</p>}
          {b.vatNumber && <p className="text-slate-600">{t.vatNo}: {b.vatNumber}</p>}
        </div>
        {data.trip && (
          <div>
            <h2 className="mb-2 border-b pb-1 text-[12.5px] font-bold" style={{ color: brand, borderColor: brand }}>{t.trip}</h2>
            <p className="text-slate-700"><Lines text={data.trip} /></p>
          </div>
        )}
      </section>

      <section className="mt-6 overflow-hidden rounded-md border border-slate-300">
        <table className="w-full text-[11.5px]">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={`${th} w-8 text-start`}>{t.no}</th>
              <th className={`${th} text-start`}>{t.description}</th>
              <th className={`${th} w-12 text-center`}>{t.qty}</th>
              <th className={`${th} w-28 text-end`}>{t.rate}</th>
              <th className={`${th} w-28 text-end`}>{t.amount} ({cur})</th>
            </tr>
          </thead>
          <tbody>
            {tot.lines.map((l, i) => (
              <tr key={l.id} className="border-b border-slate-100">
                <td className="px-3 py-1.5 text-slate-400">{i + 1}</td>
                <td className="px-3 py-1.5"><bdi>{l.description}</bdi></td>
                <td className="px-3 py-1.5 text-center">{l.qty}</td>
                <td className="px-3 py-1.5 text-end tabular-nums" dir="ltr">{l.unit < 0 ? "−" : ""}{num(Math.abs(l.unit), cur)}</td>
                <td className="px-3 py-1.5 text-end tabular-nums" dir="ltr">{l.amount < 0 ? "−" : ""}{num(Math.abs(l.amount), cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex justify-end px-3 py-2">
          <table className="w-full max-w-[300px] text-[11.5px]">
            <tbody>
              <tr>
                <td className="py-0.5 text-slate-500">{t.subtotal}</td>
                <td className="py-0.5 text-end tabular-nums" dir="ltr">{num(tot.subtotal, cur)}</td>
              </tr>
              {data.vatPercent > 0 && (
                <tr>
                  <td className="py-0.5 text-slate-500">{t.vat(data.vatPercent)}</td>
                  <td className="py-0.5 text-end tabular-nums" dir="ltr">{num(tot.vat, cur)}</td>
                </tr>
              )}
              <tr className="text-[13px] font-bold text-white" style={{ background: brand }}>
                <td className="px-2 py-1.5">{t.total} ({cur})</td>
                <td className="px-2 py-1.5 text-end tabular-nums" dir="ltr">{num(tot.total, cur)}</td>
              </tr>
              {payments.length > 0 && (
                <>
                  <tr>
                    <td className="pt-1.5 text-slate-500">{t.paid}</td>
                    <td className="pt-1.5 text-end tabular-nums" dir="ltr">{num(paid, cur)}</td>
                  </tr>
                  <tr className="font-bold">
                    <td className="py-0.5">{t.balance}</td>
                    <td className="py-0.5 text-end tabular-nums" dir="ltr">{num(tot.total - paid, cur)}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {payments.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 border-b pb-1 text-[12.5px] font-bold" style={{ color: brand, borderColor: brand }}>{t.payments}</h2>
          <table className="w-full text-[11px]">
            <tbody>
              {payments.map((p, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="w-40 py-1 pe-4 text-start text-slate-600"><bdi>{p.receipt_number}</bdi></td>
                  <td className="py-1 pe-4">{day(p.paid_on, lang)}</td>
                  <td className="py-1">{paymentMethods[p.method]?.[lang] ?? p.method}</td>
                  <td className="py-1 text-end tabular-nums" dir="ltr">{p.kind === "refund" ? "−" : ""}{num(Number(p.amount_minor), cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {data.status !== "void" && (settings.bankDetails || settings.paymentTerms) && (
        <section className="mt-5 rounded-md border border-slate-200 bg-slate-50/60 px-4 py-3">
          <h2 className="mb-1 text-[12px] font-bold" style={{ color: brand }}>{t.payDetails}</h2>
          {settings.paymentTerms && <p className="text-[11px] text-slate-700"><bdi>{settings.paymentTerms}</bdi></p>}
          {settings.bankDetails && <p className="mt-1 whitespace-pre-line text-[11px] text-slate-700" dir="auto">{settings.bankDetails}</p>}
        </section>
      )}

      {(data.notes || data.terms.length > 0) && (
        <section className="mt-5 grid gap-6 sm:grid-cols-2">
          {data.notes && (
            <div>
              <h2 className="mb-1 text-[12px] font-bold" style={{ color: brand }}>{t.notes}</h2>
              <p className="whitespace-pre-line text-[11px] text-slate-600"><bdi>{data.notes}</bdi></p>
            </div>
          )}
          {data.terms.length > 0 && (
            <div>
              <h2 className="mb-1 text-[12px] font-bold" style={{ color: brand }}>{t.terms}</h2>
              <ol className="list-decimal space-y-0.5 ps-4 text-[10.5px] text-slate-600">
                {data.terms.map((x) => <li key={x}><bdi>{x}</bdi></li>)}
              </ol>
            </div>
          )}
        </section>
      )}

      <section className="mt-8 flex justify-end">
        <Signature settings={settings} lang={lang} />
      </section>

      <footer className="mt-8 border-t border-slate-200 pt-2 text-center text-[10px] text-slate-500">
        <p dir="ltr">{[settings.legalName || settings.displayName, settings.whatsapp && `WhatsApp ${settings.whatsapp}`, settings.email, settings.website].filter(Boolean).join("  |  ")}</p>
        <p dir="ltr">{data.number}</p>
      </footer>
    </article>
  );
}

export type ReceiptDocData = {
  kind: "payment" | "refund";
  receiptNumber: string;
  paidOn: string;
  amount: number;
  method: string;
  reference: string;
  notes: string;
  currency: Currency;
  language: "en" | "ar";
  payer: string;
  payerPhone?: string;
  /** What the money was for, e.g. the trip. */
  service?: string;
  invoiceNumber: string;
  invoiceTotal: number;
  totalPaid: number;
  invoiceVoid?: boolean;
};

const R = {
  en: {
    title: "Receipt Voucher",
    titleOther: "سند قبض",
    refundTitle: "Refund Voucher",
    refundOther: "سند استرداد",
    no: "Receipt No.",
    date: "Date",
    invoice: "Invoice No.",
    received: "Amount received",
    refunded: "Amount refunded",
    words: "Amount in words",
    from: "Received from",
    to: "Refunded to",
    phone: "Phone",
    being: "Being payment for",
    beingRefund: "Refund for",
    method: "Payment method",
    reference: "Reference",
    summary: "Account summary",
    total: "Invoice total",
    paid: "Paid to date",
    balance: "Balance due",
    full: "Paid in full",
    voided: "Invoice cancelled",
    customer: "Customer signature",
    thanks: "Thank you for your payment.",
  },
  ar: {
    title: "سند قبض",
    titleOther: "Receipt Voucher",
    refundTitle: "سند استرداد",
    refundOther: "Refund Voucher",
    no: "رقم السند",
    date: "التاريخ",
    invoice: "رقم الفاتورة",
    received: "المبلغ المستلم",
    refunded: "المبلغ المسترد",
    words: "المبلغ كتابةً",
    from: "استلمنا من",
    to: "تم الاسترداد إلى",
    phone: "الجوال",
    being: "وذلك عن",
    beingRefund: "استرداد عن",
    method: "طريقة الدفع",
    reference: "المرجع",
    summary: "ملخص الحساب",
    total: "إجمالي الفاتورة",
    paid: "المدفوع حتى تاريخه",
    balance: "المبلغ المتبقي",
    full: "مدفوعة بالكامل",
    voided: "الفاتورة ملغاة",
    customer: "توقيع العميل",
    thanks: "شكراً لكم.",
  },
};

export function ReceiptDocument({ data, settings }: { data: ReceiptDocData; settings: DocSettings }) {
  const lang = data.language;
  const t = R[lang];
  const brand = settings.brandColor || "#0f172a";
  const accent = settings.accentColor || "#dca54a";
  const cur = data.currency;
  const refund = data.kind === "refund";
  const balance = data.invoiceTotal - data.totalPaid;
  const full = !refund && !data.invoiceVoid && balance <= 0;
  const rows: [string, React.ReactNode][] = [
    [refund ? t.to : t.from, <bdi key="p" className="text-[13px] font-semibold">{data.payer || "—"}</bdi>],
    ...(data.payerPhone ? [[t.phone, <bdi key="ph" dir="ltr">{data.payerPhone}</bdi>] as [string, React.ReactNode]] : []),
    ...(data.service ? [[refund ? t.beingRefund : t.being, <Lines key="s" text={data.service} />] as [string, React.ReactNode]] : []),
    [t.method, paymentMethods[data.method]?.[lang] ?? data.method],
    ...(data.reference ? [[t.reference, <bdi key="r">{data.reference}</bdi>] as [string, React.ReactNode]] : []),
  ];

  return (
    <article
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="quote-doc relative mx-auto w-full max-w-[210mm] bg-white px-[12mm] py-[11mm] text-[12px] leading-relaxed text-slate-800 shadow-sm print:p-0 print:shadow-none"
      style={lang === "ar" ? { fontFamily: "var(--font-arabic), sans-serif" } : undefined}
    >
      <Letterhead settings={settings} lang={lang} />

      <section className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[26px] font-bold leading-none tracking-tight" style={{ color: brand }}>{refund ? t.refundTitle : t.title}</h1>
          <p className="mt-1.5 text-[12px] text-slate-500">{refund ? t.refundOther : t.titleOther}</p>
        </div>
        <table className="text-[11.5px]">
          <tbody>
            {(
              [
                [t.no, <span key="n" dir="ltr" className="font-semibold">{data.receiptNumber}</span>],
                [t.date, day(data.paidOn, lang)],
                [t.invoice, <span key="i" dir="ltr">{data.invoiceNumber || "—"}</span>],
              ] as [string, React.ReactNode][]
            ).map(([k, v]) => (
              <tr key={k}>
                <td className="py-0.5 pe-6 text-slate-500">{k}</td>
                <td className="py-0.5 text-end font-medium text-slate-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 overflow-hidden rounded-md border" style={{ borderColor: brand }}>
        <div className="flex items-center justify-between px-5 py-4 text-white" style={{ background: brand }}>
          <span className="text-[12px] font-semibold uppercase tracking-wide opacity-80">{refund ? t.refunded : t.received}</span>
          <span className="text-[26px] font-bold tabular-nums" dir="ltr">{cur} {num(data.amount, cur)}</span>
        </div>
        <p className="px-5 py-2.5 text-[11.5px]" style={{ background: accent + "1f" }}>
          <span className="text-slate-500">{t.words}: </span>
          <span className="font-semibold text-slate-900">{amountInWords(data.amount, cur, lang)}</span>
        </p>
      </section>

      <section className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,1fr)_230px]">
        <table className="w-full text-[12px]">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-b border-slate-100 align-top">
                <td className="w-[34%] py-2 pe-3 text-slate-500">{k}</td>
                <td className="py-2 font-medium text-slate-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="relative self-start rounded-md border border-slate-200 bg-slate-50/70 px-4 py-3 text-[11.5px]">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: brand }}>{t.summary}</p>
          {(
            [
              [t.total, data.invoiceTotal],
              [t.paid, data.totalPaid],
            ] as [string, number][]
          ).map(([k, v]) => (
            <p key={k} className="flex justify-between py-0.5">
              <span className="text-slate-500">{k}</span>
              <span className="tabular-nums" dir="ltr">{num(v, cur)}</span>
            </p>
          ))}
          <p className="mt-1 flex justify-between border-t border-slate-300 pt-1 font-bold">
            <span>{t.balance}</span>
            <span className="tabular-nums" dir="ltr">{cur} {num(Math.max(0, balance), cur)}</span>
          </p>
          {(full || data.invoiceVoid) && (
            <p
              className={`mt-3 rotate-[-4deg] rounded border-2 py-1 text-center text-[13px] font-black uppercase tracking-widest ${data.invoiceVoid ? "border-slate-400 text-slate-500" : "border-green-700 text-green-700"}`}
            >
              {data.invoiceVoid ? t.voided : t.full}
            </p>
          )}
        </div>
      </section>

      {data.notes && <p className="mt-4 text-[11px] text-slate-600"><bdi>{data.notes}</bdi></p>}

      <section className="mt-12 flex flex-wrap items-end justify-between gap-8">
        <div className="w-56">
          <div className="h-16 border-b border-slate-400" />
          <p className="mt-1 text-[11px] text-slate-500">{t.customer}</p>
        </div>
        <Signature settings={settings} lang={lang} />
      </section>

      {!refund && <p className="mt-8 text-center text-[12px] font-medium text-slate-600">{t.thanks}</p>}
      <footer className="mt-6 border-t border-slate-200 pt-2 text-center text-[10px] text-slate-500">
        <p dir="ltr">{[settings.legalName || settings.displayName, settings.whatsapp && `WhatsApp ${settings.whatsapp}`, settings.email, settings.website].filter(Boolean).join("  |  ")}</p>
        <p dir="ltr">{data.receiptNumber}</p>
      </footer>
    </article>
  );
}
