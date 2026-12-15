import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import QuoteDocument from "@/components/QuoteDocument";
import { currentAdmin } from "@/lib/auth";
import { isExpired, openForResponse, quoteFileName, rowToDoc, type QuotationRow } from "@/lib/quote";
import { adminDb, hasSupabase } from "@/lib/supabase";
import { audit, getSettings } from "@/lib/tbms";
import { docSettings } from "@/app/admin/quotations/load";
import { AutoPrint, FileName, PrintButton, Respond } from "./client";

export const metadata: Metadata = {
  title: { absolute: "Your quotation – Target Transportation" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Row = QuotationRow & { customers: { name: string; company: string | null; email: string | null; phone: string | null } | null };

export default async function CustomerQuote({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ print?: string }> }) {
  await connection();
  const { token } = await params;
  const { print } = await searchParams;
  if (!hasSupabase || !/^[0-9a-f]{32}$/.test(token)) notFound();
  const db = adminDb();
  const { data } = await db.from("quotations").select("*, customers(name, company, email, phone)").eq("public_token", token).maybeSingle();
  if (!data) notFound();
  const q = data as Row;
  if (q.status === "draft" || q.status === "pending_approval") {
    // Staff can preview before approval; customers cannot see drafts.
    if (!(await currentAdmin())) notFound();
  }

  // Real view tracking: only when someone other than staff opens the link.
  if (!(await currentAdmin()) && (q.status === "sent" || q.status === "approved")) {
    const now = new Date().toISOString();
    await db.from("quotations").update({ status: "viewed", viewed_at: q.viewed_at ?? now }).eq("id", q.id).in("status", ["sent", "approved"]);
    await audit("customer", "quotation.customer.view", "quotation", q.id);
    q.status = "viewed";
  }

  const settings = docSettings(await getSettings());
  const ar = q.language === "ar";
  const fileName = quoteFileName(q.number, q.customers?.name, q.journey) + (q.revision > 0 ? ` rev ${q.revision}` : "");
  const expired = isExpired(q);
  const canRespond = openForResponse.includes(q.status) && !expired;
  const shown = q.options.filter((o) => o.showInPdf);
  const banner =
    q.status === "accepted" || q.status === "converted"
      ? { cls: "bg-green-50 text-green-900", text: ar ? "شكراً! تم قبول العرض. سنتواصل معك قريباً لتأكيد تفاصيل السائق." : "Thank you! You accepted this quotation. We will contact you shortly to confirm the driver details." }
      : q.status === "rejected"
        ? { cls: "bg-slate-100 text-slate-700", text: ar ? "تم رفض هذا العرض. تواصل معنا إذا رغبت بعرض جديد." : "You declined this quotation. Contact us any time for a new offer." }
        : q.status === "cancelled"
          ? { cls: "bg-slate-100 text-slate-700", text: ar ? "تم إلغاء هذا العرض." : "This quotation has been cancelled." }
          : expired || q.status === "expired"
            ? { cls: "bg-amber-50 text-amber-900", text: ar ? "انتهت صلاحية هذا العرض. تواصل معنا للحصول على سعر محدث." : "This quotation has expired. Contact us for an updated price." }
            : null;
  const wa = settings.whatsapp.replace(/\D/g, "");

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white" dir={ar ? "rtl" : "ltr"} lang={q.language}>
      <FileName name={fileName} />
      {print === "1" && <AutoPrint />}
      <div className="no-print mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-4">
        <p className="text-sm text-slate-600">{ar ? `عرض السعر ${q.number}` : `Quotation ${q.number}`}</p>
        <div className="flex gap-2">
          {wa && (
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent((ar ? "بخصوص عرض السعر " : "About quotation ") + q.number)}`} target="_blank" rel="noopener" className="rounded-lg bg-[#25D366] px-4 py-2 text-sm font-semibold text-white">
              WhatsApp
            </a>
          )}
          <PrintButton fileName={fileName} label={ar ? "تحميل PDF / طباعة" : "Download PDF / Print"} />
        </div>
      </div>

      {banner && <p className={`no-print mx-auto mb-4 max-w-[210mm] rounded-xl px-4 py-3 text-sm ${banner.cls}`}>{banner.text}</p>}

      <div className="px-0 pb-6 sm:px-4 print:p-0">
        <QuoteDocument data={rowToDoc(q, q.customers)} settings={settings} />
      </div>

      {canRespond && (
        <div className="no-print mx-auto max-w-[210mm] px-4 pb-12">
          <Respond token={token} lang={q.language} customerName={q.customers?.name ?? ""} options={shown.map((o) => ({ id: o.id, label: `${o.title}${o.vehicleName ? " – " + o.vehicleName : ""}`, recommended: o.recommended }))} />
        </div>
      )}
    </div>
  );
}
