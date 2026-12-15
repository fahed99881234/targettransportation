// Server-side helpers for the business admin: company settings, customers, audit log.
import "server-only";
import { phoneDigits, type Currency } from "./quote";
import { site } from "./site";
import { adminDb } from "./supabase";

// ───────────── Company settings ─────────────

export type CompanySettings = {
  displayName: string;
  legalName: string;
  tagline: string;
  logo: string;
  address: string;
  website: string;
  email: string;
  whatsapp: string;
  phone: string;
  taxNumber: string; // VAT registration, only if the company has one
  crNumber: string; // commercial registration, only if applicable
  brandColor: string;
  accentColor: string;
  defaultCurrency: Currency;
  defaultLanguage: "en" | "ar";
  vatPercent: number; // 0 = no VAT line on quotations
  validityDays: number;
  minMarginPercent: number; // warn below this profit margin
  autoDraft: boolean; // website requests become draft quotations automatically
  inclusions: string[];
  exclusions: string[];
  terms: string[];
  inclusionsAr: string[];
  exclusionsAr: string[];
  termsAr: string[];
  paymentTerms: string;
  footerNote: string;
  signature: string; // image URL or PNG data URL, shown as the authorised signature
  stamp: string; // company stamp image
  signatoryName: string;
  signatoryTitle: string;
  invoiceDueDays: number; // due date = issue date + this
  bankDetails: string; // shown on invoices under "Payment details"
};

export const defaultSettings: CompanySettings = {
  displayName: site.name,
  legalName: "",
  tagline: "Your Journey, Our Priority.",
  logo: site.logo,
  address: "22 St, Al Aqrabiyah, Al Khobar 34445, Saudi Arabia",
  website: "www.targettransportation.co",
  email: site.email,
  whatsapp: site.phone,
  phone: site.phone,
  taxNumber: "",
  crNumber: "",
  brandColor: "#0f172a",
  accentColor: "#dca54a",
  defaultCurrency: "SAR",
  defaultLanguage: "en",
  vatPercent: 0,
  validityDays: 7,
  minMarginPercent: 15,
  autoDraft: true,
  inclusions: ["Private door-to-door transfer", "Professional driver", "Fuel", "No sharing with other passengers"],
  exclusions: [],
  terms: [
    "Booking is subject to vehicle availability and confirmation.",
    "This quotation is valid until the date stated above.",
    "Changes to the journey are subject to approval and may change the price.",
  ],
  inclusionsAr: ["توصيل خاص من الباب إلى الباب", "سائق محترف", "الوقود", "بدون مشاركة مع ركاب آخرين"],
  exclusionsAr: [],
  termsAr: [
    "الحجز خاضع لتوفر السيارة والتأكيد.",
    "هذا العرض صالح حتى التاريخ المذكور أعلاه.",
    "أي تغيير في الرحلة يخضع للموافقة وقد يغير السعر.",
  ],
  paymentTerms: "",
  footerNote: "Thank you for your trust.",
  signature: "",
  stamp: "",
  signatoryName: "",
  signatoryTitle: "",
  invoiceDueDays: 7,
  bankDetails: "",
};

export async function getSettings(): Promise<CompanySettings> {
  const { data } = await adminDb().from("company_settings").select("data").eq("id", 1).maybeSingle();
  return { ...defaultSettings, ...((data?.data as Partial<CompanySettings>) ?? {}) };
}

// ───────────── Audit log ─────────────

export async function audit(actor: string | null, action: string, entity: string, entityId: string | null, details?: unknown) {
  const { error } = await adminDb()
    .from("audit_logs")
    .insert({ actor, action, entity, entity_id: entityId, details: details ?? null });
  if (error) console.error("audit log failed:", error.message);
}

// ───────────── Customers ─────────────

export type Customer = {
  id: string;
  code: string | null;
  created_at: string;
  updated_at: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  phone_digits: string | null;
  alt_phone: string | null;
  type: "individual" | "corporate" | "agency" | "hotel";
  nationality: string | null;
  billing_address: string | null;
  tags: string[];
  vip: boolean;
  blocked: boolean;
  blocked_reason: string | null;
  preferred_currency: string | null;
  notes: string | null;
};

export const customerTypes = { individual: "Individual", corporate: "Corporate", agency: "Travel agency", hotel: "Hotel" } as const;

/** Existing customer with the same phone (digits) or, failing that, the same email. */
export async function findCustomer(phone?: string | null, email?: string | null): Promise<Customer | null> {
  const db = adminDb();
  const digits = phoneDigits(phone);
  if (digits.length >= 7) {
    const { data } = await db.from("customers").select("*").eq("phone_digits", digits).maybeSingle();
    if (data) return data as Customer;
  }
  const mail = String(email ?? "").trim().toLowerCase();
  if (mail) {
    const { data } = await db.from("customers").select("*").ilike("email", mail).order("created_at").limit(1);
    if (data?.[0]) return data[0] as Customer;
  }
  return null;
}

/** Finds the customer by phone or email, or creates one. Fills in missing name/email on a match. */
export async function findOrCreateCustomer(input: { name?: string; phone?: string; email?: string }): Promise<Customer | null> {
  const db = adminDb();
  const existing = await findCustomer(input.phone, input.email);
  if (existing) {
    const patch: Partial<Customer> = {};
    if (!existing.name && input.name) patch.name = input.name;
    if (!existing.email && input.email) patch.email = input.email.toLowerCase();
    if (!existing.phone && input.phone) Object.assign(patch, { phone: input.phone, phone_digits: phoneDigits(input.phone) || null });
    if (Object.keys(patch).length) await db.from("customers").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", existing.id);
    return { ...existing, ...patch };
  }
  if (!input.phone && !input.email) return null;
  const code = await nextNumber("CU");
  const { data, error } = await db
    .from("customers")
    .insert({
      code,
      name: input.name ?? "",
      phone: input.phone || null,
      phone_digits: phoneDigits(input.phone) || null,
      email: input.email?.toLowerCase() || null,
    })
    .select("*")
    .single();
  if (error) {
    // Two requests at once: the unique phone index won, read the winner.
    const again = await findCustomer(input.phone, input.email);
    if (again) return again;
    console.error("customer insert failed:", error.message);
    return null;
  }
  return data as Customer;
}

/** QT-2026-00001, CU-2026-00001, BK-2026-00001 … from the database counter. */
export async function nextNumber(prefix: "QT" | "CU" | "BK" | "INV" | "RCT" | "RFD"): Promise<string> {
  const { data, error } = await adminDb().rpc("next_doc_number", { p_prefix: prefix });
  if (error || !data) throw new Error("Could not create a document number. Did you run supabase/tbms.sql? " + (error?.message ?? ""));
  return data as string;
}

/** Quotations past their validity date that the customer never answered become "expired". */
export async function expireOldQuotes(): Promise<void> {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  const { data } = await adminDb()
    .from("quotations")
    .update({ status: "expired", updated_at: new Date().toISOString() })
    .lt("valid_until", today)
    .in("status", ["approved", "sent", "viewed"])
    .select("id");
  for (const r of data ?? []) await audit("system", "quotation.status.expired", "quotation", r.id);
}
