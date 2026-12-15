import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase";
import { ConfirmButton } from "../../bookings/BookingControls";
import { deleteVehicle, saveVehicle } from "../../tbms-actions";
import { btnPrimary, Card, inputCls, labelCls, Notice } from "../../ui";
import ImageField from "./ImageField";

const featureList = ["AC", "Wi-Fi", "Child seat available", "Leather seats", "USB charging", "Bottled water", "Phone charger", "Extra legroom"];
const categories = ["Sedan", "Business sedan", "SUV", "Premium SUV", "VIP SUV", "Van", "Minibus", "Bus"];

export default async function VehiclePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("vehicles");
  const { id } = await params;
  const { error } = await searchParams;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  let v: Record<string, unknown> | null = null;
  if (!isNew) {
    const { data } = await adminDb().from("vehicles").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    v = data;
  }
  const features = (v?.features as string[]) ?? ["AC"];

  return (
    <div className="max-w-3xl">
      <Link href="/admin/vehicles/" className="text-sm text-ink/60 hover:underline">← All vehicles</Link>
      <h1 className="mb-6 mt-1 text-2xl font-bold">{isNew ? "Add vehicle" : String(v!.name)}</h1>
      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      <Card>
        <form action={saveVehicle} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={isNew ? "" : id} />
          <label className={labelCls}>
            Vehicle name / model *
            <input name="name" required defaultValue={(v?.name as string) ?? ""} className={inputCls} placeholder="GMC Yukon XL" />
          </label>
          <label className={labelCls}>
            Category
            <input name="category" list="veh-cats" defaultValue={(v?.category as string) ?? "SUV"} className={inputCls} />
            <datalist id="veh-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label className={labelCls}>
            Model year
            <input name="model_year" defaultValue={(v?.model_year as string) ?? ""} className={inputCls} placeholder="2024" />
          </label>
          <label className={labelCls}>
            Sort order
            <input name="sort_order" type="number" defaultValue={(v?.sort_order as number) ?? 100} className={inputCls} />
          </label>
          <label className={labelCls}>
            Passengers
            <input name="passengers" type="number" min={0} defaultValue={(v?.passengers as number) ?? 4} className={inputCls} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Large bags
              <input name="large_bags" type="number" min={0} defaultValue={(v?.large_bags as number) ?? 2} className={inputCls} />
            </label>
            <label className={labelCls}>
              Small bags
              <input name="small_bags" type="number" min={0} defaultValue={(v?.small_bags as number) ?? 2} className={inputCls} />
            </label>
          </div>
          <div className="sm:col-span-2">
            <ImageField name="image" defaultValue={(v?.image as string) ?? ""} />
          </div>
          <fieldset className="sm:col-span-2">
            <legend className={labelCls}>Features (shown on quotations)</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {[...new Set([...featureList, ...features])].map((f) => (
                <label key={f} className="flex items-center gap-2 rounded-lg border border-black/10 px-3 py-1.5 text-sm text-navy">
                  <input type="checkbox" name="features" value={f} defaultChecked={features.includes(f)} /> {f}
                </label>
              ))}
            </div>
          </fieldset>
          <label className={`${labelCls} sm:col-span-2`}>
            Description (customer-facing)
            <textarea name="description" rows={2} defaultValue={(v?.description as string) ?? ""} className={inputCls} />
          </label>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:col-span-2">
            <p className="text-xs font-semibold text-amber-900">Staff only — never shown on quotations</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className={labelCls}>
                Registration plate
                <input name="plate" defaultValue={(v?.plate as string) ?? ""} className={inputCls} />
              </label>
              <label className={labelCls}>
                Internal notes
                <input name="internal_notes" defaultValue={(v?.internal_notes as string) ?? ""} className={inputCls} />
              </label>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-navy">
            <input type="checkbox" name="active" defaultChecked={v ? Boolean(v.active) : true} /> Active (available in quotations)
          </label>
          <div className="text-end">
            <button className={btnPrimary}>{isNew ? "Add vehicle" : "Save vehicle"}</button>
          </div>
        </form>
        {!isNew && (
          <form action={deleteVehicle} className="mt-4 border-t border-black/5 pt-3 text-end">
            <input type="hidden" name="id" value={id} />
            <ConfirmButton message="Delete this vehicle? Existing quotations keep their copy of the details." className="text-xs text-red-600 hover:underline">Delete vehicle</ConfirmButton>
          </form>
        )}
      </Card>
    </div>
  );
}
