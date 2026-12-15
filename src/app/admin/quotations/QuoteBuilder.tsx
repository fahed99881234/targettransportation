"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import QuoteDocument from "@/components/QuoteDocument";
import {
  borderPoints,
  countries,
  currencies,
  defaultDocuments,
  emptyOption,
  journeyTypes,
  lineKinds,
  money,
  optionTotals,
  toMajor,
  toMinor,
  tripTypes,
  uid,
  vehicleArrangements,
  type Currency,
  type FareLine,
  type LineKind,
  type QuoteInput,
  type VehicleOption,
} from "@/lib/quote";
import { lookupRates, saveQuotation, searchCustomers, type CustomerHit, type RateSuggestion } from "../tbms-actions";
import { uploadImage } from "../actions";
import type { BuilderSettings } from "./load";

export type CatalogVehicle = {
  id: string;
  name: string;
  category: string;
  model_year: string | null;
  image: string | null;
  passengers: number;
  large_bags: number;
  small_bags: number;
  features: string[];
  description: string | null;
};

type Props = {
  id: string | null;
  number: string;
  revision: number;
  issued: string;
  locked: boolean;
  initial: QuoteInput;
  vehicles: CatalogVehicle[];
  settings: BuilderSettings;
};

const input =
  "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30 disabled:bg-slate-50";
const label = "block text-xs font-medium text-ink/70";
const box = "rounded-2xl border border-black/5 bg-white p-5 shadow-sm";
const h2 = "mb-4 text-sm font-semibold uppercase tracking-wider text-navy/70";

const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

/** Money field: shows major units, stores minor units. */
function MoneyInput({ value, currency, onChange, className = input, placeholder }: { value: number; currency: Currency; onChange: (minor: number) => void; className?: string; placeholder?: string }) {
  const [text, setText] = useState(value ? toMajor(value, currency) : "");
  return (
    <input
      inputMode="decimal"
      value={text}
      placeholder={placeholder ?? "0"}
      onChange={(e) => {
        const v = e.target.value.replace(/[^\d.]/g, "");
        setText(v);
        onChange(toMinor(v || "0", currency));
      }}
      className={className}
      dir="ltr"
    />
  );
}

export default function QuoteBuilder({ id, number, revision, issued, locked, initial, vehicles, settings }: Props) {
  const router = useRouter();
  const [q, setQ] = useState<QuoteInput>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [saving, startSave] = useTransition();
  const [showPreview, setShowPreview] = useState(true);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (patch: Partial<QuoteInput>) => {
    setQ((p) => ({ ...p, ...patch }));
    setDirty(true);
  };
  const setJourney = (patch: Partial<QuoteInput["journey"]>) => update({ journey: { ...q.journey, ...patch } });
  const setBorder = (patch: Partial<QuoteInput["crossBorder"]>) => update({ crossBorder: { ...q.crossBorder, ...patch } });
  const setCustomer = (patch: Partial<QuoteInput["customer"]>) => update({ customer: { ...q.customer, ...patch } });
  const setOption = (oid: string, patch: Partial<VehicleOption>) =>
    update({ options: q.options.map((o) => (o.id === oid ? { ...o, ...patch } : patch.recommended ? { ...o, recommended: false } : o)) });

  const crossBorderSuggested = q.journey.pickupCountry !== q.journey.destCountry;

  function save() {
    setMsg(null);
    startSave(async () => {
      const res = await saveQuotation(id, q);
      if (!res.ok) {
        setMsg({ kind: "error", text: res.error });
        return;
      }
      setDirty(false);
      setMsg({ kind: "ok", text: res.message ?? "Saved." });
      if (!id && res.id) router.replace(`/admin/quotations/${res.id}/`);
      else router.refresh();
    });
  }

  const docData = useMemo(
    () => ({
      number: number || "QT-…",
      revision,
      issued,
      validUntil: q.validUntil,
      language: q.language,
      currency: q.currency,
      tripType: q.tripType,
      journeyType: q.journeyType,
      customer: { name: q.customer.name, company: q.customer.company, email: q.customer.email, phone: q.customer.phone },
      journey: q.journey,
      crossBorder: q.crossBorder,
      options: q.options,
      vatPercent: Number(q.vatPercent) || 0,
      inclusions: q.inclusions,
      exclusions: q.exclusions,
      terms: q.terms,
      customerNotes: q.customerNotes,
    }),
    [q, number, revision, issued]
  );

  return (
    <div className={showPreview ? "grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}>
      <div className="min-w-0 space-y-6">
        {locked && (
          <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            This quotation is converted to a booking and can no longer be edited. Use <b>Duplicate</b> to make a new one.
          </p>
        )}
        <fieldset disabled={locked} className="min-w-0 space-y-6">
          <CustomerSection q={q} setCustomer={setCustomer} />

          {/* Journey */}
          <section className={box}>
            <h2 className={h2}>Journey</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className={label}>
                Trip type
                <select value={q.tripType} onChange={(e) => update({ tripType: e.target.value as QuoteInput["tripType"] })} className={input}>
                  {Object.entries(tripTypes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className={`${label} sm:col-span-2`}>
                Service
                <select value={q.journeyType} onChange={(e) => update({ journeyType: e.target.value })} className={input}>
                  <option value="">—</option>
                  {journeyTypes.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {(["pickup", "dest"] as const).map((side) => (
                <div key={side} className="rounded-xl bg-slate-50 p-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gold-dark">{side === "pickup" ? "Pickup" : "Destination"}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className={label}>
                      Country
                      <input
                        list="tbms-countries"
                        value={q.journey[`${side}Country`]}
                        onChange={(e) => setJourney({ [`${side}Country`]: e.target.value })}
                        className={input}
                      />
                    </label>
                    <label className={label}>
                      City
                      <input value={q.journey[`${side}City`]} onChange={(e) => setJourney({ [`${side}City`]: e.target.value })} className={input} placeholder={side === "pickup" ? "e.g. Riyadh" : "e.g. Dubai"} />
                    </label>
                    <label className={`${label} sm:col-span-2`}>
                      Address / hotel / terminal
                      <input value={q.journey[`${side}Address`]} onChange={(e) => setJourney({ [`${side}Address`]: e.target.value })} className={input} />
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <datalist id="tbms-countries">{countries.map((c) => <option key={c} value={c} />)}</datalist>

            {q.tripType === "multi_city" && (
              <label className={`${label} mt-4`}>
                Stops in order (one per line)
                <textarea rows={3} value={q.journey.stops.join("\n")} onChange={(e) => setJourney({ stops: e.target.value.split("\n") })} onBlur={(e) => setJourney({ stops: lines(e.target.value) })} className={input} />
              </label>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className={label}>
                Pickup date
                <input type="date" value={q.journey.pickupDate} onChange={(e) => setJourney({ pickupDate: e.target.value })} className={input} />
              </label>
              <label className={label}>
                Pickup time (24h)
                <input type="time" value={q.journey.pickupTime} onChange={(e) => setJourney({ pickupTime: e.target.value })} className={input} />
              </label>
              {q.tripType !== "one_way" && (
                <>
                  <label className={label}>
                    Return date
                    <input type="date" value={q.journey.returnDate} onChange={(e) => setJourney({ returnDate: e.target.value })} className={input} />
                  </label>
                  <label className={label}>
                    Return time
                    <input type="time" value={q.journey.returnTime} onChange={(e) => setJourney({ returnTime: e.target.value })} className={input} />
                  </label>
                </>
              )}
              <label className={label}>
                Passengers
                <input type="number" min={0} value={q.journey.passengers} onChange={(e) => setJourney({ passengers: Number(e.target.value) })} className={input} />
              </label>
              <label className={label}>
                Luggage (bags)
                <input type="number" min={0} value={q.journey.luggage} onChange={(e) => setJourney({ luggage: Number(e.target.value) })} className={input} />
              </label>
              <label className={label}>
                Flight number
                <input value={q.journey.flightNumber} onChange={(e) => setJourney({ flightNumber: e.target.value })} className={input} placeholder="optional" />
              </label>
              <label className={label}>
                Flight arrival
                <input value={q.journey.flightArrival} onChange={(e) => setJourney({ flightArrival: e.target.value })} className={input} placeholder="optional, e.g. 14:35" />
              </label>
              <label className={`${label} sm:col-span-2`}>
                Child seats
                <input value={q.journey.childSeats} onChange={(e) => setJourney({ childSeats: e.target.value })} className={input} placeholder="e.g. 1 infant seat, 1 booster" />
              </label>
              <label className={`${label} sm:col-span-2`}>
                Special requests (shown to customer)
                <input value={q.journey.specialRequests} onChange={(e) => setJourney({ specialRequests: e.target.value })} className={input} />
              </label>
            </div>
          </section>

          {/* Cross-border */}
          <section className={box}>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={q.crossBorder.enabled} onChange={(e) => setBorder({ enabled: e.target.checked })} className="h-4 w-4 accent-[#0f172a]" />
              <span className="text-sm font-semibold uppercase tracking-wider text-navy/70">Cross-border journey</span>
              {crossBorderSuggested && !q.crossBorder.enabled && <span className="text-xs text-amber-700">Pickup and destination are in different countries</span>}
            </label>
            {q.crossBorder.enabled && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className={label}>
                  Border crossing
                  <input list="tbms-borders" value={q.crossBorder.borderPoint} onChange={(e) => setBorder({ borderPoint: e.target.value })} className={input} />
                  <datalist id="tbms-borders">{borderPoints.map((b) => <option key={b} value={b} />)}</datalist>
                </label>
                <label className={label}>
                  Vehicle arrangement (shown on PDF)
                  <select value={q.crossBorder.arrangement} onChange={(e) => setBorder({ arrangement: e.target.value as QuoteInput["crossBorder"]["arrangement"] })} className={input}>
                    {Object.entries(vehicleArrangements).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label className={label}>
                  Border meeting point
                  <input value={q.crossBorder.meetingPoint} onChange={(e) => setBorder({ meetingPoint: e.target.value })} className={input} placeholder="If the vehicle changes at the border" />
                </label>
                <label className={label}>
                  Estimated journey duration
                  <input value={q.crossBorder.estimatedDuration} onChange={(e) => setBorder({ estimatedDuration: e.target.value })} className={input} placeholder="e.g. about 10–12 hours incl. border" />
                </label>
                <label className={label}>
                  Border charges
                  <select value={q.crossBorder.borderCharges} onChange={(e) => setBorder({ borderCharges: e.target.value as QuoteInput["crossBorder"]["borderCharges"] })} className={input}>
                    <option value="">Don&apos;t mention</option>
                    <option value="included">Included in the price</option>
                    <option value="excluded">Not included</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-navy">
                  <input type="checkbox" checked={q.crossBorder.disclaimer} onChange={(e) => setBorder({ disclaimer: e.target.checked })} className="h-4 w-4" />
                  Show immigration / border waiting disclaimer
                </label>
                <label className={`${label} sm:col-span-2`}>
                  Required travel documents (one per line)
                  <textarea
                    rows={3}
                    defaultValue={(q.crossBorder.documents.length ? q.crossBorder.documents : defaultDocuments).join("\n")}
                    onChange={(e) => setBorder({ documents: lines(e.target.value) })}
                    className={input}
                  />
                </label>
              </div>
            )}
          </section>

          {/* Vehicle options */}
          <section className={box}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-navy/70">Vehicle options &amp; pricing</h2>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="flex items-center gap-2 text-xs text-ink/70">
                  Currency
                  <select value={q.currency} onChange={(e) => update({ currency: e.target.value as Currency })} className="rounded-lg border border-black/10 px-2 py-1 text-sm">
                    {currencies.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-xs text-ink/70">
                  VAT %
                  <input type="number" min={0} max={100} step="0.01" value={q.vatPercent} onChange={(e) => update({ vatPercent: Number(e.target.value) })} className="w-20 rounded-lg border border-black/10 px-2 py-1 text-sm" />
                </label>
              </div>
            </div>
            <div className="space-y-5">
              {q.options.map((o, i) => (
                <OptionEditor
                  key={o.id + q.currency}
                  o={o}
                  index={i}
                  count={q.options.length}
                  currency={q.currency}
                  vat={Number(q.vatPercent) || 0}
                  minMargin={settings.minMarginPercent}
                  route={{
                    from: [q.journey.pickupAddress, q.journey.pickupCity, q.journey.pickupCountry].filter(Boolean).join(", "),
                    to: [q.journey.destAddress, q.journey.destCity, q.journey.destCountry].filter(Boolean).join(", "),
                    tripType: q.tripType,
                  }}
                  vehicles={vehicles}
                  set={(patch) => setOption(o.id, patch)}
                  remove={() => update({ options: q.options.filter((x) => x.id !== o.id) })}
                  move={(d) => {
                    const arr = [...q.options];
                    const [x] = arr.splice(i, 1);
                    arr.splice(i + d, 0, x);
                    update({ options: arr });
                  }}
                />
              ))}
            </div>
            {q.options.length < 4 && (
              <button
                type="button"
                onClick={() => update({ options: [...q.options, emptyOption(["Standard", "Premium", "VIP", "Option 4"][q.options.length])] })}
                className="mt-4 w-full rounded-xl border-2 border-dashed border-black/10 py-3 text-sm font-medium text-navy hover:border-gold hover:bg-cream"
              >
                + Add another vehicle option
              </button>
            )}
          </section>

          {/* Document */}
          <section className={box}>
            <h2 className={h2}>Document</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className={label}>
                Language
                <select
                  value={q.language}
                  onChange={(e) => {
                    const language = e.target.value as "en" | "ar";
                    const from = settings.defaults[q.language];
                    const to = settings.defaults[language];
                    const same = (a: string[], b: string[]) => a.join("\n") === b.join("\n");
                    // Swap the default texts to the new language, unless they were edited.
                    update({
                      language,
                      inclusions: same(q.inclusions, from.inclusions) ? to.inclusions : q.inclusions,
                      exclusions: same(q.exclusions, from.exclusions) ? to.exclusions : q.exclusions,
                      terms: same(q.terms, from.terms) ? to.terms : q.terms,
                    });
                  }}
                  className={input}
                >
                  <option value="en">English</option>
                  <option value="ar">العربية (Arabic)</option>
                </select>
              </label>
              <label className={label}>
                Valid until
                <input type="date" value={q.validUntil} onChange={(e) => update({ validUntil: e.target.value })} className={input} />
              </label>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <label className={label}>
                Included services (one per line)
                <textarea key={"inc" + q.language} rows={4} defaultValue={q.inclusions.join("\n")} onChange={(e) => update({ inclusions: lines(e.target.value) })} className={input} />
              </label>
              <label className={label}>
                Not included (one per line)
                <textarea key={"exc" + q.language} rows={4} defaultValue={q.exclusions.join("\n")} onChange={(e) => update({ exclusions: lines(e.target.value) })} className={input} />
              </label>
              <label className={`${label} lg:col-span-2`}>
                Terms &amp; conditions (one per line)
                <textarea key={"trm" + q.language} rows={4} defaultValue={q.terms.join("\n")} onChange={(e) => update({ terms: lines(e.target.value) })} className={input} />
              </label>
              <label className={label}>
                Notes for the customer <span className="text-ink/45">(on the PDF)</span>
                <textarea rows={4} value={q.customerNotes} onChange={(e) => update({ customerNotes: e.target.value })} className={input} />
              </label>
              <label className={label}>
                Internal notes <span className="font-semibold text-red-700">(staff only, never on the PDF)</span>
                <textarea rows={4} value={q.internalNotes} onChange={(e) => update({ internalNotes: e.target.value })} className={`${input} bg-amber-50/40`} placeholder="e.g. Customer wants only GMC Yukon. Driver must speak English. Price approved by manager." />
              </label>
            </div>
          </section>
        </fieldset>

        {/* Save bar */}
        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:shadow-lg">
          {!locked && (
            <button type="button" onClick={save} disabled={saving} className="rounded-lg bg-navy px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-light disabled:opacity-60">
              {saving ? "Saving…" : id ? "Save changes" : "Create quotation"}
            </button>
          )}
          <button type="button" onClick={() => setShowPreview((v) => !v)} className="rounded-lg border border-black/10 px-4 py-2.5 text-sm text-navy hover:bg-cream">
            {showPreview ? "Hide preview" : "Show preview"}
          </button>
          {dirty && !msg && <span className="text-xs text-amber-700">Unsaved changes</span>}
          {msg && <span className={`text-sm ${msg.kind === "ok" ? "text-green-700" : "text-red-700"}`} role={msg.kind === "error" ? "alert" : undefined}>{msg.text}</span>}
        </div>
      </div>

      {showPreview && (
        <div className="min-w-0">
          <div className="sticky top-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink/50">Live preview — what the customer sees</p>
            <div className="max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl bg-slate-200/70 p-3">
              <QuoteDocument data={docData} settings={settings} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ───────────── Customer ─────────────

function CustomerSection({ q, setCustomer }: { q: QuoteInput; setCustomer: (p: Partial<QuoteInput["customer"]>) => void }) {
  const [term, setTerm] = useState("");
  const [hits, setHits] = useState<CustomerHit[]>([]);
  const [searching, startSearch] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const c = q.customer;

  const find = (v: string) => {
    setTerm(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => startSearch(async () => setHits(v.trim().length >= 2 ? await searchCustomers(v) : [])), 250);
  };

  return (
    <section className={box}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-navy/70">Customer</h2>
        {c.id ? (
          <span className="flex items-center gap-3 text-xs">
            <span className="rounded-full bg-green-100 px-2.5 py-0.5 font-medium text-green-800">Existing customer</span>
            <button type="button" onClick={() => setCustomer({ id: null, name: "", company: "", email: "", phone: "", type: "individual" })} className="text-ink/60 hover:underline">
              Change
            </button>
          </span>
        ) : (
          <span className="text-xs text-ink/50">New customers are matched by WhatsApp number or email, so no duplicates are made.</span>
        )}
      </div>

      {!c.id && (
        <div className="relative mb-4">
          <input value={term} onChange={(e) => find(e.target.value)} placeholder="Search existing customer: name, phone, email or CU-number" className={input} />
          {searching && <span className="absolute end-3 top-3 text-xs text-ink/40">…</span>}
          {hits.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-black/10 bg-white shadow-lg">
              {hits.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomer({ id: h.id, name: h.name, company: h.company ?? "", email: h.email ?? "", phone: h.phone ?? "", type: h.type as QuoteInput["customer"]["type"] });
                      setHits([]);
                      setTerm("");
                    }}
                    className="flex w-full flex-wrap items-center gap-x-3 px-4 py-2 text-left text-sm hover:bg-cream"
                  >
                    <span className="font-medium text-navy">{h.name || "—"}</span>
                    {h.vip && <span className="rounded bg-gold/20 px-1.5 text-xs text-gold-dark">VIP</span>}
                    {h.blocked && <span className="rounded bg-red-100 px-1.5 text-xs text-red-700">Restricted</span>}
                    <span className="text-xs text-ink/55">{[h.code, h.phone, h.email, h.company].filter(Boolean).join(" · ")}</span>
                    <span className="ms-auto text-xs text-ink/45">{h.quotes} quotes</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className={label}>
          Full name *
          <input value={c.name} onChange={(e) => setCustomer({ name: e.target.value })} className={input} />
        </label>
        <label className={label}>
          WhatsApp (with country code)
          <input value={c.phone} onChange={(e) => setCustomer({ phone: e.target.value })} className={input} placeholder="+966 5…" dir="ltr" />
        </label>
        <label className={label}>
          Email
          <input type="email" value={c.email} onChange={(e) => setCustomer({ email: e.target.value })} className={input} />
        </label>
        <label className={label}>
          Company (optional)
          <input value={c.company} onChange={(e) => setCustomer({ company: e.target.value })} className={input} />
        </label>
        <label className={label}>
          Customer type
          <select value={c.type} onChange={(e) => setCustomer({ type: e.target.value as QuoteInput["customer"]["type"] })} className={input}>
            <option value="individual">Individual</option>
            <option value="corporate">Corporate</option>
            <option value="agency">Travel agency</option>
            <option value="hotel">Hotel</option>
          </select>
        </label>
      </div>
    </section>
  );
}

// ───────────── One vehicle option ─────────────

function OptionEditor({
  o,
  index,
  count,
  currency,
  vat,
  minMargin,
  route,
  vehicles,
  set,
  remove,
  move,
}: {
  o: VehicleOption;
  index: number;
  count: number;
  currency: Currency;
  vat: number;
  minMargin: number;
  route: { from: string; to: string; tripType: string };
  vehicles: CatalogVehicle[];
  set: (p: Partial<VehicleOption>) => void;
  remove: () => void;
  move: (d: -1 | 1) => void;
}) {
  const t = optionTotals(o, vat);
  const [uploading, setUploading] = useState(false);
  const [rates, setRates] = useState<RateSuggestion[] | null>(null);
  const [looking, startLookup] = useTransition();
  const applyRate = (r: RateSuggestion) => {
    const base = o.lines.find((l) => l.kind === "base");
    const lines = base
      ? o.lines.map((l) => (l.id === base.id ? { ...l, amount: r.amount, qty: undefined, percent: undefined } : l))
      : [{ id: uid(), kind: "base" as const, label: lineKinds.base, amount: r.amount }, ...o.lines];
    set({ lines, internalCost: r.cost || o.internalCost });
    setRates(null);
  };
  const findRate = () =>
    startLookup(async () => {
      const found = await lookupRates({ ...route, vehicle: o.vehicleName || o.category, vehicleId: o.vehicleId ?? null });
      const same = found.filter((r) => r.currency === currency);
      if (same.length === 1) applyRate(same[0]);
      else setRates(found);
    });
  const lowMargin = t.margin !== null && o.internalCost > 0 && t.margin * 100 < minMargin;
  const loss = o.internalCost > 0 && t.profit < 0;
  const setLine = (lid: string, p: Partial<FareLine>) => set({ lines: o.lines.map((l) => (l.id === lid ? { ...l, ...p } : l)) });

  return (
    <div className={`rounded-xl border p-4 ${o.recommended ? "border-gold bg-cream/40" : "border-black/10"}`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{index + 1}</span>
        <input value={o.title} onChange={(e) => set({ title: e.target.value })} className="w-40 rounded-lg border border-black/10 px-3 py-1.5 text-sm font-semibold text-navy" aria-label="Option title" />
        <label className="flex items-center gap-1.5 text-xs text-navy">
          <input type="radio" checked={o.recommended} onChange={() => set({ recommended: true })} /> Recommended
        </label>
        <label className="flex items-center gap-1.5 text-xs text-navy">
          <input type="checkbox" checked={o.showInPdf} onChange={(e) => set({ showInPdf: e.target.checked })} /> Show on PDF
        </label>
        <div className="ms-auto flex items-center gap-1 text-xs">
          <button type="button" disabled={index === 0} onClick={() => move(-1)} className="rounded px-2 py-1 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">↑</button>
          <button type="button" disabled={index === count - 1} onClick={() => move(1)} className="rounded px-2 py-1 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">↓</button>
          {count > 1 && (
            <button type="button" onClick={() => confirm("Remove this vehicle option?") && remove()} className="rounded px-2 py-1 text-red-600 hover:bg-red-50">
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={`${label} sm:col-span-2`}>
          From fleet
          <select
            value={o.vehicleId ?? ""}
            onChange={(e) => {
              const v = vehicles.find((x) => x.id === e.target.value);
              if (!v) return set({ vehicleId: null });
              set({
                vehicleId: v.id,
                vehicleName: [v.name, v.model_year].filter(Boolean).join(" "),
                category: v.category,
                image: v.image ?? "",
                passengers: v.passengers,
                largeBags: v.large_bags,
                smallBags: v.small_bags,
                features: v.features,
                description: v.description ?? "",
              });
            }}
            className={input}
          >
            <option value="">{vehicles.length ? "Choose a vehicle…" : "No vehicles yet — add them under Vehicles"}</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.name} · {v.category} · {v.passengers} pax</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Vehicle name
          <input value={o.vehicleName} onChange={(e) => set({ vehicleName: e.target.value })} className={input} placeholder="GMC Yukon XL" />
        </label>
        <label className={label}>
          Category
          <input value={o.category} onChange={(e) => set({ category: e.target.value })} className={input} placeholder="Premium SUV" />
        </label>
        <label className={label}>
          Passengers
          <input type="number" min={0} value={o.passengers} onChange={(e) => set({ passengers: Number(e.target.value) })} className={input} />
        </label>
        <label className={label}>
          Large bags
          <input type="number" min={0} value={o.largeBags} onChange={(e) => set({ largeBags: Number(e.target.value) })} className={input} />
        </label>
        <label className={label}>
          Small bags
          <input type="number" min={0} value={o.smallBags} onChange={(e) => set({ smallBags: Number(e.target.value) })} className={input} />
        </label>
        <label className={label}>
          Features (comma separated)
          <input defaultValue={o.features.join(", ")} onChange={(e) => set({ features: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} className={input} placeholder="AC, Wi-Fi" />
        </label>
        <div className={`${label} sm:col-span-2`}>
          Image
          <div className="mt-1 flex items-center gap-2">
            <input value={o.image ?? ""} onChange={(e) => set({ image: e.target.value })} className={`${input} mt-0`} placeholder="https://…" />
            <label className="shrink-0 cursor-pointer rounded-lg border border-black/10 px-3 py-2 text-xs text-navy hover:bg-cream">
              {uploading ? "…" : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUploading(true);
                  const fd = new FormData();
                  fd.append("file", f);
                  const r = await uploadImage(fd);
                  setUploading(false);
                  if (r.url) set({ image: r.url });
                  else alert(r.error);
                }}
              />
            </label>
          </div>
        </div>
        <label className={`${label} sm:col-span-2`}>
          Option inclusions (one per line, shown under this vehicle)
          <textarea rows={2} defaultValue={o.inclusions.join("\n")} onChange={(e) => set({ inclusions: lines(e.target.value) })} className={input} placeholder="Meet & greet with name sign" />
        </label>
      </div>

      {/* Fare lines */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs text-ink/55">
            <tr>
              <th className="pb-1 font-medium">Charge</th>
              <th className="pb-1 font-medium">Text on PDF</th>
              <th className="w-16 pb-1 font-medium">Qty</th>
              <th className="w-28 pb-1 font-medium">Amount ({currency})</th>
              <th className="w-20 pb-1 font-medium">or %</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {o.lines.map((l) => (
              <tr key={l.id}>
                <td className="py-1 pe-2">
                  <select
                    value={l.kind}
                    onChange={(e) => {
                      const kind = e.target.value as LineKind;
                      setLine(l.id, { kind, label: l.label === lineKinds[l.kind] || !l.label ? lineKinds[kind] : l.label });
                    }}
                    className="w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm"
                  >
                    {Object.entries(lineKinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="py-1 pe-2">
                  <input value={l.label} onChange={(e) => setLine(l.id, { label: e.target.value })} className="w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm" />
                </td>
                <td className="py-1 pe-2">
                  <input type="number" min={1} value={l.qty ?? 1} disabled={!!l.percent} onChange={(e) => setLine(l.id, { qty: Number(e.target.value) })} className="w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm disabled:opacity-40" />
                </td>
                <td className="py-1 pe-2">
                  {l.percent ? (
                    <span className="block px-2 text-xs text-ink/50">{money(t.lines.find((x) => x.id === l.id)?.amount ?? 0, currency)}</span>
                  ) : (
                    <MoneyInput value={l.amount} currency={currency} onChange={(amount) => setLine(l.id, { amount })} className="w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm" />
                  )}
                </td>
                <td className="py-1 pe-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={l.percent ?? ""}
                    placeholder="—"
                    disabled={l.kind === "base"}
                    onChange={(e) => setLine(l.id, { percent: Number(e.target.value) || undefined, amount: 0 })}
                    className="w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm disabled:opacity-40"
                  />
                </td>
                <td className="py-1 text-end">
                  {o.lines.length > 1 && (
                    <button type="button" onClick={() => set({ lines: o.lines.filter((x) => x.id !== l.id) })} className="px-1 text-red-500 hover:text-red-700" aria-label="Remove line">
                      ×
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900">
          <button type="button" onClick={findRate} disabled={looking} className="font-semibold underline-offset-2 hover:underline disabled:opacity-50">
            {looking ? "Looking up…" : "↻ Price from rate list"}
          </button>
          {rates && rates.length === 0 && <span className="ms-2">No price for this route{o.vehicleName ? " and vehicle" : ""} in Pricing.</span>}
          {rates && rates.length > 0 && (
            <span className="ms-2 inline-flex flex-wrap gap-2">
              {rates.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={r.currency !== currency}
                  onClick={() => applyRate(r)}
                  title={r.currency !== currency ? `Price is in ${r.currency}; change the quotation currency first` : r.note ?? ""}
                  className="rounded-full border border-sky-200 bg-white px-2.5 py-0.5 hover:bg-sky-100 disabled:opacity-50"
                >
                  {r.vehicle}: {money(r.amount, r.currency as Currency)}
                </button>
              ))}
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["return", "stop", "waiting", "child_seat", "night", "border", "discount"] as LineKind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => set({ lines: [...o.lines, { id: uid(), kind: k, label: lineKinds[k], amount: 0 }] })}
              className="rounded-full border border-black/10 px-3 py-1 text-xs text-navy hover:bg-cream"
            >
              + {lineKinds[k]}
            </button>
          ))}
        </div>
      </div>

      {/* Totals + internal */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <Row k="Charges" v={money(t.charges, currency)} />
          {t.discount > 0 && <Row k="Discount" v={"− " + money(t.discount, currency)} cls="text-green-700" />}
          <Row k="Subtotal" v={money(t.subtotal, currency)} />
          {vat > 0 && <Row k={`VAT ${vat}%`} v={money(t.vat, currency)} />}
          <Row k="Customer pays" v={money(t.total, currency)} cls="mt-1 border-t border-black/10 pt-1 text-base font-bold text-navy" />
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-sm">
          <p className="text-xs font-semibold text-amber-900">Staff only — never on the PDF</p>
          <label className="mt-2 flex items-center justify-between gap-3 text-xs text-ink/70">
            Internal cost (driver, fuel, border…)
            <MoneyInput value={o.internalCost} currency={currency} onChange={(internalCost) => set({ internalCost })} className="w-28 rounded-lg border border-black/10 bg-white px-2 py-1 text-sm" />
          </label>
          {o.internalCost > 0 && (
            <p className={`mt-2 text-sm font-semibold ${loss ? "text-red-700" : lowMargin ? "text-amber-800" : "text-green-800"}`}>
              Profit {money(t.profit, currency)} · margin {t.margin === null ? "—" : Math.round(t.margin * 100) + "%"}
              {loss ? " — below cost!" : lowMargin ? ` — below your ${minMargin}% minimum` : ""}
            </p>
          )}
          <input value={o.internalNotes} onChange={(e) => set({ internalNotes: e.target.value })} placeholder="Internal note for this vehicle" className="mt-2 w-full rounded-lg border border-black/10 bg-white px-2 py-1 text-sm" />
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, cls = "" }: { k: string; v: string; cls?: string }) {
  return (
    <div className={`flex justify-between gap-3 py-0.5 ${cls}`}>
      <span>{k}</span>
      <span>{v}</span>
    </div>
  );
}
