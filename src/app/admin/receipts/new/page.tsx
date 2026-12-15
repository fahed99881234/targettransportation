import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { currencies, toMajor, type Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { docSettings } from "../../quotations/load";
import { PageHeader, SetupNeeded } from "../../ui";
import QuickReceiptForm, { type QuickReceiptStart } from "../QuickReceiptForm";

export default async function NewReceipt({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  await requireAdmin("invoices");
  const sp = await searchParams;
  const db = adminDb();
  const check = await db.from("payments").select("id", { head: true, count: "exact" }).limit(1);
  if (check.error) {
    return (
      <div>
        <PageHeader title="New receipt" />
        <SetupNeeded error={check.error.message} />
      </div>
    );
  }
  const settings = await getSettings();
  const start: QuickReceiptStart = {
    name: "",
    company: "",
    phone: "",
    email: "",
    language: settings.defaultLanguage,
    currency: settings.defaultCurrency,
    amountText: "",
    includesVat: settings.vatPercent > 0,
    service: "",
    method: "cash",
    reference: "",
    notes: "",
    bookingId: null,
  };
  let from = "";
  if (sp.booking && /^[0-9a-f-]{36}$/.test(sp.booking)) {
    const { data: b } = await db.from("bookings").select("*").eq("id", sp.booking).maybeSingle();
    if (b) {
      const c = b.customer_id ? (await db.from("customers").select("name, company, phone, email").eq("id", b.customer_id).maybeSingle()).data : null;
      start.bookingId = b.id;
      start.name = c?.name || b.name || "";
      start.company = c?.company ?? "";
      start.phone = c?.phone || b.phone || "";
      start.email = c?.email || b.email || "";
      start.service = [`${b.pickup} → ${b.dropoff}`, [b.travel_date, b.travel_time].filter(Boolean).join(" "), b.vehicle ?? ""].filter(Boolean).join("\n");
      if (b.currency && (currencies as readonly string[]).includes(b.currency)) start.currency = b.currency as Currency;
      if (b.amount_minor) start.amountText = toMajor(Number(b.amount_minor), start.currency);
      from = `${b.pickup} → ${b.dropoff}`;
    }
  }

  return (
    <div>
      <PageHeader
        title="New receipt"
        subtitle={from ? `For booking ${from}.` : "For money received without an invoice, e.g. cash for a trip. A paid invoice is saved with it, so your totals stay complete."}
        actions={<Link href="/admin/receipts/" className="text-sm text-ink/60 hover:underline">← All receipts</Link>}
      />
      <QuickReceiptForm start={start} settings={docSettings(settings)} vatPercent={settings.vatPercent} />
    </div>
  );
}
