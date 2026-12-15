"use server";

import { revalidatePath } from "next/cache";
import { sendTeamAlert } from "@/lib/email";
import { openForResponse, isExpired, money, optionTotals, routeText, type QuotationRow, type QuoteStatus } from "@/lib/quote";
import { site } from "@/lib/site";
import { adminDb } from "@/lib/supabase";
import { audit } from "@/lib/tbms";

export type RespondResult = { ok: true } | { ok: false; error: string };

/** The customer accepts (with a chosen vehicle option) or declines from the quotation link. */
export async function respondToQuote(
  token: string,
  decision: "accept" | "reject",
  optionId: string,
  note: string,
  signature = "",
  signedName = ""
): Promise<RespondResult> {
  if (!/^[0-9a-f]{32}$/.test(token)) return { ok: false, error: "Invalid link." };
  const db = adminDb();
  const { data } = await db.from("quotations").select("id, number, status, options, valid_until, currency, vat_percent, journey, customers(name, phone)").eq("public_token", token).maybeSingle();
  if (!data) return { ok: false, error: "Quotation not found." };
  const q = data as unknown as Pick<QuotationRow, "id" | "number" | "status" | "options" | "valid_until" | "currency" | "vat_percent" | "journey"> & { customers: { name: string; phone: string | null } | null };
  if (!openForResponse.includes(q.status)) return { ok: false, error: "This quotation can no longer be answered online. Please contact us on WhatsApp." };
  if (isExpired(q)) return { ok: false, error: "This quotation has expired. Please contact us for an updated price." };
  const shown = q.options.filter((o) => o.showInPdf);
  if (decision === "accept" && !shown.some((o) => o.id === optionId)) return { ok: false, error: "Please choose a vehicle option." };
  const sig = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signature) && signature.length < 200_000 ? signature : "";
  const name = signedName.trim().slice(0, 120);
  if (decision === "accept" && (!sig || !name)) return { ok: false, error: "Please type your name and sign to accept." };
  const status: QuoteStatus = decision === "accept" ? "accepted" : "rejected";
  const { data: updated } = await db
    .from("quotations")
    .update({
      status,
      responded_at: new Date().toISOString(),
      accepted_option: decision === "accept" ? optionId : null,
      response_note: note.trim().slice(0, 1000) || null,
      ...(decision === "accept" ? { customer_signature: sig, signed_name: name, signed_at: new Date().toISOString() } : {}),
    })
    .eq("id", q.id)
    .in("status", openForResponse)
    .select("id");
  if (!updated?.length) return { ok: false, error: "This quotation was just updated. Please reload the page." };
  await audit("customer", `quotation.customer.${decision}`, "quotation", q.id, { option: optionId || null });
  const chosen = shown.find((o) => o.id === optionId);
  await sendTeamAlert(
    decision === "accept" ? `Quotation ${q.number} ACCEPTED` : `Quotation ${q.number} declined`,
    [
      ["Customer", q.customers?.name ?? ""],
      ["Phone", q.customers?.phone ?? ""],
      ["Route", routeText(q.journey)],
      ["Vehicle", decision === "accept" && chosen ? `${chosen.title} – ${chosen.vehicleName}` : ""],
      ["Total", decision === "accept" && chosen ? money(optionTotals(chosen, Number(q.vat_percent)).total, q.currency) : ""],
      ["Note", note.trim().slice(0, 1000)],
    ],
    `${site.url}/admin/quotations/${q.id}/`
  );
  revalidatePath(`/q/${token}/`);
  return { ok: true };
}
