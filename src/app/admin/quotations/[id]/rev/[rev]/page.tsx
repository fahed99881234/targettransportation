import { notFound } from "next/navigation";
import QuoteDocument from "@/components/QuoteDocument";
import { requireAdmin } from "@/lib/auth";
import { rowToDoc, type QuotationRow } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { docSettings } from "../../../load";

export default async function RevisionView({ params }: { params: Promise<{ id: string; rev: string }> }) {
  await requireAdmin("quotations");
  const { id, rev } = await params;
  const db = adminDb();
  const { data } = await db.from("quotation_revisions").select("snapshot, created_at").eq("quotation_id", id).eq("revision", Number(rev)).maybeSingle();
  if (!data) notFound();
  const q = data.snapshot as QuotationRow;
  const { data: c } = q.customer_id ? await db.from("customers").select("name, company, email, phone").eq("id", q.customer_id).maybeSingle() : { data: null };
  const settings = await getSettings();
  return (
    <div>
      <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Historical record: revision {q.revision} of {q.number}, as it was before it was changed. Customer details show the current profile.
      </p>
      <QuoteDocument data={rowToDoc(q, c)} settings={docSettings(settings)} />
    </div>
  );
}
