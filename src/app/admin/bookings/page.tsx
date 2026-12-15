import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase";
import { deleteBooking, updateBooking } from "../actions";
import { money, type Currency } from "@/lib/quote";
import { ConfirmButton, StatusSelect } from "./BookingControls";
import { activeStatuses, bookingStatusBadge, bookingStatusLabel, type BookingStatus } from "@/lib/dispatch";

type Booking = {
  id: string;
  created_at: string;
  name: string | null;
  phone: string;
  email: string | null;
  pickup: string;
  dropoff: string;
  travel_date: string | null;
  travel_time: string | null;
  passengers: string | null;
  vehicle: string | null;
  notes: string | null;
  source_page: string | null;
  status: string;
  admin_notes: string | null;
  customer_id?: string | null;
  quotation_id?: string | null;
  amount_minor?: number | null;
  currency?: string | null;
  driver_id?: string | null;
};

const tabs: Record<string, { label: string; statuses?: BookingStatus[] }> = {
  all: { label: "All" },
  new: { label: "New requests", statuses: ["new"] },
  active: { label: "Upcoming trips", statuses: activeStatuses },
  completed: { label: "Completed", statuses: ["completed"] },
  cancelled: { label: "Cancelled / no show", statuses: ["cancelled", "no_show"] },
};

const fmt = (d: string) =>
  new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin("bookings");
  const { status = "all" } = await searchParams;
  const db = adminDb();

  let q = db.from("bookings").select("*").order("created_at", { ascending: false }).limit(300);
  const set = tabs[status]?.statuses ?? (status === "confirmed" ? (["confirmed"] as BookingStatus[]) : null);
  if (set) q = q.in("status", set);
  const [{ data, error }, { data: all }, { data: drv }] = await Promise.all([q, db.from("bookings").select("status"), db.from("drivers").select("id, name")]);
  const bookings = (data ?? []) as Booking[];
  const driverName = new Map((drv ?? []).map((d) => [d.id, d.name as string]));
  const counts: Record<string, number> = { all: all?.length ?? 0 };
  for (const [k, tab] of Object.entries(tabs)) if (tab.statuses) counts[k] = (all ?? []).filter((b) => (tab.statuses as string[]).includes(b.status)).length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bookings</h1>
          <p className="mt-1 text-sm text-ink/60">Website requests arrive here as <b>new</b>. Turn them into a quotation, or confirm them directly. Confirmed trips get their driver on the <Link href="/admin/dispatch/" className="text-gold-dark hover:underline">dispatch board</Link>.</p>
        </div>
      </div>
      <nav className="mt-4 flex flex-wrap gap-2">
        {Object.entries(tabs).map(([t, tab]) => (
          <Link
            key={t}
            href={t === "all" ? "/admin/bookings/" : `/admin/bookings/?status=${t}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${status === t ? "bg-navy text-white" : "bg-white text-navy hover:bg-cream"}`}
          >
            {tab.label} <span className="opacity-60">({counts[t] ?? 0})</span>
          </Link>
        ))}
      </nav>

      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">Could not load bookings: {error.message}. Did you run supabase/schema.sql?</p>}
      {!error && bookings.length === 0 && <p className="mt-10 text-center text-ink/60">No bookings here yet.</p>}

      <div className="mt-6 space-y-4">
        {bookings.map((b) => {
          const wa = b.phone.replace(/[^\d]/g, "");
          return (
            <article key={b.id} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-navy">
                    {b.pickup} <span className="text-gold">→</span> {b.dropoff}
                  </p>
                  <p className="text-sm text-ink/70">
                    {b.travel_date ?? "No date"} {b.travel_time ?? ""} · {b.passengers ?? "?"} pax · {b.vehicle ?? "Any vehicle"}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${bookingStatusBadge[b.status as BookingStatus] ?? ""}`}>{bookingStatusLabel[b.status as BookingStatus] ?? b.status}</span>
                  <p className="mt-1 text-xs text-ink/50">Received {fmt(b.created_at)}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                <span className="font-medium text-navy">{b.name || "No name"}</span>
                <a href={`tel:${b.phone}`} className="text-gold-dark hover:underline">{b.phone}</a>
                {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="font-medium text-green-700 hover:underline">WhatsApp</a>}
                {b.email && <a href={`mailto:${b.email}`} className="text-gold-dark hover:underline">{b.email}</a>}
                {b.source_page && <span className="text-xs text-ink/50">from {b.source_page}</span>}
              </div>
              {b.notes && <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-sm">{b.notes}</p>}

              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                {b.quotation_id ? (
                  <Link href={`/admin/quotations/${b.quotation_id}/`} className="font-medium text-gold-dark hover:underline">View quotation →</Link>
                ) : (
                  <Link href={`/admin/quotations/new/?from=${b.id}`} className="rounded-lg bg-gold px-3 py-1.5 font-semibold text-navy hover:bg-gold-dark hover:text-white">Create quotation</Link>
                )}
                {(activeStatuses as string[]).includes(b.status) && b.travel_date && (
                  <Link href={`/admin/dispatch/?date=${b.travel_date}`} className="font-medium text-navy hover:underline">
                    {b.driver_id ? `Driver: ${driverName.get(b.driver_id) ?? "assigned"}` : "Assign driver →"}
                  </Link>
                )}
                {((activeStatuses as string[]).includes(b.status) || b.status === "completed") && (
                  <>
                    <Link href={`/admin/invoices/new/?booking=${b.id}`} className="text-navy hover:underline">Create invoice</Link>
                    <Link href={`/admin/receipts/new/?booking=${b.id}`} className="text-navy hover:underline">Cash receipt</Link>
                  </>
                )}
                {b.customer_id && <Link href={`/admin/customers/${b.customer_id}/`} className="text-navy hover:underline">Customer profile</Link>}
                {b.amount_minor && b.currency ? <span className="font-semibold text-navy">{money(b.amount_minor, b.currency as Currency)}</span> : null}
              </div>

              <form action={updateBooking} className="mt-4 flex flex-wrap items-end gap-3 border-t border-black/5 pt-4">
                <input type="hidden" name="id" value={b.id} />
                <label className="text-xs font-medium text-ink/60">
                  Status
                  <StatusSelect defaultValue={b.status} />
                </label>
                <label className="min-w-[220px] flex-1 text-xs font-medium text-ink/60">
                  Internal notes (fare, driver…)
                  <input name="admin_notes" defaultValue={b.admin_notes ?? ""} className="mt-1 block w-full rounded-lg border border-black/10 px-3 py-2 text-sm text-navy" />
                </label>
                <button className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light">Save</button>
              </form>
              <form action={deleteBooking} className="mt-2 text-right">
                <input type="hidden" name="id" value={b.id} />
                <ConfirmButton message="Delete this booking permanently?" className="text-xs text-red-600 hover:underline">
                  Delete
                </ConfirmButton>
              </form>
            </article>
          );
        })}
      </div>
    </div>
  );
}
