// Quotation data model and price calculation. Pure code: no database, safe on client and server.
// Money is kept in minor units (1 SAR = 100 halalas) as integers, so totals never drift.

export const currencies = ["SAR", "BHD", "QAR", "KWD", "AED", "OMR", "USD"] as const;
export type Currency = (typeof currencies)[number];

/** Minor units per major unit. BHD, KWD and OMR have 3 decimals. */
export const currencyDecimals: Record<Currency, number> = { SAR: 2, BHD: 3, QAR: 2, KWD: 3, AED: 2, OMR: 3, USD: 2 };

export const quoteStatuses = [
  "draft",
  "pending_approval",
  "approved",
  "sent",
  "viewed",
  "accepted",
  "converted",
  "rejected",
  "expired",
  "cancelled",
] as const;
export type QuoteStatus = (typeof quoteStatuses)[number];

export const statusLabel: Record<QuoteStatus, string> = {
  draft: "Draft",
  pending_approval: "Pending approval",
  approved: "Approved",
  sent: "Sent",
  viewed: "Viewed",
  accepted: "Accepted",
  converted: "Converted to booking",
  rejected: "Rejected",
  expired: "Expired",
  cancelled: "Cancelled",
};

export const statusBadge: Record<QuoteStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  pending_approval: "bg-amber-100 text-amber-800",
  approved: "bg-sky-100 text-sky-800",
  sent: "bg-blue-100 text-blue-800",
  viewed: "bg-indigo-100 text-indigo-800",
  accepted: "bg-green-100 text-green-800",
  converted: "bg-emerald-600 text-white",
  rejected: "bg-red-100 text-red-700",
  expired: "bg-slate-200 text-slate-600",
  cancelled: "bg-slate-200 text-slate-600",
};

export const tripTypes = { one_way: "One way", round_trip: "Round trip", multi_city: "Multi-city" } as const;
export type TripType = keyof typeof tripTypes;

export const journeyTypes = [
  "Airport Transfer",
  "Intercity Transfer",
  "International Transfer",
  "Hotel Transfer",
  "Point-to-Point",
  "Hourly Chauffeur",
  "Full-Day Chauffeur",
  "Sightseeing / Tours",
  "Corporate Transportation",
  "Multi-Day Transportation",
] as const;

export const countries = ["Saudi Arabia", "Bahrain", "Qatar", "Kuwait", "United Arab Emirates", "Oman", "Jordan"] as const;

/** Fare line types. "discount" lines are subtracted. */
export const lineKinds = {
  base: "Base fare",
  return: "Return fare",
  upgrade: "Vehicle upgrade",
  stop: "Extra stop",
  waiting: "Waiting charges",
  hours: "Extra hours",
  child_seat: "Child seat",
  luggage: "Additional luggage",
  night: "Night surcharge",
  weekend: "Weekend surcharge",
  holiday: "Holiday surcharge",
  border: "Border charges",
  tolls: "Tolls",
  adjustment: "Adjustment",
  discount: "Discount",
} as const;
export type LineKind = keyof typeof lineKinds;

export type FareLine = {
  id: string;
  kind: LineKind;
  label: string; // shown to the customer
  /** Amount in minor units (always positive; discounts are subtracted). */
  amount: number;
  /** Optional quantity (e.g. 2 child seats); amount is per unit when qty > 1. */
  qty?: number;
  /** For discount / surcharge given as a percentage of the base + extras before it. */
  percent?: number;
};

export type VehicleOption = {
  id: string;
  vehicleId?: string | null;
  title: string; // e.g. Standard, Premium, VIP
  vehicleName: string; // GMC Yukon XL
  category: string;
  image?: string;
  passengers: number;
  largeBags: number;
  smallBags: number;
  features: string[];
  description: string;
  inclusions: string[];
  lines: FareLine[];
  recommended: boolean;
  showInPdf: boolean;
  /** Staff only: what the trip costs us (driver, fuel…), in minor units. Never shown to customers. */
  internalCost: number;
  internalNotes: string;
};

export type Journey = {
  pickupCountry: string;
  pickupCity: string;
  pickupAddress: string;
  destCountry: string;
  destCity: string;
  destAddress: string;
  pickupDate: string; // YYYY-MM-DD
  pickupTime: string; // HH:MM 24h
  returnDate: string;
  returnTime: string;
  stops: string[]; // multi-city / extra stops
  passengers: number;
  luggage: number;
  flightNumber: string;
  flightArrival: string;
  childSeats: string;
  specialRequests: string;
};

export const vehicleArrangements = {
  "": "Not applicable",
  same: "Same vehicle throughout the journey",
  switch: "Vehicle change at the border",
  separate: "Separate vehicle on each side of the border",
} as const;
export type VehicleArrangement = keyof typeof vehicleArrangements;

export type CrossBorder = {
  enabled: boolean;
  borderPoint: string; // King Fahd Causeway, Salwa, Al Khafji / Nuwaiseeb, Al Batha…
  arrangement: VehicleArrangement;
  meetingPoint: string;
  documents: string[];
  estimatedDuration: string;
  borderCharges: "included" | "excluded" | "";
  disclaimer: boolean; // show the immigration / waiting disclaimer
};

export const borderPoints = [
  "King Fahd Causeway (Saudi Arabia – Bahrain)",
  "Salwa / Abu Samra (Saudi Arabia – Qatar)",
  "Al Khafji / Nuwaiseeb (Saudi Arabia – Kuwait)",
  "Al Raqaei / Salmi (Saudi Arabia – Kuwait)",
  "Al Batha / Ghuwaifat (Saudi Arabia – UAE)",
  "Rub' al Khali / Empty Quarter (Saudi Arabia – Oman)",
  "Al Haditha / Al Omari (Saudi Arabia – Jordan)",
];

export const defaultDocuments = ["Valid passport", "Visa or entry permit for the destination country", "Vehicle documents (arranged by us)"];

export const emptyJourney = (): Journey => ({
  pickupCountry: "Saudi Arabia",
  pickupCity: "",
  pickupAddress: "",
  destCountry: "Saudi Arabia",
  destCity: "",
  destAddress: "",
  pickupDate: "",
  pickupTime: "",
  returnDate: "",
  returnTime: "",
  stops: [],
  passengers: 1,
  luggage: 1,
  flightNumber: "",
  flightArrival: "",
  childSeats: "",
  specialRequests: "",
});

export const emptyCrossBorder = (): CrossBorder => ({
  enabled: false,
  borderPoint: "",
  arrangement: "",
  meetingPoint: "",
  documents: [...defaultDocuments],
  estimatedDuration: "",
  borderCharges: "",
  disclaimer: true,
});

let seq = 0;
export const uid = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const emptyOption = (title = "Standard"): VehicleOption => ({
  id: uid(),
  vehicleId: null,
  title,
  vehicleName: "",
  category: "",
  image: "",
  passengers: 4,
  largeBags: 2,
  smallBags: 2,
  features: [],
  description: "",
  inclusions: [],
  lines: [{ id: uid(), kind: "base", label: lineKinds.base, amount: 0 }],
  recommended: false,
  showInPdf: true,
  internalCost: 0,
  internalNotes: "",
});

// ───────────── Calculation ─────────────

export type LineResult = { id: string; label: string; kind: LineKind; amount: number; signed: number; qty: number };
export type OptionTotals = {
  lines: LineResult[];
  charges: number; // sum of charges before discounts
  discount: number; // positive number
  subtotal: number; // charges - discount
  vat: number;
  total: number;
  profit: number; // subtotal (ex VAT) - internal cost
  margin: number | null; // profit / subtotal, 0..1
};

/**
 * Totals for one vehicle option.
 * Order: fixed charges → percentage surcharges (of fixed charges) → discounts
 * (fixed, or percentage of all charges) → VAT on the subtotal.
 * Rounding is half-up to the minor unit at each percentage line.
 */
export function optionTotals(o: VehicleOption, vatPercent: number): OptionTotals {
  const lines: LineResult[] = [];
  const unit = (l: FareLine) => Math.max(0, Math.round(l.amount || 0)) * Math.max(1, Math.round(l.qty || 1));

  let fixed = 0;
  for (const l of o.lines) {
    if (l.kind === "discount" || l.percent) continue;
    const a = unit(l);
    fixed += a;
    lines.push({ id: l.id, label: l.label, kind: l.kind, amount: a, signed: a, qty: Math.max(1, l.qty || 1) });
  }
  let charges = fixed;
  for (const l of o.lines) {
    if (l.kind === "discount" || !l.percent) continue;
    const a = pct(fixed, l.percent);
    charges += a;
    lines.push({ id: l.id, label: l.label, kind: l.kind, amount: a, signed: a, qty: 1 });
  }
  let discount = 0;
  for (const l of o.lines) {
    if (l.kind !== "discount") continue;
    const a = Math.min(l.percent ? pct(charges, l.percent) : unit(l), charges - discount);
    discount += a;
    lines.push({ id: l.id, label: l.label, kind: l.kind, amount: a, signed: -a, qty: 1 });
  }
  const subtotal = charges - discount;
  const vat = pct(subtotal, vatPercent);
  const profit = subtotal - Math.max(0, Math.round(o.internalCost || 0));
  return { lines, charges, discount, subtotal, vat, total: subtotal + vat, profit, margin: subtotal > 0 ? profit / subtotal : null };
}

function pct(base: number, percent: number) {
  const p = Number(percent) || 0;
  return Math.round((base * p) / 100);
}

// ───────────── Money formatting and parsing ─────────────

export function toMinor(major: string | number, currency: Currency): number {
  const d = currencyDecimals[currency] ?? 2;
  const n = typeof major === "number" ? major : Number(String(major).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 10 ** d) : 0;
}

export function toMajor(minor: number, currency: Currency): string {
  const d = currencyDecimals[currency] ?? 2;
  return (minor / 10 ** d).toFixed(d).replace(/\.0+$/, "");
}

export function money(minor: number, currency: Currency, locale: "en" | "ar" = "en"): string {
  const d = currencyDecimals[currency] ?? 2;
  const v = minor / 10 ** d;
  const whole = Number.isInteger(v);
  const num = v.toLocaleString(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    minimumFractionDigits: whole ? 0 : d,
    maximumFractionDigits: d,
  });
  return locale === "ar" ? `${num} ${currency}` : `${currency} ${num}`;
}

/** Digits only, without leading zeros of an international prefix (00966… → 966…). */
export function phoneDigits(phone: string | null | undefined): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  return d.startsWith("00") ? d.slice(2) : d;
}

// ───────────── Stored quotation ─────────────

export type QuoteCustomer = {
  id: string | null;
  name: string;
  company: string;
  email: string;
  phone: string;
  type: "individual" | "corporate" | "agency" | "hotel";
};

/** What the quotation builder edits and saves. */
export type QuoteInput = {
  customer: QuoteCustomer;
  language: "en" | "ar";
  currency: Currency;
  validUntil: string;
  tripType: TripType;
  journeyType: string;
  journey: Journey;
  crossBorder: CrossBorder;
  options: VehicleOption[];
  vatPercent: number;
  inclusions: string[];
  exclusions: string[];
  terms: string[];
  customerNotes: string;
  internalNotes: string;
  bookingRequestId: string | null;
};

/** Row of public.quotations. */
export type QuotationRow = {
  id: string;
  number: string;
  revision: number;
  status: QuoteStatus;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  customer_id: string | null;
  booking_request_id: string | null;
  language: "en" | "ar";
  currency: Currency;
  valid_until: string | null;
  trip_type: TripType;
  journey_type: string | null;
  journey: Journey;
  cross_border: CrossBorder;
  options: VehicleOption[];
  vat_percent: number;
  inclusions: string[];
  exclusions: string[];
  terms: string[];
  customer_notes: string | null;
  internal_notes: string | null;
  public_token: string;
  sent_at: string | null;
  viewed_at: string | null;
  responded_at: string | null;
  accepted_option: string | null;
  response_note: string | null;
  booking_id: string | null;
  customer_signature?: string | null;
  signed_name?: string | null;
  signed_at?: string | null;
};

/** Route text for lists: "Riyadh → Dubai". */
export function routeText(j: Partial<Journey> | null | undefined): string {
  const from = j?.pickupCity || j?.pickupAddress || "?";
  const to = j?.destCity || j?.destAddress || "?";
  return `${from} → ${to}`;
}

/** The option to quote in lists: accepted, else recommended, else the first shown one. */
export function headlineOption(q: Pick<QuotationRow, "options" | "accepted_option">): VehicleOption | undefined {
  const opts = q.options ?? [];
  return (
    opts.find((o) => o.id === q.accepted_option) ??
    opts.find((o) => o.recommended && o.showInPdf) ??
    opts.find((o) => o.showInPdf) ??
    opts[0]
  );
}

/** Statuses in which the customer link can still accept or reject. */
export const openForResponse: QuoteStatus[] = ["approved", "sent", "viewed"];

export function isExpired(q: Pick<QuotationRow, "valid_until" | "status">, today = riyadhToday()): boolean {
  return !!q.valid_until && q.valid_until < today && ["draft", "pending_approval", "approved", "sent", "viewed"].includes(q.status);
}

export function riyadhToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 864e5).toISOString();
}

/** Builds the document data for QuoteDocument from a stored row. */
export function rowToDoc(q: QuotationRow, customer: { name: string; company: string | null; email: string | null; phone: string | null } | null) {
  return {
    number: q.number,
    revision: q.revision,
    issued: q.created_at,
    validUntil: q.valid_until ?? "",
    language: q.language,
    currency: q.currency,
    tripType: q.trip_type,
    journeyType: q.journey_type ?? "",
    customer: { name: customer?.name ?? "", company: customer?.company ?? "", email: customer?.email ?? "", phone: customer?.phone ?? "" },
    journey: q.journey,
    crossBorder: q.cross_border,
    options: q.options,
    vatPercent: Number(q.vat_percent) || 0,
    inclusions: q.inclusions,
    exclusions: q.exclusions,
    terms: q.terms,
    customerNotes: q.customer_notes ?? "",
    acceptedOption: q.accepted_option,
    customerSignature: q.customer_signature ?? null,
    signedName: q.signed_name ?? null,
    signedAt: q.signed_at ?? null,
  };
}

/** File name for the saved PDF: "QT-2026-00125 - Michael Smith - Riyadh to Dubai". */
export function quoteFileName(number: string, customerName: string | null | undefined, j: Partial<Journey> | null | undefined): string {
  const route = j?.pickupCity && j?.destCity ? `${j.pickupCity} to ${j.destCity}` : "";
  return [number, customerName?.trim(), route]
    .filter(Boolean)
    .join(" - ")
    .replace(/[\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}
