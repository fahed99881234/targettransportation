import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { requireAdmin } from "@/lib/auth";
import { paymentMethods, paymentSummary, payStatusBadge, payStatusLabel, receiptWhatsappText, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { money } from "@/lib/quote";
import { site } from "@/lib/site";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { deleteDraftInvoice } from "../../invoice-actions";
import { docSettings } from "../../quotations/load";
import { fmtDate } from "../../ui";
import InvoiceEditor from "../InvoiceEditor";
import { PaymentForm, ReceiptSend, SendInvoice } from "../InvoiceActions";
import { invoiceDoc, invoiceQr, rowToInput } from "../load";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("invoices");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = adminDb();
  const { data } = await db.from("invoices").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const inv = data as InvoiceRow;
  const [settings, pays, log, links] = await Promise.all([
    getSettings(),
    db.from("payments").select("*").eq("invoice_id", id).order("paid_on").order("created_at"),
    db.from("audit_logs").select("created_at, actor, action, details").eq("entity", "invoice").eq("entity_id", id).order("created_at", { ascending: false }).limit(30),
    Promise.all([
      inv.quotation_id ? db.from("quotations").select("id, number").eq("id", inv.quotation_id).maybeSingle() : null,
      inv.customer_id ? db.from("customers").select("id, name, code").eq("id", inv.customer_id).maybeSingle() : null,
    ]),
  ]);
  const payments = (pays.data ?? []) as PaymentRow[];
  const sum = paymentSummary(inv, payments);
  const ds = docSettings(settings);
  const [quote, cust] = links.map((x) => x?.data ?? null) as [{ id: string; number: string } | null, { id: string; name: string; code: string | null } | null];

  const header = (
    <div className="mb-5">
      <Link href="/admin/invoices/" className="text-sm text-ink/60 hover:underline">← All invoices</Link>
      <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold">
        <span className="font-mono">{inv.number ?? "Draft invoice"}</span>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${payStatusBadge[sum.status]}`}>{payStatusLabel[sum.status]}</span>
        {inv.status === "issued" && sum.balance > 0 && inv.due_date && inv.due_date < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }) && (
          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">Overdue</span>
        )}
      </h1>
      <p className="mt-1 text-sm text-ink/60">
        {inv.bill_to.name || "—"} · created {fmtDate(inv.created_at, true)}{inv.created_by ? ` by ${inv.created_by}` : ""}
        {quote && <> · from <Link href={`/admin/quotations/${quote.id}/`} className="text-gold-dark hover:underline">{quote.number}</Link></>}
        {cust && <> · <Link href={`/admin/customers/${cust.id}/`} className="text-gold-dark hover:underline">{cust.name || cust.code}</Link></>}
      </p>
    </div>
  );

  if (inv.status === "draft") {
    return (
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          {header}
          <form action={deleteDraftInvoice.bind(null, inv.id)}>
            <button className="rounded-lg px-3.5 py-2 text-sm text-red-600 hover:bg-red-50">Delete draft</button>
          </form>
        </div>
        <p className="mb-5 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
          This is a draft. The customer cannot see it and it has no invoice number yet. When the lines are right, press <b>Issue invoice</b>.
        </p>
        <InvoiceEditor key={inv.updated_at} id={inv.id} initial={rowToInput(inv)} settings={ds} defaultDueDays={settings.invoiceDueDays} />
      </div>
    );
  }

  const link = `${site.url}/i/${inv.public_token}/`;
  const ar = inv.language === "ar";
  const total = money(Number(inv.total_minor), inv.currency);
  const due = money(Math.max(0, sum.balance), inv.currency);
  const whatsappText = ar
    ? `مرحباً ${inv.bill_to.name}،\nفاتورة رقم ${inv.number} بمبلغ ${total}.${sum.balance > 0 && sum.net > 0 ? `\nالمبلغ المتبقي: ${due}.` : ""}\nيمكنك مشاهدتها وتحميلها من هنا:\n${link}\n\n${settings.displayName}`
    : `Hello ${inv.bill_to.name},\nPlease find invoice ${inv.number} for ${total}.${sum.balance > 0 && sum.net > 0 ? `\nBalance due: ${due}.` : ""}\nView and download it here:\n${link}\n\n${settings.displayName}`;
  const qr = await invoiceQr(inv, settings);

  return (
    <div>
      {header}
      {inv.status === "void" && (
        <p className="mb-5 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700"><b>Void.</b> {inv.void_reason}</p>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {[
          ["Invoice total", total],
          ["Received", money(sum.paid, inv.currency)],
          ["Refunded", money(sum.refunded, inv.currency)],
          [sum.balance < 0 ? "Overpaid" : "Balance due", money(Math.abs(sum.balance), inv.currency)],
        ].map(([k, val]) => (
          <div key={k} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wider text-ink/55">{k}</p>
            <p className="mt-1 text-xl font-bold text-navy tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
        <SendInvoice
          id={inv.id}
          link={link}
          pdfLink={`/i/${inv.public_token}/?print=1`}
          whatsappText={whatsappText}
          phone={inv.bill_to.phone}
          email={inv.bill_to.email}
          canVoid={inv.status === "issued" && sum.net <= 0}
        />
        <div className="mt-4 grid gap-x-6 gap-y-1 border-t border-black/5 pt-3 text-xs text-ink/60 sm:grid-cols-3">
          <span>Issued: {fmtDate(inv.issue_date)}</span>
          <span>Due: {fmtDate(inv.due_date)}</span>
          <span>Last sent: {fmtDate(inv.sent_at, true)}</span>
        </div>
        {inv.status === "issued" && sum.net > 0 && <p className="mt-2 text-xs text-ink/50">To void this invoice, first record a refund of what was paid.</p>}
        {inv.internal_notes && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm"><b>Internal note:</b> {inv.internal_notes}</p>}
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-navy/70">Record a payment</h2>
          {inv.status === "void" && sum.net <= 0 ? (
            <p className="text-sm text-ink/55">This invoice is void.</p>
          ) : (
            <PaymentForm key={payments.length} invoiceId={inv.id} currency={inv.currency} balance={sum.balance} net={sum.net} allowPayment={inv.status === "issued"} />
          )}
        </section>
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-navy/70">Payments &amp; receipts</h2>
          {payments.length === 0 ? (
            <p className="text-sm text-ink/55">No payments recorded yet.</p>
          ) : (
            <ul className="divide-y divide-black/5 text-sm">
              {payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span>
                    <span className="font-mono text-xs font-semibold text-navy">{p.receipt_number}</span>
                    <span className="block text-xs text-ink/55">
                      {fmtDate(p.paid_on)} · {paymentMethods[p.method]?.en ?? p.method}{p.reference ? ` · ${p.reference}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className={`font-semibold tabular-nums ${p.kind === "refund" ? "text-red-700" : "text-green-700"}`}>
                      {p.kind === "refund" ? "−" : "+"}{money(Number(p.amount_minor), inv.currency)}
                    </span>
                    <ReceiptSend
                      paymentId={p.id}
                      link={`/i/${inv.public_token}/r/${p.receipt_number}/`}
                      whatsappText={receiptWhatsappText({ lang: inv.language, name: inv.bill_to.name, receipt: p.receipt_number ?? "", amount: money(Number(p.amount_minor), inv.currency, inv.language), refund: p.kind === "refund", link: `${site.url}/i/${inv.public_token}/r/${p.receipt_number}/`, company: settings.displayName })}
                      phone={inv.bill_to.phone}
                      email={inv.bill_to.email}
                      sentAt={p.sent_at ?? null}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="overflow-x-auto rounded-xl bg-slate-200 p-3">
        <div className="min-w-[720px]">
          <InvoiceDocument data={invoiceDoc(inv, payments, qr)} settings={ds} />
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-navy/70">Activity</h2>
        <ul className="divide-y divide-black/5 text-sm">
          {(log.data ?? []).map((a, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="text-navy">{a.action.replace("invoice.", "").replaceAll(".", " ")}</span>
              <span className="text-xs text-ink/50">{a.actor} · {fmtDate(a.created_at, true)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
