import "server-only";
import type { DocSettings } from "@/components/QuoteDocument";
import { addDays, emptyCrossBorder, emptyJourney, emptyOption, riyadhToday, type QuoteInput } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import type { CompanySettings } from "@/lib/tbms";
import type { CatalogVehicle } from "./QuoteBuilder";

export async function loadVehicles(): Promise<CatalogVehicle[]> {
  const { data } = await adminDb()
    .from("vehicles")
    .select("id, name, category, model_year, image, passengers, large_bags, small_bags, features, description")
    .eq("active", true)
    .order("sort_order")
    .order("name");
  return (data ?? []) as CatalogVehicle[];
}

export type BuilderSettings = DocSettings & { minMarginPercent: number; defaults: Record<"en" | "ar", { inclusions: string[]; exclusions: string[]; terms: string[] }> };

export function docSettings(s: CompanySettings): BuilderSettings {
  const { displayName, legalName, tagline, logo, address, website, email, whatsapp, phone, taxNumber, crNumber, brandColor, accentColor, paymentTerms, footerNote, minMarginPercent, signature, stamp, signatoryName, signatoryTitle } = s;
  return {
    displayName, legalName, tagline, logo, address, website, email, whatsapp, phone, taxNumber, crNumber, brandColor, accentColor, paymentTerms, footerNote, minMarginPercent, signature, stamp, signatoryName, signatoryTitle,
    bankDetails: s.bankDetails,
    defaults: { en: { inclusions: s.inclusions, exclusions: s.exclusions, terms: s.terms }, ar: { inclusions: s.inclusionsAr, exclusions: s.exclusionsAr, terms: s.termsAr } },
  };
}

/** A new quotation, optionally filled from a website booking request. */
export function newQuoteInput(s: CompanySettings, req?: Record<string, string | null> | null, customer?: { id: string; name: string; company: string | null; email: string | null; phone: string | null; type: string } | null): QuoteInput {
  const j = emptyJourney();
  const opt = emptyOption("Standard");
  opt.recommended = true;
  if (req) {
    j.pickupCity = req.pickup ?? "";
    j.destCity = req.dropoff ?? "";
    j.pickupDate = /^\d{4}-\d{2}-\d{2}$/.test(req.travel_date ?? "") ? req.travel_date! : "";
    j.pickupTime = /^\d{2}:\d{2}/.test(req.travel_time ?? "") ? req.travel_time!.slice(0, 5) : "";
    j.passengers = Number(String(req.passengers ?? "").replace(/\D/g, "")) || 1;
    j.specialRequests = req.notes ?? "";
    if (req.vehicle) opt.category = req.vehicle;
  }
  return {
    customer: customer
      ? { id: customer.id, name: customer.name, company: customer.company ?? "", email: customer.email ?? "", phone: customer.phone ?? "", type: (customer.type as QuoteInput["customer"]["type"]) ?? "individual" }
      : { id: null, name: req?.name ?? "", company: "", email: req?.email ?? "", phone: req?.phone ?? "", type: "individual" },
    language: s.defaultLanguage,
    currency: s.defaultCurrency,
    validUntil: addDays(riyadhToday(), s.validityDays),
    tripType: "one_way",
    journeyType: "",
    journey: j,
    crossBorder: emptyCrossBorder(),
    options: [opt],
    vatPercent: s.vatPercent,
    inclusions: s.defaultLanguage === "ar" ? s.inclusionsAr : s.inclusions,
    exclusions: s.defaultLanguage === "ar" ? s.exclusionsAr : s.exclusions,
    terms: s.defaultLanguage === "ar" ? s.termsAr : s.terms,
    customerNotes: "",
    internalNotes: "",
    bookingRequestId: (req?.id as string) ?? null,
  };
}
