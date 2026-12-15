// Drivers and dispatch: trip statuses, driver documents, WhatsApp texts. Pure code (client + server).

export const bookingStatuses = ["new", "confirmed", "assigned", "on_the_way", "picked_up", "completed", "cancelled", "no_show"] as const;
export type BookingStatus = (typeof bookingStatuses)[number];

export const bookingStatusLabel: Record<BookingStatus, string> = {
  new: "New request",
  confirmed: "Confirmed",
  assigned: "Driver assigned",
  on_the_way: "Driver on the way",
  picked_up: "Passenger on board",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No show",
};

export const bookingStatusBadge: Record<BookingStatus, string> = {
  new: "bg-blue-100 text-blue-800",
  confirmed: "bg-amber-100 text-amber-800",
  assigned: "bg-violet-100 text-violet-800",
  on_the_way: "bg-sky-100 text-sky-800",
  picked_up: "bg-teal-100 text-teal-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-slate-200 text-slate-700",
  no_show: "bg-red-100 text-red-700",
};

/** Trips the office still has to run. */
export const activeStatuses: BookingStatus[] = ["confirmed", "assigned", "on_the_way", "picked_up"];
/** Statuses that count as a real trip (for history and "last trip"). */
export const tripStatuses: BookingStatus[] = ["confirmed", "assigned", "on_the_way", "picked_up", "completed"];

/** Next steps offered on the dispatch board. */
export const nextSteps: Partial<Record<BookingStatus, BookingStatus[]>> = {
  confirmed: ["cancelled"],
  assigned: ["on_the_way", "cancelled"],
  on_the_way: ["picked_up", "no_show"],
  picked_up: ["completed"],
};

export const stepLabel: Partial<Record<BookingStatus, string>> = {
  on_the_way: "Driver left",
  picked_up: "Passenger picked up",
  completed: "Trip completed",
  no_show: "Customer no show",
  cancelled: "Cancel trip",
};

export type Driver = {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  phone: string | null;
  alt_phone: string | null;
  nationality: string | null;
  id_number: string | null;
  id_expiry: string | null;
  license_number: string | null;
  license_expiry: string | null;
  vehicle_id: string | null;
  languages: string[];
  cross_border: string[];
  status: "active" | "off" | "left";
  notes: string | null;
};

export const driverStatusLabel: Record<Driver["status"], string> = { active: "Active", off: "Off / on leave", left: "No longer working" };

/** Countries a driver may be cleared to enter, with short codes. */
export const borderCountries: Record<string, string> = { BH: "Bahrain", AE: "UAE", QA: "Qatar", KW: "Kuwait", OM: "Oman", JO: "Jordan" };

const countryCode: Record<string, string> = { bahrain: "BH", "united arab emirates": "AE", uae: "AE", qatar: "QA", kuwait: "KW", oman: "OM", jordan: "JO" };
export const countryToCode = (c: string | null | undefined) => countryCode[(c ?? "").trim().toLowerCase()] ?? "";

export type DocState = "ok" | "soon" | "expired" | "missing";

/** Expiry check for iqama / licence: "soon" = within 30 days of the given date. */
export function docState(expiry: string | null | undefined, onDate: string): DocState {
  if (!expiry) return "missing";
  if (expiry < onDate) return "expired";
  const d = new Date(onDate + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 30);
  return expiry <= d.toISOString().slice(0, 10) ? "soon" : "ok";
}

export const docBadge: Record<DocState, string> = {
  ok: "bg-green-50 text-green-800",
  soon: "bg-amber-100 text-amber-800",
  expired: "bg-red-100 text-red-700",
  missing: "bg-slate-100 text-slate-500",
};

/** Problems that should stop or warn before giving a driver a trip on that date. */
export function driverWarnings(d: Pick<Driver, "status" | "id_expiry" | "license_expiry" | "cross_border">, onDate: string, needsCountry?: string): string[] {
  const w: string[] = [];
  if (d.status !== "active") w.push(d.status === "off" ? "driver is off" : "driver no longer works here");
  const lic = docState(d.license_expiry, onDate);
  const id = docState(d.id_expiry, onDate);
  if (lic === "expired") w.push("licence expired");
  if (id === "expired") w.push("iqama / ID expired");
  if (needsCountry && !d.cross_border.includes(needsCountry)) w.push(`not cleared for ${borderCountries[needsCountry] ?? needsCountry}`);
  return w;
}

export type TripForText = {
  ref: string;
  pickup: string;
  dropoff: string;
  date: string | null;
  time: string | null;
  passengers: string | null;
  customerName: string;
  customerPhone: string;
  notes: string | null;
  instructions: string | null;
};

/** Trip sheet sent to the driver on WhatsApp. */
export function driverTripText(t: TripForText, driverName: string, vehicle: string, company: string): string {
  return [
    `Assalam o Alaikum ${driverName},`,
    `New trip ${t.ref ? `(${t.ref})` : ""}`.trim(),
    "",
    `📍 Pickup: ${t.pickup}`,
    `🏁 Drop-off: ${t.dropoff}`,
    `📅 ${[t.date, t.time].filter(Boolean).join(" ") || "Date to be confirmed"}`,
    t.passengers ? `👥 Passengers: ${t.passengers}` : "",
    vehicle ? `🚘 Vehicle: ${vehicle}` : "",
    "",
    `Customer: ${t.customerName || "—"}`,
    t.customerPhone ? `Phone: ${t.customerPhone}` : "",
    t.notes ? `Customer note: ${t.notes}` : "",
    t.instructions ? `📝 Instructions: ${t.instructions}` : "",
    "",
    "Please reply OK to confirm.",
    company,
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/** Message to the customer with their driver's details. Never includes plates or internal notes. */
export function customerDriverText(t: TripForText, driverName: string, driverPhone: string, vehicle: string, company: string, lang: "en" | "ar" = "en"): string {
  if (lang === "ar")
    return [
      `مرحباً ${t.customerName}،`,
      `تم تأكيد رحلتك من ${t.pickup} إلى ${t.dropoff}${t.date ? ` بتاريخ ${t.date}${t.time ? ` الساعة ${t.time}` : ""}` : ""}.`,
      "",
      `السائق: ${driverName}`,
      driverPhone ? `جوال السائق: ${driverPhone}` : "",
      vehicle ? `السيارة: ${vehicle}` : "",
      "",
      `نتمنى لك رحلة سعيدة.\n${company}`,
    ]
      .filter((l, i, a) => l !== "" || a[i - 1] !== "")
      .join("\n");
  return [
    `Hello ${t.customerName},`,
    `Your trip from ${t.pickup} to ${t.dropoff}${t.date ? ` on ${t.date}${t.time ? ` at ${t.time}` : ""}` : ""} is confirmed.`,
    "",
    `Driver: ${driverName}`,
    driverPhone ? `Driver phone: ${driverPhone}` : "",
    vehicle ? `Vehicle: ${vehicle}` : "",
    "",
    `Have a pleasant journey.\n${company}`,
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");
}

/** wa.me number from a typed phone. */
export const waNumber = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").replace(/^00/, "");
