/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase";
import { btnGold, Empty, Notice, PageHeader, SetupNeeded } from "../ui";

type V = { id: string; name: string; category: string; model_year: string | null; image: string | null; passengers: number; large_bags: number; small_bags: number; features: string[]; plate: string | null; active: boolean };

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin("vehicles");
  const { saved } = await searchParams;
  const { data, error } = await adminDb().from("vehicles").select("*").order("sort_order").order("name");
  if (error) {
    return (
      <div>
        <PageHeader title="Vehicles" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }
  const rows = (data ?? []) as V[];
  return (
    <div>
      <PageHeader title="Vehicles" subtitle="Your fleet catalogue. Pick these in a quotation to fill in the vehicle details and photo." actions={<Link href="/admin/vehicles/new/" className={btnGold}>+ Add vehicle</Link>} />
      {saved && <div className="mb-4"><Notice kind="success">Vehicle saved.</Notice></div>}
      {rows.length === 0 ? (
        <Empty title="No vehicles yet" href="/admin/vehicles/new/" cta="Add your first vehicle">
          Add each vehicle type you offer (e.g. GMC Yukon XL, Toyota Camry, Hyundai Staria) with its photo and capacity.
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => (
            <Link key={v.id} href={`/admin/vehicles/${v.id}/`} className={`overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition hover:border-gold/40 ${v.active ? "" : "opacity-60"}`}>
              <div className="flex h-40 items-center justify-center bg-slate-50">
                {v.image ? <img src={v.image} alt={v.name} className="max-h-36 max-w-[90%] object-contain" /> : <span className="text-sm text-ink/40">No photo</span>}
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">{v.category}</p>
                <p className="font-semibold text-navy">{v.name} {v.model_year}</p>
                <p className="mt-1 text-sm text-ink/60">{v.passengers} passengers · {v.large_bags} large + {v.small_bags} small bags</p>
                {v.features.length > 0 && <p className="mt-1 text-xs text-ink/50">{v.features.join(" · ")}</p>}
                {!v.active && <p className="mt-1 text-xs font-semibold text-red-600">Inactive</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
