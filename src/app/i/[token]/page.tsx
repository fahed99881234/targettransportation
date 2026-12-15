import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { AutoPrint, FileName, PrintButton } from "@/components/PrintTools";
import { docSettings } from "@/app/admin/quotations/load";
import { invoiceDoc, invoiceQr } from "@/app/admin/invoices/load";
import { currentAdmin } from "@/lib/auth";
import { invoiceFileName, paymentSummary, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { money } from "@/lib/quote";
import { adminDb, hasSupabase } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";

export const metadata: Metadata = {
  title: { absolute: "Your invoice – Target Transportation" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function CustomerInvoice({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ print?: string }> }) {
  await connection();
  const { token } = await params;
  const { print } = await searchParams;
  if (!hasSupabase || !/^[0-9a-f]{32}$/.test(token)) notFound();
  const db = adminDb();
  const { data } = await db.from("invoices").select("*").eq("public_token", token).maybeSingle();
  if (!data) notFound();
  const inv = data as InvoiceRow;
  // Customers never see drafts.
  if (inv.status === "draft" && !(await currentAdmin())) notFound();

  const [s, pays] = await Promise.all([getSettings(), db.from("payments").select("*").eq("invoice_id", inv.id).order("paid_on").order("created_at")]);
  const payments = (pays.data ?? []) as PaymentRow[];
  const sum = paymentSummary(inv, payments);
  const settings = docSettings(s);
  const ar = inv.language === "ar";
  const fileName = invoiceFileName("Invoice", inv.number, inv.bill_to?.name);
  const wa = settings.whatsapp.replace(/\D/g, "");
  const banner =
    inv.status === "void"
      ? { cls: "bg-slate-100 text-slate-700", text: ar ? "تم إلغاء هذه الفاتورة." : "This invoice has been cancelled (void)." }
      : sum.status === "paid" || sum.status === "overpaid"
        ? { cls: "bg-green-50 text-green-900", text: ar ? "تم سداد هذه الفاتورة بالكامل. شكراً لكم." : "This invoice is fully paid. Thank you." }
        : sum.status === "partial"
          ? { cls: "bg-amber-50 text-amber-900", text: ar ? `المبلغ المتبقي: ${money(sum.balance, inv.currency, "ar")}` : `Balance due: ${money(sum.balance, inv.currency)}` }
          : null;

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white" dir={ar ? "rtl" : "ltr"} lang={inv.language}>
      <FileName name={fileName} />
      {print === "1" && <AutoPrint />}
      <div className="no-print mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-4">
        <p className="text-sm text-slate-600">{ar ? `فاتورة ${inv.number ?? ""}` : `Invoice ${inv.number ?? ""}`}</p>
        <div className="flex gap-2">
          {wa && (
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent((ar ? "بخصوص الفاتورة " : "About invoice ") + (inv.number ?? ""))}`} target="_blank" rel="noopener" className="rounded-lg bg-[#25D366] px-4 py-2 text-sm font-semibold text-white">
              WhatsApp
            </a>
          )}
          <PrintButton fileName={fileName} label={ar ? "تحميل PDF / طباعة" : "Download PDF / Print"} />
        </div>
      </div>

      {banner && <p className={`no-print mx-auto mb-4 max-w-[210mm] rounded-xl px-4 py-3 text-sm ${banner.cls}`}>{banner.text}</p>}

      <div className="px-0 pb-6 sm:px-4 print:p-0">
        <InvoiceDocument data={invoiceDoc(inv, payments, await invoiceQr(inv, s))} settings={settings} />
      </div>

      {payments.length > 0 && (
        <div className="no-print mx-auto max-w-[210mm] px-4 pb-12">
          <p className="mb-2 text-sm font-semibold text-slate-700">{ar ? "السندات" : "Receipts"}</p>
          <div className="flex flex-wrap gap-2">
            {payments.map((p) => (
              <a key={p.id} href={`/i/${token}/r/${p.receipt_number}/`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50" dir="ltr">
                {p.receipt_number} · {money(Number(p.amount_minor), inv.currency)}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
