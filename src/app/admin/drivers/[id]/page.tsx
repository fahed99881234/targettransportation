import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { bookingStatusBadge, bookingStatusLabel, borderCountries, docBadge, docState, driverStatusLabel, type BookingStatus, type Driver } from "@/lib/dispatch";
import { money, riyadhToday, type Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { ConfirmButton } from "../../bookings/BookingControls";
import { deleteDriver, saveDriver } from "../../dispatch-actions";
import { btnPrimary, Card, fmtDate, inputCls, labelCls, Notice } from "../../ui";

type Trip = { id: string; travel_date: string | null; travel_time: string | null; pickup: string; dropoff: string; status: BookingStatus; driver_pay_minor: number | null; currency: string | null };

export default async function DriverPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdmin("dispatch");
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = adminDb();
  const [dr, vehicles, trips] = await Promise.all([
    isNew ? null : db.from("drivers").select("*").eq("id", id).maybeSingle(),
    db.from("vehicles").select("id, name, plate, active").order("name"),
    isNew ? null : db.from("bookings").select("id, travel_date, travel_time, pickup, dropoff, status, driver_pay_minor, currency").eq("driver_id", id).order("travel_date", { ascending: false }).limit(200),
  ]);
  if (!isNew && !dr?.data) notFound();
  const d = (dr?.data ?? null) as Driver | null;
  const history = (trips?.data ?? []) as Trip[];
  const today = riyadhToday();
  const monthStart = today.slice(0, 8) + "01";
  const done = history.filter((t) => t.status === "completed");
  const payMonth = new Map<string, number>();
  for (const t of done) if (t.driver_pay_minor && (t.travel_date ?? "") >= monthStart) payMonth.set(t.currency ?? "SAR", (payMonth.get(t.currency ?? "SAR") ?? 0) + Number(t.driver_pay_minor));
  const wa = (d?.phone ?? "").replace(/\D/g, "");

  const field = (name: keyof Driver, label: string, opts: { type?: string; placeholder?: string; hint?: string; dir?: string } = {}) => (
    <label className={labelCls}>
      {label}
      <input name={name} type={opts.type ?? "text"} defaultValue={Array.isArray(d?.[name]) ? (d![name] as string[]).join(", ") : ((d?.[name] as string | null) ?? "")} placeholder={opts.placeholder} dir={opts.dir} className={inputCls} />
      {opts.hint && <span className="mt-1 block text-[11px] text-ink/50">{opts.hint}</span>}
    </label>
  );

  return (
    <div>
      <Link href="/admin/drivers/" className="text-sm text-ink/60 hover:underline">← All drivers</Link>
      <div className="mb-6 mt-1 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{isNew ? "New driver" : d!.name}</h1>
          {d && <p className="mt-1 text-sm text-ink/60">{driverStatusLabel[d.status]} · added {fmtDate(d.created_at)}</p>}
        </div>
        {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="inline-flex items-center rounded-lg bg-[#25D366] px-4 py-2 text-sm font-medium text-white">WhatsApp</a>}
      </div>

      <div className="mb-4 space-y-3">
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
        {sp.saved && <Notice kind="success">Saved.</Notice>}
      </div>

      {d && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["Trips completed", String(done.length)],
              ["Upcoming", String(history.filter((t) => ["assigned", "on_the_way", "picked_up"].includes(t.status)).length)],
              ["Licence", <span key="l" className={`rounded-full px-2 py-0.5 text-sm ${docBadge[docState(d.license_expiry, today)]}`}>{d.license_expiry ? fmtDate(d.license_expiry) : "not entered"}</span>],
              ["Driver pay this month", payMonth.size ? [...payMonth].map(([c, v]) => money(v, c as Currency)).join(" + ") : "—"],
            ] as [string, React.ReactNode][]
          ).map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-wider text-ink/55">{k}</p>
              <p className="mt-1 text-lg font-bold text-navy">{v}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card title="Profile">
          <form action={saveDriver} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={d?.id ?? ""} />
            {field("name", "Full name *")}
            <label className={labelCls}>
              Status
              <select name="status" defaultValue={d?.status ?? "active"} className={inputCls}>
                {Object.entries(driverStatusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            {field("phone", "WhatsApp number", { placeholder: "+966 5x xxx xxxx", dir: "ltr" })}
            {field("alt_phone", "Other phone", { dir: "ltr" })}
            {field("nationality", "Nationality")}
            {field("languages" as keyof Driver, "Languages", { placeholder: "Arabic, English, Urdu" })}
            {field("license_number", "Driving licence no.")}
            {field("license_expiry", "Licence expiry", { type: "date" })}
            {field("id_number", "Iqama / ID no.")}
            {field("id_expiry", "Iqama / ID expiry", { type: "date" })}
            <label className={`${labelCls} sm:col-span-2`}>
              Usual vehicle
              <select name="vehicle_id" defaultValue={d?.vehicle_id ?? ""} className={inputCls}>
                <option value="">— none —</option>
                {(vehicles.data ?? []).filter((v) => v.active || v.id === d?.vehicle_id).map((v) => (
                  <option key={v.id} value={v.id}>{v.name}{v.plate ? ` · ${v.plate}` : ""}</option>
                ))}
              </select>
            </label>
            <fieldset className="sm:col-span-2">
              <legend className={labelCls}>Can drive into (cross-border permits)</legend>
              <div className="mt-2 flex flex-wrap gap-3">
                {Object.entries(borderCountries).map(([k, v]) => (
                  <label key={k} className="flex items-center gap-2 rounded-lg border border-black/10 px-3 py-1.5 text-sm text-navy">
                    <input type="checkbox" name="cross_border" value={k} defaultChecked={d?.cross_border.includes(k)} />
                    {v}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className={`${labelCls} sm:col-span-2`}>
              Internal notes
              <textarea name="notes" rows={3} defaultValue={d?.notes ?? ""} className={inputCls} />
            </label>
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <button className={btnPrimary}>{isNew ? "Add driver" : "Save"}</button>
            </div>
          </form>
          {d && (
            <form action={deleteDriver.bind(null, d.id)} className="mt-3 text-right">
              <ConfirmButton message={history.length ? "This driver has trips, so they will be marked as 'No longer working' and kept in the history. Continue?" : "Delete this driver?"} className="text-xs text-red-600 hover:underline">
                {history.length ? "Mark as no longer working" : "Delete driver"}
              </ConfirmButton>
            </form>
          )}
        </Card>

        {d && (
          <Card title="Trips">
            {history.length === 0 ? (
              <p className="text-sm text-ink/55">No trips yet. Assign this driver on the dispatch board.</p>
            ) : (
              <ul className="divide-y divide-black/5 text-sm">
                {history.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                    <span className="w-24 text-xs text-ink/60">{fmtDate(t.travel_date)} {t.travel_time ?? ""}</span>
                    <Link href={`/admin/dispatch/?date=${t.travel_date ?? ""}`} className="flex-1 text-navy hover:underline">{t.pickup} → {t.dropoff}</Link>
                    {t.driver_pay_minor ? <span className="text-xs">{money(Number(t.driver_pay_minor), (t.currency ?? "SAR") as Currency)}</span> : null}
                    <span className={`rounded-full px-2 py-0.5 text-xs ${bookingStatusBadge[t.status] ?? ""}`}>{bookingStatusLabel[t.status] ?? t.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
