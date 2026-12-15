import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { docSettings } from "../../quotations/load";
import { Notice, PageHeader, SetupNeeded } from "../../ui";
import InvoiceEditor from "../InvoiceEditor";
import { newInvoiceInput } from "../load";

export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ quotation?: string; booking?: string; customer?: string }> }) {
  await requireAdmin("invoices");
  const sp = await searchParams;
  const check = await adminDb().from("invoices").select("id", { head: true, count: "exact" }).limit(1);
  if (check.error) {
    return (
      <div>
        <PageHeader title="New invoice" />
        <SetupNeeded error={check.error.message} />
      </div>
    );
  }
  const settings = await getSettings();
  const { input, from, existing } = await newInvoiceInput(settings, sp);

  return (
    <div>
      <PageHeader
        title="New invoice"
        subtitle={from ? `Filled from ${from}. Check the lines and amounts before issuing.` : "Add who it is for and the lines. The preview updates as you type."}
        actions={<Link href="/admin/invoices/" className="text-sm text-ink/60 hover:underline">← All invoices</Link>}
      />
      {existing.length > 0 && (
        <div className="mb-5">
          <Notice kind="warn">
            This job already has {existing.length === 1 ? "an invoice" : "invoices"}:{" "}
            {existing.map((e, i) => (
              <span key={e.id}>
                {i > 0 && ", "}
                <Link href={`/admin/invoices/${e.id}/`} className="font-semibold underline">{e.number ?? "draft"}</Link>
              </span>
            ))}
            . Create another one only if you really mean to bill again.
          </Notice>
        </div>
      )}
      <InvoiceEditor id={null} initial={input} settings={docSettings(settings)} defaultDueDays={settings.invoiceDueDays} />
    </div>
  );
}
