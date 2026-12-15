"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { sendQuotationEmail } from "@/lib/email";
import {
  currencies,
  emptyCrossBorder,
  emptyJourney,
  headlineOption,
  lineKinds,
  optionTotals,
  phoneDigits,
  quoteStatuses,
  routeText,
  toMinor,
  tripTypes,
  vehicleArrangements,
  type CrossBorder,
  type Currency,
  type FareLine,
  type Journey,
  type QuoteInput,
  type QuoteStatus,
  type QuotationRow,
  type VehicleOption,
} from "@/lib/quote";
import { matchRates, type RateCard } from "@/lib/rates";
import { site } from "@/lib/site";
import { adminDb } from "@/lib/supabase";
import { audit, customerTypes, defaultSettings, findCustomer, findOrCreateCustomer, getSettings, nextNumber, type CompanySettings } from "@/lib/tbms";

export type ActionResult = { ok: true; id?: string; message?: string } | { ok: false; error: string };

const s = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const n = (v: unknown, min = 0, max = 1e12) => {
  const x = Math.round(Number(v));
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : min;
};
const list = (v: unknown, max = 30, len = 300) =>
  (Array.isArray(v) ? v : []).map((x) => s(x, len)).filter(Boolean).slice(0, max);
/** Image URL (https or site path) or a drawn PNG data URL up to ~150 KB. */
const image = (v: unknown) => {
  const x = typeof v === "string" ? v.trim() : "";
  if (/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 200_000) return x;
  if (/^(https:\/\/|\/)[^\s"<>]{1,500}$/.test(x)) return x;
  return "";
};
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

// ───────────── Sanitising the builder input ─────────────

function cleanJourney(j: Partial<Journey> | undefined): Journey {
  const e = emptyJourney();
  return {
    pickupCountry: s(j?.pickupCountry, 80) || e.pickupCountry,
    pickupCity: s(j?.pickupCity, 120),
    pickupAddress: s(j?.pickupAddress, 300),
    destCountry: s(j?.destCountry, 80) || e.destCountry,
    destCity: s(j?.destCity, 120),
    destAddress: s(j?.destAddress, 300),
    pickupDate: date(j?.pickupDate),
    pickupTime: /^\d{2}:\d{2}$/.test(String(j?.pickupTime)) ? String(j?.pickupTime) : "",
    returnDate: date(j?.returnDate),
    returnTime: /^\d{2}:\d{2}$/.test(String(j?.returnTime)) ? String(j?.returnTime) : "",
    stops: list(j?.stops, 10, 200),
    passengers: n(j?.passengers, 0, 500),
    luggage: n(j?.luggage, 0, 500),
    flightNumber: s(j?.flightNumber, 30),
    flightArrival: s(j?.flightArrival, 60),
    childSeats: s(j?.childSeats, 120),
    specialRequests: s(j?.specialRequests, 2000),
  };
}

function cleanCrossBorder(c: Partial<CrossBorder> | undefined): CrossBorder {
  const e = emptyCrossBorder();
  if (!c?.enabled) return { ...e, enabled: false };
  return {
    enabled: true,
    borderPoint: s(c.borderPoint, 120),
    arrangement: c.arrangement && c.arrangement in vehicleArrangements ? c.arrangement : "",
    meetingPoint: s(c.meetingPoint, 200),
    documents: list(c.documents, 15, 200),
    estimatedDuration: s(c.estimatedDuration, 80),
    borderCharges: c.borderCharges === "included" || c.borderCharges === "excluded" ? c.borderCharges : "",
    disclaimer: c.disclaimer !== false,
  };
}

function cleanLine(l: Partial<FareLine>): FareLine | null {
  const kind = l.kind && l.kind in lineKinds ? l.kind : "adjustment";
  const percent = Number(l.percent) > 0 ? Math.min(100, Number(Number(l.percent).toFixed(2))) : undefined;
  const amount = percent ? 0 : n(l.amount);
  const qty = n(l.qty, 1, 100);
  if (!percent && !amount && kind !== "base") return null;
  return { id: s(l.id, 40) || crypto.randomUUID(), kind, label: s(l.label, 120) || lineKinds[kind], amount, qty: qty > 1 ? qty : undefined, percent };
}

function cleanOption(o: Partial<VehicleOption>): VehicleOption {
  return {
    id: s(o.id, 40) || crypto.randomUUID(),
    vehicleId: s(o.vehicleId, 40) || null,
    title: s(o.title, 60) || "Option",
    vehicleName: s(o.vehicleName, 120),
    category: s(o.category, 60),
    image: s(o.image, 500),
    passengers: n(o.passengers, 0, 100),
    largeBags: n(o.largeBags, 0, 100),
    smallBags: n(o.smallBags, 0, 100),
    features: list(o.features, 15, 60),
    description: s(o.description, 1000),
    inclusions: list(o.inclusions, 20, 200),
    lines: (Array.isArray(o.lines) ? o.lines : []).map(cleanLine).filter((x): x is FareLine => !!x).slice(0, 40),
    recommended: !!o.recommended,
    showInPdf: o.showInPdf !== false,
    internalCost: n(o.internalCost),
    internalNotes: s(o.internalNotes, 2000),
  };
}

function quoteRow(q: QuoteInput) {
  const currency: Currency = (currencies as readonly string[]).includes(q.currency) ? q.currency : "SAR";
  const options = (Array.isArray(q.options) ? q.options : []).slice(0, 6).map(cleanOption);
  // Only one recommended option.
  let rec = false;
  for (const o of options) {
    if (o.recommended && !rec) rec = true;
    else o.recommended = false;
  }
  return {
    language: q.language === "ar" ? "ar" : "en",
    currency,
    valid_until: date(q.validUntil) || null,
    trip_type: q.tripType in tripTypes ? q.tripType : "one_way",
    journey_type: s(q.journeyType, 60) || null,
    journey: cleanJourney(q.journey),
    cross_border: cleanCrossBorder(q.crossBorder),
    options,
    vat_percent: Math.min(100, Math.max(0, Number(Number(q.vatPercent || 0).toFixed(2)))),
    inclusions: list(q.inclusions),
    exclusions: list(q.exclusions),
    terms: list(q.terms, 30, 600),
    customer_notes: s(q.customerNotes, 3000) || null,
    internal_notes: s(q.internalNotes, 3000) || null,
  };
}

/** Fields compared to decide whether a sent quotation changed (→ new revision). */
const contentKeys = [
  "language",
  "currency",
  "valid_until",
  "trip_type",
  "journey_type",
  "journey",
  "cross_border",
  "options",
  "vat_percent",
  "inclusions",
  "exclusions",
  "terms",
  "customer_notes",
] as const;

function customerFacing(row: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const k of contentKeys) out[k] = row[k];
  // internal fields of options don't make a new customer revision
  out.options = ((row.options as VehicleOption[]) ?? []).map((o) => {
    const c: Partial<VehicleOption> = { ...o };
    delete c.internalCost;
    delete c.internalNotes;
    return c;
  });
  return JSON.stringify(out);
}

async function resolveCustomer(c: QuoteInput["customer"], actor: string): Promise<{ id: string | null; error?: string }> {
  const db = adminDb();
  const name = s(c?.name, 120);
  const phone = s(c?.phone, 40);
  const email = s(c?.email, 200).toLowerCase();
  if (!name) return { id: null, error: "Customer name is required." };
  if (!phone && !email) return { id: null, error: "Add the customer's WhatsApp number or email." };
  if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) return { id: null, error: "WhatsApp number looks wrong. Use the country code, e.g. +966 50 123 4567." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { id: null, error: "Email address looks wrong." };
  const type = c?.type && c.type in customerTypes ? c.type : "individual";
  const company = s(c?.company, 120) || null;

  if (c?.id) {
    // Editing the linked customer: refuse a phone that already belongs to someone else.
    const other = phone ? await findCustomer(phone, null) : null;
    if (other && other.id !== c.id) return { id: null, error: `This WhatsApp number already belongs to customer ${other.code ?? ""} ${other.name}. Pick that customer instead.` };
    await db
      .from("customers")
      .update({ name, phone: phone || null, phone_digits: phoneDigits(phone) || null, email: email || null, type, company, updated_at: new Date().toISOString() })
      .eq("id", c.id);
    return { id: c.id };
  }
  const found = await findOrCreateCustomer({ name, phone, email });
  if (!found) return { id: null, error: "Could not save the customer." };
  if (company || type !== "individual") await db.from("customers").update({ company, type }).eq("id", found.id);
  await audit(actor, "customer.link", "customer", found.id, { name });
  return { id: found.id };
}

// ───────────── Quotations ─────────────

export async function saveQuotation(id: string | null, input: QuoteInput): Promise<ActionResult> {
  const actor = await requireAdmin("quotations");
  const db = adminDb();
  const row = quoteRow(input);
  if (!row.options.length) return { ok: false, error: "Add at least one vehicle option." };
  if (!row.journey.pickupCity && !row.journey.pickupAddress) return { ok: false, error: "Add the pickup city or address." };
  if (!row.journey.destCity && !row.journey.destAddress) return { ok: false, error: "Add the destination city or address." };

  const cust = await resolveCustomer(input.customer, actor);
  if (cust.error) return { ok: false, error: cust.error };

  if (!id) {
    let number: string;
    try {
      number = await nextNumber("QT");
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
    const { data, error } = await db
      .from("quotations")
      .insert({ ...row, number, customer_id: cust.id, created_by: actor, booking_request_id: input.bookingRequestId || null })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.message };
    await audit(actor, "quotation.create", "quotation", data.id, { number });
    revalidatePath("/admin/quotations/");
    return { ok: true, id: data.id, message: `Quotation ${number} created.` };
  }

  const { data: old, error: readErr } = await db.from("quotations").select("*").eq("id", id).single();
  if (readErr || !old) return { ok: false, error: "Quotation not found." };
  const prev = old as QuotationRow;
  if (prev.status === "converted") return { ok: false, error: "This quotation is already a booking. Duplicate it to make changes." };

  const update: Record<string, unknown> = { ...row, customer_id: cust.id, updated_at: new Date().toISOString() };
  let message = "Saved.";
  // A quotation the customer may have seen keeps every earlier version.
  const wasShared = !!prev.sent_at || ["sent", "viewed", "accepted", "rejected"].includes(prev.status);
  if (wasShared && customerFacing(prev as unknown as Record<string, unknown>) !== customerFacing(row)) {
    const { error: revErr } = await db
      .from("quotation_revisions")
      .insert({ quotation_id: id, revision: prev.revision, created_by: actor, snapshot: prev });
    if (revErr && !revErr.message.includes("duplicate")) return { ok: false, error: "Could not keep the previous revision: " + revErr.message };
    update.revision = prev.revision + 1;
    // A changed offer needs a new answer from the customer.
    if (["accepted", "rejected", "viewed"].includes(prev.status)) {
      Object.assign(update, { status: "approved", accepted_option: null, responded_at: null, response_note: null, viewed_at: null });
    }
    message = `Saved as revision ${prev.revision + 1}. Revision ${prev.revision} is kept in the history.`;
  }
  const { error } = await db.from("quotations").update(update).eq("id", id);
  if (error) return { ok: false, error: error.message };
  await audit(actor, "quotation.update", "quotation", id, { revision: update.revision ?? prev.revision });
  revalidatePath("/admin/quotations/");
  return { ok: true, id, message };
}

const transitions: Partial<Record<QuoteStatus, QuoteStatus[]>> = {
  draft: ["pending_approval", "approved", "cancelled"],
  pending_approval: ["approved", "draft", "cancelled"],
  approved: ["sent", "draft", "cancelled"],
  sent: ["accepted", "rejected", "expired", "cancelled", "approved"],
  viewed: ["accepted", "rejected", "expired", "cancelled"],
  accepted: ["rejected", "cancelled"],
  rejected: ["approved", "cancelled"],
  expired: ["approved", "cancelled"],
  cancelled: ["draft"],
};

export async function setQuotationStatus(id: string, status: QuoteStatus, acceptedOption?: string): Promise<ActionResult> {
  const actor = await requireAdmin("quotations");
  if (!quoteStatuses.includes(status)) return { ok: false, error: "Unknown status." };
  const db = adminDb();
  const { data } = await db.from("quotations").select("status, options").eq("id", id).single();
  if (!data) return { ok: false, error: "Quotation not found." };
  if (!(transitions[data.status as QuoteStatus] ?? []).includes(status)) {
    return { ok: false, error: `A quotation that is "${data.status}" cannot be set to "${status}".` };
  }
  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
  if (status === "sent") patch.sent_at = new Date().toISOString();
  if (status === "accepted" || status === "rejected") {
    patch.responded_at = new Date().toISOString();
    if (status === "accepted") {
      const opts = (data.options as VehicleOption[]) ?? [];
      patch.accepted_option = acceptedOption && opts.some((o) => o.id === acceptedOption) ? acceptedOption : headlineOption({ options: opts, accepted_option: null })?.id ?? null;
    }
  }
  const { error } = await db.from("quotations").update(patch).eq("id", id);
  if (error) return { ok: false, error: error.message };
  await audit(actor, `quotation.status.${status}`, "quotation", id);
  revalidatePath("/admin/quotations/");
  return { ok: true, id };
}

/** Marks the quotation sent (after the staff member shared it on WhatsApp). */
export async function markQuotationSent(id: string, channel: "whatsapp" | "link"): Promise<ActionResult> {
  const actor = await requireAdmin("quotations");
  const db = adminDb();
  const { data } = await db.from("quotations").select("status, sent_at").eq("id", id).single();
  if (!data) return { ok: false, error: "Quotation not found." };
  const patch: Record<string, unknown> = { sent_at: new Date().toISOString() };
  if (["draft", "approved", "pending_approval"].includes(data.status)) patch.status = "sent";
  await db.from("quotations").update(patch).eq("id", id);
  await audit(actor, `quotation.send.${channel}`, "quotation", id);
  revalidatePath("/admin/quotations/");
  return { ok: true, id };
}

export async function emailQuotation(id: string): Promise<ActionResult> {
  const actor = await requireAdmin("quotations");
  const db = adminDb();
  const { data } = await db.from("quotations").select("*, customers(name, email)").eq("id", id).single();
  if (!data) return { ok: false, error: "Quotation not found." };
  const q = data as QuotationRow & { customers: { name: string; email: string | null } | null };
  const to = q.customers?.email;
  if (!to) return { ok: false, error: "This customer has no email address." };
  if (q.status === "draft" || q.status === "pending_approval") return { ok: false, error: "Approve the quotation before sending it." };
  const settings = await getSettings();
  const res = await sendQuotationEmail({
    to,
    customerName: q.customers?.name ?? "",
    number: q.number,
    route: routeText(q.journey),
    link: `${site.url}/q/${q.public_token}/`,
    validUntil: q.valid_until,
    company: settings.displayName,
    whatsapp: settings.whatsapp,
    language: q.language,
  });
  if (!res.sent) return { ok: false, error: "Email not sent: " + (res.error ?? "unknown error") };
  const patch: Record<string, unknown> = { sent_at: new Date().toISOString() };
  if (["approved"].includes(q.status)) patch.status = "sent";
  await db.from("quotations").update(patch).eq("id", id);
  await audit(actor, "quotation.send.email", "quotation", id, { to });
  revalidatePath("/admin/quotations/");
  return { ok: true, id, message: `Emailed to ${to}.` };
}

export async function duplicateQuotation(id: string) {
  const actor = await requireAdmin("quotations");
  const db = adminDb();
  const { data } = await db.from("quotations").select("*").eq("id", id).single();
  if (!data) redirect("/admin/quotations/");
  const q = data as QuotationRow;
  const number = await nextNumber("QT");
  const settings = await getSettings();
  const { data: copy, error } = await db
    .from("quotations")
    .insert({
      number,
      customer_id: q.customer_id,
      created_by: actor,
      language: q.language,
      currency: q.currency,
      valid_until: addDaysIso(settings.validityDays),
      trip_type: q.trip_type,
      journey_type: q.journey_type,
      journey: q.journey,
      cross_border: q.cross_border,
      options: q.options,
      vat_percent: q.vat_percent,
      inclusions: q.inclusions,
      exclusions: q.exclusions,
      terms: q.terms,
      customer_notes: q.customer_notes,
      internal_notes: q.internal_notes,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await audit(actor, "quotation.duplicate", "quotation", copy.id, { from: q.number });
  redirect(`/admin/quotations/${copy.id}/`);
}

function addDaysIso(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
}

export async function deleteQuotation(id: string) {
  const actor = await requireAdmin("quotations");
  const db = adminDb();
  const { data } = await db.from("quotations").select("number, status, sent_at").eq("id", id).single();
  if (data && data.status === "draft" && !data.sent_at) {
    await db.from("quotations").delete().eq("id", id);
    await audit(actor, "quotation.delete", "quotation", id, { number: data.number });
  }
  redirect("/admin/quotations/");
}

/** Accepted quotation → confirmed booking (one booking per quotation). */
export async function convertToBooking(id: string): Promise<ActionResult> {
  const actor = await requireAdmin("quotations");
  const db = adminDb();
  const { data } = await db.from("quotations").select("*, customers(name, phone, email)").eq("id", id).single();
  if (!data) return { ok: false, error: "Quotation not found." };
  const q = data as QuotationRow & { customers: { name: string; phone: string | null; email: string | null } | null };
  if (q.booking_id) return { ok: true, id: q.booking_id, message: "Already converted." };
  if (q.status !== "accepted") return { ok: false, error: "Only an accepted quotation can become a booking." };
  const opt = headlineOption(q);
  if (!opt) return { ok: false, error: "No vehicle option to book." };
  const t = optionTotals(opt, Number(q.vat_percent));
  const j = q.journey;

  // Claim the quotation first so two clicks cannot create two bookings.
  const { data: claimed } = await db
    .from("quotations")
    .update({ status: "converted", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "accepted")
    .select("id");
  if (!claimed?.length) return { ok: false, error: "This quotation was just converted by someone else." };

  const { data: booking, error } = await db
    .from("bookings")
    .insert({
      name: q.customers?.name ?? null,
      phone: q.customers?.phone ?? "-",
      email: q.customers?.email ?? null,
      pickup: [j.pickupAddress, j.pickupCity, j.pickupCountry].filter(Boolean).join(", "),
      dropoff: [j.destAddress, j.destCity, j.destCountry].filter(Boolean).join(", "),
      travel_date: j.pickupDate || null,
      travel_time: j.pickupTime || null,
      passengers: String(j.passengers || ""),
      vehicle: [opt.vehicleName, opt.category].filter(Boolean).join(" · ") || opt.title,
      notes: [j.specialRequests, j.flightNumber && `Flight ${j.flightNumber}`].filter(Boolean).join(" · ") || null,
      source_page: `Quotation ${q.number}`,
      status: "confirmed",
      admin_notes: q.internal_notes,
      customer_id: q.customer_id,
      quotation_id: q.id,
      amount_minor: t.total,
      currency: q.currency,
    })
    .select("id")
    .single();
  if (error) {
    await db.from("quotations").update({ status: "accepted" }).eq("id", id);
    return { ok: false, error: "Booking not created: " + error.message };
  }
  await db.from("quotations").update({ booking_id: booking.id }).eq("id", id);
  await audit(actor, "quotation.convert", "quotation", id, { booking: booking.id });
  revalidatePath("/admin/quotations/");
  revalidatePath("/admin/bookings/");
  return { ok: true, id: booking.id, message: "Booking created." };
}

// ───────────── Customers ─────────────

export async function saveCustomer(form: FormData) {
  const actor = await requireAdmin("customers");
  const db = adminDb();
  const id = s(form.get("id"), 40) || null;
  const phone = s(form.get("phone"), 40);
  const email = s(form.get("email"), 200).toLowerCase();
  const row = {
    name: s(form.get("name"), 120),
    company: s(form.get("company"), 120) || null,
    email: email || null,
    phone: phone || null,
    phone_digits: phoneDigits(phone) || null,
    alt_phone: s(form.get("alt_phone"), 40) || null,
    type: (s(form.get("type"), 20) in customerTypes ? s(form.get("type"), 20) : "individual") as string,
    nationality: s(form.get("nationality"), 60) || null,
    billing_address: s(form.get("billing_address"), 500) || null,
    tags: s(form.get("tags"), 300).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 15),
    vip: form.get("vip") === "on",
    blocked: form.get("blocked") === "on",
    blocked_reason: s(form.get("blocked_reason"), 300) || null,
    preferred_currency: s(form.get("preferred_currency"), 3) || null,
    notes: s(form.get("notes"), 3000) || null,
    updated_at: new Date().toISOString(),
  };
  const back = (msg: string) => redirect(`/admin/customers/${id ?? "new"}/?error=${encodeURIComponent(msg)}`);
  if (!row.name) back("Name is required.");
  if (!phone && !email) back("Add a WhatsApp number or an email.");
  const dupe = await findCustomer(phone || null, email || null);
  if (dupe && dupe.id !== id && (phone ? dupe.phone_digits === phoneDigits(phone) : true)) {
    redirect(`/admin/customers/${dupe.id}/?error=${encodeURIComponent("A customer with this WhatsApp number or email already exists. Showing that profile.")}`);
  }
  let saved = id;
  if (id) {
    const { error } = await db.from("customers").update(row).eq("id", id);
    if (error) back(error.message);
  } else {
    const code = await nextNumber("CU");
    const { data, error } = await db.from("customers").insert({ ...row, code }).select("id").single();
    if (error) back(error.message);
    saved = data!.id;
  }
  await audit(actor, id ? "customer.update" : "customer.create", "customer", saved);
  revalidatePath("/admin/customers/");
  redirect(`/admin/customers/${saved}/?saved=1`);
}

export async function deleteCustomer(form: FormData) {
  const actor = await requireAdmin("customers");
  const id = s(form.get("id"), 40);
  const db = adminDb();
  const { count } = await db.from("quotations").select("id", { count: "exact", head: true }).eq("customer_id", id);
  if (count) redirect(`/admin/customers/${id}/?error=${encodeURIComponent("This customer has quotations, so the profile is kept. Mark them as blocked instead if needed.")}`);
  await db.from("customers").delete().eq("id", id);
  await audit(actor, "customer.delete", "customer", id);
  redirect("/admin/customers/");
}

// ───────────── Vehicles ─────────────

export async function saveVehicle(form: FormData) {
  const actor = await requireAdmin("vehicles");
  const db = adminDb();
  const id = s(form.get("id"), 40) || null;
  const row = {
    name: s(form.get("name"), 120),
    category: s(form.get("category"), 60) || "SUV",
    model_year: s(form.get("model_year"), 20) || null,
    image: s(form.get("image"), 500) || null,
    passengers: n(form.get("passengers"), 0, 100),
    large_bags: n(form.get("large_bags"), 0, 100),
    small_bags: n(form.get("small_bags"), 0, 100),
    features: form.getAll("features").map((f) => s(f, 60)).filter(Boolean),
    description: s(form.get("description"), 1000) || null,
    internal_notes: s(form.get("internal_notes"), 2000) || null,
    plate: s(form.get("plate"), 30) || null,
    active: form.get("active") === "on",
    sort_order: n(form.get("sort_order"), 0, 10000),
  };
  if (!row.name) redirect(`/admin/vehicles/${id ?? "new"}/?error=${encodeURIComponent("Vehicle name is required.")}`);
  const res = id ? await db.from("vehicles").update(row).eq("id", id).select("id").single() : await db.from("vehicles").insert(row).select("id").single();
  if (res.error) redirect(`/admin/vehicles/${id ?? "new"}/?error=${encodeURIComponent(res.error.message)}`);
  await audit(actor, id ? "vehicle.update" : "vehicle.create", "vehicle", res.data!.id, { name: row.name });
  revalidatePath("/admin/vehicles/");
  redirect("/admin/vehicles/?saved=1");
}

export async function deleteVehicle(form: FormData) {
  const actor = await requireAdmin("vehicles");
  const id = s(form.get("id"), 40);
  await adminDb().from("vehicles").delete().eq("id", id);
  await audit(actor, "vehicle.delete", "vehicle", id);
  revalidatePath("/admin/vehicles/");
  redirect("/admin/vehicles/");
}

// ───────────── Settings ─────────────

export async function saveSettings(form: FormData) {
  const actor = await requireAdmin("settings");
  const lines = (k: string) => s(form.get(k), 5000).split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30);
  const color = (k: string, d: string) => (/^#[0-9a-f]{6}$/i.test(s(form.get(k), 7)) ? s(form.get(k), 7) : d);
  const cur = s(form.get("defaultCurrency"), 3) as Currency;
  const data: CompanySettings = {
    displayName: s(form.get("displayName"), 120) || defaultSettings.displayName,
    legalName: s(form.get("legalName"), 160),
    tagline: s(form.get("tagline"), 120),
    logo: s(form.get("logo"), 500) || defaultSettings.logo,
    address: s(form.get("address"), 300),
    website: s(form.get("website"), 120),
    email: s(form.get("email"), 120),
    whatsapp: s(form.get("whatsapp"), 40),
    phone: s(form.get("phone"), 40),
    taxNumber: s(form.get("taxNumber"), 40),
    crNumber: s(form.get("crNumber"), 40),
    brandColor: color("brandColor", defaultSettings.brandColor),
    accentColor: color("accentColor", defaultSettings.accentColor),
    defaultCurrency: (currencies as readonly string[]).includes(cur) ? cur : "SAR",
    defaultLanguage: form.get("defaultLanguage") === "ar" ? "ar" : "en",
    vatPercent: Math.min(100, Math.max(0, Number(form.get("vatPercent")) || 0)),
    validityDays: n(form.get("validityDays"), 1, 365),
    minMarginPercent: Math.min(100, Math.max(0, Number(form.get("minMarginPercent")) || 0)),
    autoDraft: form.get("autoDraft") === "on",
    inclusions: lines("inclusions"),
    exclusions: lines("exclusions"),
    terms: lines("terms"),
    inclusionsAr: lines("inclusionsAr"),
    exclusionsAr: lines("exclusionsAr"),
    termsAr: lines("termsAr"),
    paymentTerms: s(form.get("paymentTerms"), 1000),
    footerNote: s(form.get("footerNote"), 300),
    signature: image(form.get("signature")),
    stamp: image(form.get("stamp")),
    signatoryName: s(form.get("signatoryName"), 80),
    signatoryTitle: s(form.get("signatoryTitle"), 80),
    invoiceDueDays: n(form.get("invoiceDueDays"), 0, 365),
    bankDetails: s(form.get("bankDetails"), 600),
  };
  const { error } = await adminDb().from("company_settings").upsert({ id: 1, data, updated_at: new Date().toISOString() });
  if (error) redirect(`/admin/settings/?error=${encodeURIComponent(error.message + " — did you run supabase/tbms.sql?")}`);
  await audit(actor, "settings.update", "settings", "1");
  revalidatePath("/admin/", "layout");
  redirect("/admin/settings/?saved=1");
}


// ───────────── Lookups for the builder ─────────────

export type CustomerHit = { id: string; code: string | null; name: string; company: string | null; phone: string | null; email: string | null; type: string; blocked: boolean; vip: boolean; quotes: number };

/** Customers matching a name, phone digits, email or code (for the builder's search box). */
export async function searchCustomers(term: string): Promise<CustomerHit[]> {
  await requireAdmin("quotations");
  const t = s(term, 80).replace(/[%,()]/g, " ").trim();
  if (t.length < 2) return [];
  const digits = phoneDigits(t);
  const ors = [`name.ilike.%${t}%`, `email.ilike.%${t}%`, `code.ilike.%${t}%`, `company.ilike.%${t}%`];
  if (digits.length >= 4) ors.push(`phone_digits.like.%${digits}%`);
  const { data } = await adminDb()
    .from("customers")
    .select("id, code, name, company, phone, email, type, blocked, vip, quotations(count)")
    .or(ors.join(","))
    .order("updated_at", { ascending: false })
    .limit(8);
  return (data ?? []).map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    company: c.company,
    phone: c.phone,
    email: c.email,
    type: c.type,
    blocked: c.blocked,
    vip: c.vip,
    quotes: (c.quotations as unknown as { count: number }[])?.[0]?.count ?? 0,
  }));
}

// ───────────── Pricing (rate cards) ─────────────

export async function saveRate(form: FormData) {
  const actor = await requireAdmin("pricing");
  const db = adminDb();
  const id = s(form.get("id"), 40) || null;
  const cur = (currencies as readonly string[]).includes(s(form.get("currency"), 3)) ? (s(form.get("currency"), 3) as Currency) : "SAR";
  const vehicleId = s(form.get("vehicle_id"), 40) || null;
  let label = s(form.get("vehicle_label"), 80);
  if (!label && vehicleId) {
    const { data } = await db.from("vehicles").select("name").eq("id", vehicleId).maybeSingle();
    label = data?.name ?? "";
  }
  const row = {
    from_places: s(form.get("from_places"), 300),
    to_places: s(form.get("to_places"), 300),
    both_ways: form.get("both_ways") === "on",
    vehicle_id: vehicleId,
    vehicle_label: label,
    trip_type: form.get("trip_type") === "round_trip" ? "round_trip" : "one_way",
    currency: cur,
    price_minor: toMinor(s(form.get("price"), 20), cur),
    cost_minor: toMinor(s(form.get("cost"), 20) || "0", cur),
    notes: s(form.get("notes"), 500) || null,
    active: form.get("active") === "on",
    updated_at: new Date().toISOString(),
  };
  const back = (msg: string) => redirect(`/admin/pricing/${id ? id + "/" : ""}?error=${encodeURIComponent(msg)}`);
  if (!row.from_places || !row.to_places) back("Enter both the From and To places.");
  if (!row.vehicle_label) back("Choose a vehicle or type the vehicle name.");
  if (row.price_minor <= 0) back("Enter the price.");
  const res = id ? await db.from("rate_cards").update(row).eq("id", id).select("id").single() : await db.from("rate_cards").insert(row).select("id").single();
  if (res.error) back(res.error.message + (res.error.message.includes("rate_cards") ? " — run supabase/tbms.sql again." : ""));
  await audit(actor, id ? "rate.update" : "rate.create", "rate", res.data!.id, { from: row.from_places, to: row.to_places, vehicle: row.vehicle_label, price: row.price_minor });
  revalidatePath("/admin/pricing/");
  redirect("/admin/pricing/?saved=1");
}

export async function deleteRate(form: FormData) {
  const actor = await requireAdmin("pricing");
  const id = s(form.get("id"), 40);
  await adminDb().from("rate_cards").delete().eq("id", id);
  await audit(actor, "rate.delete", "rate", id);
  revalidatePath("/admin/pricing/");
  redirect("/admin/pricing/");
}

export type RateSuggestion = { label: string; vehicle: string; amount: number; cost: number; currency: string; note: string | null };

/** Builder: prices from the rate list for this route (and vehicle, if it matches one). */
export async function lookupRates(q: { from: string; to: string; tripType: string; vehicle: string; vehicleId: string | null }): Promise<RateSuggestion[]> {
  await requireAdmin("quotations");
  const { data } = await adminDb().from("rate_cards").select("*").eq("active", true);
  return matchRates((data ?? []) as RateCard[], {
    from: s(q.from, 300),
    to: s(q.to, 300),
    tripType: q.tripType === "round_trip" ? "round_trip" : "one_way",
    vehicle: s(q.vehicle, 120),
    vehicleId: q.vehicleId,
  }).map((m) => ({
    label: `${m.rate.from_places.split(",")[0]} → ${m.rate.to_places.split(",")[0]}`,
    vehicle: m.rate.vehicle_label,
    amount: Number(m.rate.price_minor),
    cost: Number(m.rate.cost_minor),
    currency: m.rate.currency,
    note: m.rate.notes,
  }));
}
