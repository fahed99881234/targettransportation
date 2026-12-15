// Website booking request → draft quotation, automatically.
// The draft is never sent to the customer by itself: staff check it, approve and send.
import "server-only";
import { newQuoteInput } from "@/app/admin/quotations/load";
import { borderPoints, currencies, emptyOption, uid, type Currency, type VehicleOption } from "./quote";
import { matchRates, norm, type RateCard } from "./rates";
import { adminDb } from "./supabase";
import { audit, getSettings, nextNumber } from "./tbms";

type Fleet = { id: string; name: string; category: string; model_year: string | null; image: string | null; passengers: number; large_bags: number; small_bags: number; features: string[]; description: string | null };

/** Country and border crossing guessed from a place typed on the website. */
const countryHints: { country: string; words: string[]; border: string }[] = [
  { country: "Bahrain", words: ["bahrain", "manama", "muharraq", "البحرين", "المنامه"], border: borderPoints[0] },
  { country: "Qatar", words: ["qatar", "doha", "قطر", "الدوحه"], border: borderPoints[1] },
  { country: "Kuwait", words: ["kuwait", "الكويت"], border: borderPoints[2] },
  { country: "United Arab Emirates", words: ["uae", "dubai", "abu dhabi", "sharjah", "emirates", "دبي", "ابوظبي", "الامارات"], border: borderPoints[4] },
  { country: "Oman", words: ["oman", "muscat", "عمان", "مسقط"], border: borderPoints[5] },
  { country: "Jordan", words: ["jordan", "amman", "الاردن"], border: borderPoints[6] },
];

/** Which GCC country a typed place is in (Saudi places return undefined). */
export function countryOf(place: string) {
  const t = norm(place);
  return countryHints.find((c) => c.words.some((w) => t.includes(norm(w))));
}

function fleetFor(fleet: Fleet[], rate: RateCard | null, formVehicle: string): Fleet | undefined {
  if (rate?.vehicle_id) {
    const v = fleet.find((f) => f.id === rate.vehicle_id);
    if (v) return v;
  }
  const want = norm(rate?.vehicle_label || formVehicle);
  if (want.trim().length < 2) return undefined;
  return fleet.find((f) => norm(f.name) === want) ?? fleet.find((f) => norm(f.name).includes(want) || norm(f.category) === want);
}

function optionFrom(v: Fleet | undefined, label: string, amount: number, cost: number, lineLabel: string): VehicleOption {
  const o = emptyOption(v?.category || label || "Standard");
  o.vehicleId = v?.id ?? null;
  o.vehicleName = v ? [v.name, v.model_year].filter(Boolean).join(" ") : label;
  o.category = v?.category ?? "";
  o.image = v?.image ?? "";
  if (v) {
    o.passengers = v.passengers;
    o.largeBags = v.large_bags;
    o.smallBags = v.small_bags;
    o.features = v.features;
    o.description = v.description ?? "";
  }
  o.lines = [{ id: uid(), kind: "base", label: lineLabel, amount }];
  o.internalCost = cost;
  return o;
}

export type AutoQuote = { id: string; number: string; priced: boolean };

/** Creates a draft quotation from a website booking request. Returns null if disabled or impossible. */
export async function draftQuoteFromRequest(bookingId: string): Promise<AutoQuote | null> {
  const db = adminDb();
  const settings = await getSettings();
  if (!settings.autoDraft) return null;

  const { data: req } = await db.from("bookings").select("*").eq("id", bookingId).maybeSingle();
  if (!req || req.quotation_id) return null;
  const [{ data: customer }, { data: fleetRows }, { data: rateRows }] = await Promise.all([
    req.customer_id ? db.from("customers").select("id, name, company, email, phone, type").eq("id", req.customer_id).maybeSingle() : Promise.resolve({ data: null }),
    db.from("vehicles").select("id, name, category, model_year, image, passengers, large_bags, small_bags, features, description").eq("active", true).order("sort_order"),
    db.from("rate_cards").select("*").eq("active", true),
  ]);
  const fleet = (fleetRows ?? []) as Fleet[];
  const input = newQuoteInput(settings, req, customer);
  input.internalNotes = "";

  // Countries and cross-border details from the place names.
  const fromC = countryOf(req.pickup);
  const toC = countryOf(req.dropoff);
  if (fromC) input.journey.pickupCountry = fromC.country;
  if (toC) input.journey.destCountry = toC.country;
  if (input.journey.pickupCountry !== input.journey.destCountry) {
    input.crossBorder.enabled = true;
    input.crossBorder.borderPoint = (toC ?? fromC)?.border ?? "";
    input.crossBorder.arrangement = "same";
    input.journeyType = "International Transfer";
  } else {
    input.journeyType = /airport|مطار/i.test(`${req.pickup} ${req.dropoff}`) ? "Airport Transfer" : "Intercity Transfer";
  }

  const formVehicle = /not sure/i.test(req.vehicle ?? "") ? "" : (req.vehicle ?? "");
  const matches = matchRates((rateRows ?? []) as RateCard[], { from: req.pickup, to: req.dropoff, vehicle: formVehicle }).slice(0, 3);
  const lineLabel = `Private transfer ${req.pickup} to ${req.dropoff}`.slice(0, 120);
  const notes: string[] = [`Created automatically from the website request of ${new Date(req.created_at).toLocaleString("en-GB", { timeZone: "Asia/Riyadh" })}.`];

  if (matches.length) {
    const cur = matches[0].rate.currency as Currency;
    if ((currencies as readonly string[]).includes(cur)) input.currency = cur;
    input.options = matches
      .filter((m) => m.rate.currency === matches[0].rate.currency)
      .map((m) => optionFrom(fleetFor(fleet, m.rate, formVehicle), m.rate.vehicle_label, Number(m.rate.price_minor), Number(m.rate.cost_minor), lineLabel));
    const want = norm(formVehicle);
    const rec = input.options.find((o) => want.trim() && norm(o.vehicleName).includes(want.trim())) ?? input.options[0];
    rec.recommended = true;
    notes.push(`Price taken from the rate list (${matches.length} option${matches.length > 1 ? "s" : ""}). Check it before sending.`);
  } else {
    const o = optionFrom(fleetFor(fleet, null, formVehicle), formVehicle, 0, 0, lineLabel);
    o.recommended = true;
    input.options = [o];
    notes.push("No price for this route in the rate list: add the price before sending.");
  }
  input.internalNotes = notes.join("\n");

  const number = await nextNumber("QT");
  const { data, error } = await db
    .from("quotations")
    .insert({
      number,
      status: "draft",
      created_by: "website",
      customer_id: customer?.id ?? null,
      booking_request_id: bookingId,
      language: input.language,
      currency: input.currency,
      valid_until: input.validUntil || null,
      trip_type: input.tripType,
      journey_type: input.journeyType || null,
      journey: input.journey,
      cross_border: input.crossBorder,
      options: input.options,
      vat_percent: input.vatPercent,
      inclusions: input.inclusions,
      exclusions: input.exclusions,
      terms: input.terms,
      customer_notes: null,
      internal_notes: input.internalNotes,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await db.from("bookings").update({ quotation_id: data.id }).eq("id", bookingId);
  await audit("website", "quotation.auto_draft", "quotation", data.id, { number, priced: matches.length > 0 });
  return { id: data.id, number, priced: matches.length > 0 };
}
