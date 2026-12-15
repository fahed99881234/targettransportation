import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { riyadhToday } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { PageHeader, SetupNeeded } from "../../ui";
import { docSettings, loadVehicles, newQuoteInput } from "../load";
import QuoteBuilder from "../QuoteBuilder";

export default async function NewQuotation({ searchParams }: { searchParams: Promise<{ from?: string; customer?: string }> }) {
  await requireAdmin("quotations");
  const sp = await searchParams;
  const db = adminDb();
  const check = await db.from("quotations").select("id", { head: true, count: "exact" }).limit(1);
  if (check.error) {
    return (
      <div>
        <PageHeader title="New quotation" />
        <SetupNeeded error={check.error.message} />
      </div>
    );
  }
  const [settings, vehicles] = await Promise.all([getSettings(), loadVehicles()]);

  let req: Record<string, string | null> | null = null;
  if (sp.from) {
    const { data } = await db.from("bookings").select("*").eq("id", sp.from).maybeSingle();
    req = data;
  }
  let customer = null;
  const customerId = sp.customer ?? (req?.customer_id as string | undefined);
  if (customerId) {
    const { data } = await db.from("customers").select("id, name, company, email, phone, type").eq("id", customerId).maybeSingle();
    customer = data;
  }

  return (
    <div>
      <PageHeader
        title="New quotation"
        subtitle={req ? <>From website request: {req.pickup} → {req.dropoff}</> : "Fill in the customer, journey and vehicle options. The preview updates as you type."}
        actions={<Link href="/admin/quotations/" className="text-sm text-ink/60 hover:underline">← All quotations</Link>}
      />
      <QuoteBuilder id={null} number="" revision={0} issued={riyadhToday()} locked={false} initial={newQuoteInput(settings, req, customer)} vehicles={vehicles} settings={docSettings(settings)} />
    </div>
  );
}
