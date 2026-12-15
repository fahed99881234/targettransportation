import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { countryOf } from "@/lib/autoquote";
import { countryToCode, driverWarnings, type BookingStatus, type Driver } from "@/lib/dispatch";
import { addDays, riyadhToday } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { fmtDate, PageHeader, SetupNeeded } from "../ui";
import TripCard, { type TripCardData } from "./TripCard";

type B = {
  id: string;
  name: string | null;
  phone: string;
  pickup: string;
  dropoff: string;
  travel_date: string | null;
  travel_time: string | null;
  passengers: string | null;
  vehicle: string | null;
  notes: string | null;
  status: BookingStatus;
  customer_id: string | null;
  quotation_id: string | null;
  amount_minor: number | null;
  currency: string | null;
  driver_id: string | null;
  vehicle_id: string | null;
  driver_instructions: string | null;
  driver_pay_minor: number | null;
  driver_notified_at: string | null;
  customer_notified_at: string | null;
  started_at: string | null;
  picked_up_at: string | null;
  completed_at: string | null;
};

export default async function DispatchPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  await requireAdmin("dispatch");
  const sp = await searchParams;
  const today = riyadhToday();
  const day = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const db = adminDb();

  const [trips, pending, drivers, vehicles, settings] = await Promise.all([
    db.from("bookings").select("*").eq("travel_date", day).neq("status", "new").order("travel_time", { nullsFirst: false }),
    // Confirmed in the next 7 days with no driver yet.
    db.from("bookings").select("id, travel_date, travel_time, pickup, dropoff").eq("status", "confirmed").is("driver_id", null).gte("travel_date", today).lte("travel_date", addDays(today, 7)).order("travel_date").order("travel_time"),
    db.from("drivers").select("*").neq("status", "left").order("name"),
    db.from("vehicles").select("id, name, plate, active").order("name"),
    getSettings(),
  ]);
  if (trips.error || drivers.error) {
    return (
      <div>
        <PageHeader title="Dispatch" />
        <SetupNeeded error={(trips.error ?? drivers.error)!.message} />
      </div>
    );
  }
  const rows = (trips.data ?? []) as B[];
  const allDrivers = (drivers.data ?? []) as Driver[];

  // Customer names/phones and quotation language + number, fetched separately (two links between bookings and quotations).
  const custIds = [...new Set(rows.map((r) => r.customer_id).filter(Boolean))] as string[];
  const quoteIds = [...new Set(rows.map((r) => r.quotation_id).filter(Boolean))] as string[];
  const [custs, quotes] = await Promise.all([
    custIds.length ? db.from("customers").select("id, name, phone").in("id", custIds) : null,
    quoteIds.length ? db.from("quotations").select("id, number, language").in("id", quoteIds) : null,
  ]);
  const cMap = new Map((custs?.data ?? []).map((c) => [c.id, c]));
  const qMap = new Map((quotes?.data ?? []).map((q) => [q.id, q]));
  const vehicleList = (vehicles.data ?? []).map((v) => ({ id: v.id, label: `${v.name}${v.plate ? ` · ${v.plate}` : ""}`, name: v.name as string, active: v.active as boolean }));

  const cards: TripCardData[] = rows.map((b) => {
    const c = b.customer_id ? cMap.get(b.customer_id) : null;
    const q = b.quotation_id ? qMap.get(b.quotation_id) : null;
    const border = countryToCode(countryOf(b.dropoff)?.country ?? countryOf(b.pickup)?.country);
    return {
      id: b.id,
      ref: q?.number ?? "",
      quotationId: b.quotation_id,
      status: b.status,
      pickup: b.pickup,
      dropoff: b.dropoff,
      date: b.travel_date,
      time: b.travel_time,
      passengers: b.passengers,
      requestedVehicle: b.vehicle,
      notes: b.notes,
      customerName: c?.name || b.name || "",
      customerPhone: c?.phone || b.phone || "",
      customerId: b.customer_id,
      language: (q?.language as "en" | "ar") ?? "en",
      currency: b.currency ?? settings.defaultCurrency,
      border,
      driverId: b.driver_id,
      vehicleId: b.vehicle_id,
      instructions: b.driver_instructions ?? "",
      driverPay: b.driver_pay_minor === null ? null : Number(b.driver_pay_minor),
      driverNotifiedAt: b.driver_notified_at,
      customerNotifiedAt: b.customer_notified_at,
      times: { started: b.started_at, pickedUp: b.picked_up_at, completed: b.completed_at },
      drivers: allDrivers.map((d) => ({
        id: d.id,
        name: d.name,
        phone: d.phone ?? "",
        vehicleId: d.vehicle_id,
        warnings: driverWarnings(d, day, border || undefined),
        busy: rows.filter((o) => o.id !== b.id && o.driver_id === d.id && !["cancelled", "no_show"].includes(o.status)).map((o) => `${o.travel_time ?? "?"} ${o.pickup} → ${o.dropoff}`),
      })),
    };
  });

  const open = cards.filter((c) => !["completed", "cancelled", "no_show"].includes(c.status));
  const closed = cards.filter((c) => ["completed", "cancelled", "no_show"].includes(c.status));
  const unassigned = open.filter((c) => !c.driverId).length;
  const nav = (d: string, label: string) => (
    <Link href={`/admin/dispatch/?date=${d}`} className={`rounded-full px-4 py-1.5 text-sm font-medium ${d === day ? "bg-navy text-white" : "bg-white text-navy hover:bg-cream"}`}>{label}</Link>
  );

  return (
    <div>
      <PageHeader
        title="Dispatch"
        subtitle={`${new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${open.length} trip${open.length === 1 ? "" : "s"} to run${unassigned ? ` · ${unassigned} without a driver` : ""}`}
        actions={<Link href="/admin/drivers/" className="inline-flex items-center rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-cream">Drivers</Link>}
      />

      <div className="flex flex-wrap items-center gap-2">
        {nav(addDays(day, -1), "← Previous day")}
        {nav(today, "Today")}
        {nav(addDays(today, 1), "Tomorrow")}
        {nav(addDays(day, 1), "Next day →")}
        <form className="flex items-center gap-2">
          <input type="date" name="date" defaultValue={day} className="rounded-lg border border-black/10 bg-white px-3 py-1.5 text-sm text-navy" />
          <button className="rounded-lg border border-black/10 bg-white px-3 py-1.5 text-sm text-navy hover:bg-cream">Go</button>
        </form>
      </div>

      {(pending.data ?? []).length > 0 && (
        <div className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <b>Confirmed, no driver yet (next 7 days):</b>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {(pending.data ?? []).map((p) => (
              <li key={p.id}>
                <Link href={`/admin/dispatch/?date=${p.travel_date}`} className="underline">{fmtDate(p.travel_date)} {p.travel_time ?? ""} · {p.pickup} → {p.dropoff}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {allDrivers.length === 0 && (
        <p className="mt-5 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
          No drivers yet. <Link href="/admin/drivers/new/" className="font-semibold underline">Add your drivers</Link> to assign them to trips.
        </p>
      )}

      <div className="mt-6 space-y-4">
        {open.length === 0 && <p className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-12 text-center text-sm text-ink/60">No confirmed trips on this day. Trips appear here once a booking is confirmed with this travel date.</p>}
        {open.map((c) => <TripCard key={`${c.id}-${c.status}-${c.driverId}`} trip={c} vehicles={vehicleList} company={settings.displayName} />)}
      </div>

      {closed.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-semibold text-navy">Finished, cancelled and no-show ({closed.length})</summary>
          <div className="mt-3 space-y-3">
            {closed.map((c) => <TripCard key={c.id} trip={c} vehicles={vehicleList} company={settings.displayName} />)}
          </div>
        </details>
      )}
    </div>
  );
}
