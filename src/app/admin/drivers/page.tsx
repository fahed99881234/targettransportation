import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { activeStatuses, borderCountries, docBadge, docState, driverStatusLabel, type Driver } from "@/lib/dispatch";
import { riyadhToday } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { btnGold, Empty, fmtDate, PageHeader, SetupNeeded } from "../ui";

const docText = { ok: "valid", soon: "expires soon", expired: "EXPIRED", missing: "not entered" };

export default async function DriversPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  await requireAdmin("dispatch");
  const { all } = await searchParams;
  const db = adminDb();
  const today = riyadhToday();
  const monthStart = today.slice(0, 8) + "01";
  const [{ data, error }, vehicles, trips] = await Promise.all([
    db.from("drivers").select("*").order("name"),
    db.from("vehicles").select("id, name, plate"),
    db.from("bookings").select("driver_id, status, travel_date, travel_time, pickup, dropoff").not("driver_id", "is", null).gte("travel_date", monthStart).limit(5000),
  ]);
  if (error) {
    return (
      <div>
        <PageHeader title="Drivers" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }
  const drivers = ((data ?? []) as Driver[]).filter((d) => all || d.status !== "left");
  const leftCount = ((data ?? []) as Driver[]).filter((d) => d.status === "left").length;
  const vName = new Map((vehicles.data ?? []).map((v) => [v.id, `${v.name}${v.plate ? ` · ${v.plate}` : ""}`]));
  const stats = new Map<string, { month: number; today: { time: string | null; route: string }[] }>();
  for (const t of trips.data ?? []) {
    const st = stats.get(t.driver_id) ?? { month: 0, today: [] };
    if (t.status === "completed" && t.travel_date <= today) st.month++;
    if (t.travel_date === today && (activeStatuses as string[]).includes(t.status)) st.today.push({ time: t.travel_time, route: `${t.pickup} → ${t.dropoff}` });
    stats.set(t.driver_id, st);
  }
  const alerts = drivers.filter((d) => d.status === "active" && [docState(d.license_expiry, today), docState(d.id_expiry, today)].some((x) => x === "expired" || x === "soon"));

  return (
    <div>
      <PageHeader
        title="Drivers"
        subtitle={`${drivers.length} shown`}
        actions={
          <>
            <Link href="/admin/dispatch/" className="inline-flex items-center rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-cream">Dispatch board</Link>
            <Link href="/admin/drivers/new/" className={btnGold}>+ Add driver</Link>
          </>
        }
      />

      {alerts.length > 0 && (
        <div className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <b>Documents to renew:</b>{" "}
          {alerts.map((d, i) => (
            <span key={d.id}>
              {i > 0 && ", "}
              <Link href={`/admin/drivers/${d.id}/`} className="font-semibold underline">{d.name}</Link>
            </span>
          ))}
        </div>
      )}

      {drivers.length === 0 ? (
        <Empty title="No drivers yet" href="/admin/drivers/new/" cta="Add your first driver">
          Add each driver with WhatsApp number, licence and iqama expiry, and the countries they can cross into. Then assign them to trips on the dispatch board.
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Driver</th>
                <th className="px-4 py-3 font-medium">Usual vehicle</th>
                <th className="px-4 py-3 font-medium">Licence</th>
                <th className="px-4 py-3 font-medium">Iqama / ID</th>
                <th className="px-4 py-3 font-medium">Cross-border</th>
                <th className="px-4 py-3 font-medium">Today</th>
                <th className="px-4 py-3 text-right font-medium">Done this month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {drivers.map((d) => {
                const lic = docState(d.license_expiry, today);
                const id = docState(d.id_expiry, today);
                const st = stats.get(d.id);
                return (
                  <tr key={d.id} className={`hover:bg-slate-50 ${d.status !== "active" ? "opacity-60" : ""}`}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/drivers/${d.id}/`} className="font-medium text-navy hover:underline">{d.name}</Link>
                      <span className="block text-xs text-ink/50">{d.phone ?? "no phone"}{d.status !== "active" ? ` · ${driverStatusLabel[d.status]}` : ""}</span>
                    </td>
                    <td className="px-4 py-3 text-ink/70">{d.vehicle_id ? vName.get(d.vehicle_id) ?? "—" : "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${docBadge[lic]}`}>{docText[lic]}</span>
                      {d.license_expiry && <span className="block text-xs text-ink/50">{fmtDate(d.license_expiry)}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${docBadge[id]}`}>{docText[id]}</span>
                      {d.id_expiry && <span className="block text-xs text-ink/50">{fmtDate(d.id_expiry)}</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink/70">{d.cross_border.length ? d.cross_border.map((c) => borderCountries[c] ?? c).join(", ") : "Saudi only"}</td>
                    <td className="px-4 py-3 text-xs">
                      {st?.today.length ? st.today.map((t, i) => <span key={i} className="block text-navy">{t.time ?? ""} {t.route}</span>) : <span className="text-ink/45">free</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-navy">{st?.month ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {leftCount > 0 && (
        <p className="mt-3 text-xs text-ink/55">
          {all ? <Link href="/admin/drivers/" className="hover:underline">Hide former drivers</Link> : <Link href="/admin/drivers/?all=1" className="hover:underline">Show {leftCount} former driver{leftCount === 1 ? "" : "s"}</Link>}
        </p>
      )}
    </div>
  );
}
