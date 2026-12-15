import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ReceiptDocument } from "@/components/InvoiceDocument";
import { AutoPrint, FileName, PrintButton } from "@/components/PrintTools";
import { docSettings } from "@/app/admin/quotations/load";
import { invoiceFileName, paymentSummary, type InvoiceRow, type PaymentRow } from "@/lib/invoice";
import { adminDb, hasSupabase } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";

export const metadata: Metadata = {
  title: { absolute: "Receipt – Target Transportation" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function CustomerReceipt({ params, searchParams }: { params: Promise<{ token: string; receipt: string }>; searchParams: Promise<{ print?: string }> }) {
  await connection();
  const { token, receipt } = await params;
  const { print } = await searchParams;
  if (!hasSupabase || !/^[0-9a-f]{32}$/.test(token) || !/^(RCT|RFD)-\d{4}-\d{3,}$/.test(receipt)) notFound();
  const db = adminDb();
  const { data } = await db.from("invoices").select("*").eq("public_token", token).maybeSingle();
  if (!data) notFound();
  const inv = data as InvoiceRow;
  const { data: pays } = await db.from("payments").select("*").eq("invoice_id", inv.id).order("paid_on").order("created_at");
  const payments = (pays ?? []) as PaymentRow[];
  const idx = payments.findIndex((p) => p.receipt_number === receipt);
  if (idx < 0) notFound();
  const p = payments[idx];
  // "Total paid to date" as it stood when this receipt was made.
  const upTo = paymentSummary(inv, payments.slice(0, idx + 1));
  const settings = docSettings(await getSettings());
  const ar = inv.language === "ar";
  const fileName = invoiceFileName("Receipt", receipt, inv.bill_to?.name);

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white" dir={ar ? "rtl" : "ltr"} lang={inv.language}>
      <FileName name={fileName} />
      {print === "1" && <AutoPrint />}
      <div className="no-print mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-4">
        <a href={`/i/${token}/`} className="text-sm text-slate-600 hover:underline">{ar ? `← الفاتورة ${inv.number}` : `← Invoice ${inv.number}`}</a>
        <PrintButton fileName={fileName} label={ar ? "تحميل PDF / طباعة" : "Download PDF / Print"} />
      </div>
      <div className="px-0 pb-12 sm:px-4 print:p-0">
        <ReceiptDocument
          settings={settings}
          data={{
            kind: p.kind,
            receiptNumber: receipt,
            paidOn: p.paid_on,
            amount: Number(p.amount_minor),
            method: p.method,
            reference: p.reference ?? "",
            notes: p.notes ?? "",
            currency: inv.currency,
            language: inv.language,
            payer: inv.bill_to?.company ? `${inv.bill_to.name} – ${inv.bill_to.company}` : inv.bill_to?.name ?? "",
            invoiceNumber: inv.number ?? "",
            invoiceTotal: Number(inv.total_minor),
            totalPaid: upTo.net,
          }}
        />
      </div>
    </div>
  );
}
