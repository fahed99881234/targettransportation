import { currencies, toMajor, type Currency } from "@/lib/quote";
import type { RateCard } from "@/lib/rates";
import { dict } from "@/lib/i18n";
import { saveRate } from "../tbms-actions";
import { btnPrimary, inputCls, labelCls } from "../ui";

type Fleet = { id: string; name: string; category: string };

/** Add / edit one route price. Server component form (no client JS needed). */
export default function RateForm({ rate, fleet, defaultCurrency }: { rate?: RateCard | null; fleet: Fleet[]; defaultCurrency: Currency }) {
  const cur = (rate?.currency as Currency) ?? defaultCurrency;
  const websiteChoices = dict.en.form.vehicles.filter((v) => v !== "Not Sure");
  return (
    <form action={saveRate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="id" value={rate?.id ?? ""} />
      <label className={`${labelCls} lg:col-span-2`}>
        From *
        <input name="from_places" required defaultValue={rate?.from_places} className={inputCls} placeholder="Khobar, Al Khobar, الخبر" />
        <span className="mt-1 block font-normal text-ink/50">Separate other spellings with commas.</span>
      </label>
      <label className={`${labelCls} lg:col-span-2`}>
        To *
        <input name="to_places" required defaultValue={rate?.to_places} className={inputCls} placeholder="Bahrain, Manama, البحرين" />
      </label>
      <label className={labelCls}>
        Vehicle from fleet
        <select name="vehicle_id" defaultValue={rate?.vehicle_id ?? ""} className={inputCls}>
          <option value="">—</option>
          {fleet.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.category}</option>)}
        </select>
      </label>
      <label className={labelCls}>
        Vehicle name
        <input name="vehicle_label" list="rate-vehicles" defaultValue={rate?.vehicle_label} className={inputCls} placeholder="GMC Yukon" />
        <datalist id="rate-vehicles">
          {[...new Set([...websiteChoices, ...fleet.map((f) => f.name)])].map((v) => <option key={v} value={v} />)}
        </datalist>
        <span className="mt-1 block font-normal text-ink/50">Same name as the website form choice, so requests match.</span>
      </label>
      <label className={labelCls}>
        Trip
        <select name="trip_type" defaultValue={rate?.trip_type ?? "one_way"} className={inputCls}>
          <option value="one_way">One way</option>
          <option value="round_trip">Round trip</option>
        </select>
      </label>
      <label className={labelCls}>
        Currency
        <select name="currency" defaultValue={cur} className={inputCls}>
          {currencies.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className={labelCls}>
        Customer price *
        <input name="price" required inputMode="decimal" defaultValue={rate ? toMajor(Number(rate.price_minor), cur) : ""} className={inputCls} placeholder="300" dir="ltr" />
      </label>
      <label className={labelCls}>
        Internal cost <span className="font-normal text-ink/50">(staff only)</span>
        <input name="cost" inputMode="decimal" defaultValue={rate && rate.cost_minor ? toMajor(Number(rate.cost_minor), cur) : ""} className={inputCls} dir="ltr" />
      </label>
      <label className={`${labelCls} lg:col-span-2`}>
        Note (staff only)
        <input name="notes" defaultValue={rate?.notes ?? ""} className={inputCls} placeholder="e.g. includes causeway fees" />
      </label>
      <div className="flex flex-wrap items-center gap-5 lg:col-span-3">
        <label className="flex items-center gap-2 text-sm text-navy">
          <input type="checkbox" name="both_ways" defaultChecked={rate?.both_ways ?? true} /> Same price both directions
        </label>
        <label className="flex items-center gap-2 text-sm text-navy">
          <input type="checkbox" name="active" defaultChecked={rate?.active ?? true} /> Active
        </label>
      </div>
      <div className="text-end">
        <button className={btnPrimary}>{rate ? "Save price" : "Add price"}</button>
      </div>
    </form>
  );
}
