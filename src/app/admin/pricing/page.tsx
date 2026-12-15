import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { money, type Currency } from "@/lib/quote";
import type { RateCard } from "@/lib/rates";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { Card, Notice, PageHeader, SetupNeeded } from "../ui";
import RateForm from "./RateForm";

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; q?: string }> }) {
  await requireAdmin("pricing");
  const sp = await searchParams;
  const db = adminDb();
  const [{ data, error }, { data: fleet }, settings] = await Promise.all([
    db.from("rate_cards").select("*").order("from_places").order("to_places").order("price_minor"),
    db.from("vehicles").select("id, name, category").eq("active", true).order("sort_order"),
    getSettings(),
  ]);
  if (error) {
    return (
      <div>
        <PageHeader title="Pricing" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }
  const term = (sp.q ?? "").toLowerCase().trim();
  const rates = ((data ?? []) as RateCard[]).filter((r) => !term || `${r.from_places} ${r.to_places} ${r.vehicle_label}`.toLowerCase().includes(term));
  const routes = new Map<string, RateCard[]>();
  for (const r of rates) {
    const key = `${r.from_places.split(",")[0].trim()} ${r.both_ways ? "⇄" : "→"} ${r.to_places.split(",")[0].trim()}`;
    routes.set(key, [...(routes.get(key) ?? []), r]);
  }

  return (
    <div>
      <PageHeader
        title="Pricing"
        subtitle="Route prices per vehicle. Website requests and new quotations take their price from here automatically."
      />
      <div className="mb-4 space-y-3">
        {sp.saved && <Notice kind="success">Price saved.</Notice>}
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
      </div>

      <Card title="Add a route price">
        <RateForm fleet={fleet ?? []} defaultCurrency={settings.defaultCurrency} />
      </Card>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-bold">Rate list <span className="text-sm font-normal text-ink/50">({rates.length})</span></h2>
        <form className="flex gap-2">
          <input name="q" defaultValue={sp.q} placeholder="Search city or vehicle" className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm" />
          <button className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy hover:bg-cream">Search</button>
        </form>
      </div>

      {routes.size === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-black/15 bg-white px-6 py-10 text-center text-sm text-ink/60">
          {term ? "No prices match." : "No prices yet. Add your common routes above, e.g. Khobar → Bahrain for each vehicle."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">Vehicle</th>
                <th className="px-4 py-3 font-medium">Trip</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-right font-medium">Cost</th>
                <th className="px-4 py-3 text-right font-medium">Margin</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {[...routes].map(([route, list]) =>
                list.map((r, i) => {
                  const margin = r.cost_minor > 0 && r.price_minor > 0 ? Math.round(((r.price_minor - r.cost_minor) / r.price_minor) * 100) : null;
                  return (
                    <tr key={r.id} className={`hover:bg-slate-50 ${r.active ? "" : "opacity-50"}`}>
                      <td className="px-4 py-2.5 align-top">
                        {i === 0 && <span className="font-medium text-navy">{route}</span>}
                        {i === 0 && <span className="block max-w-xs truncate text-xs text-ink/45" title={`${r.from_places} / ${r.to_places}`}>{r.from_places} / {r.to_places}</span>}
                      </td>
                      <td className="px-4 py-2.5">{r.vehicle_label}</td>
                      <td className="px-4 py-2.5 text-ink/70">{r.trip_type === "round_trip" ? "Round trip" : "One way"}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-navy">{money(Number(r.price_minor), r.currency as Currency)}</td>
                      <td className="px-4 py-2.5 text-right text-ink/60">{r.cost_minor ? money(Number(r.cost_minor), r.currency as Currency) : "—"}</td>
                      <td className={`px-4 py-2.5 text-right ${margin !== null && margin < settings.minMarginPercent ? "font-semibold text-red-700" : "text-ink/60"}`}>{margin === null ? "—" : `${margin}%`}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Link href={`/admin/pricing/${r.id}/`} className="text-gold-dark hover:underline">Edit</Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
