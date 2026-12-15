"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ReceiptDocument } from "@/components/InvoiceDocument";
import type { DocSettings } from "@/components/QuoteDocument";
import { paymentMethods, splitVatInclusive } from "@/lib/invoice";
import { currencies, money, riyadhToday, toMinor, type Currency } from "@/lib/quote";
import { quickReceipt, type QuickReceiptInput } from "../invoice-actions";

const input = "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";
const label = "block text-xs font-medium text-ink/70";
const card = "rounded-2xl border border-black/5 bg-white p-5 shadow-sm";
const h2 = "mb-4 text-sm font-semibold uppercase tracking-wider text-navy/70";

export type QuickReceiptStart = Omit<QuickReceiptInput, "amount" | "paidOn"> & { amountText: string };

export default function QuickReceiptForm({ start, settings, vatPercent }: { start: QuickReceiptStart; settings: DocSettings; vatPercent: number }) {
  const router = useRouter();
  const [v, setV] = useState(start);
  const [paidOn, setPaidOn] = useState(riyadhToday);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const set = <K extends keyof QuickReceiptStart>(k: K, val: QuickReceiptStart[K]) => setV((x) => ({ ...x, [k]: val }));
  const amount = toMinor(v.amountText, v.currency);
  const split = splitVatInclusive(amount, v.includesVat ? vatPercent : 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm(`Create receipt for ${money(amount, v.currency)} received from ${v.name}?\n\nThe receipt gets a number and cannot be edited afterwards.`)) return;
    setError("");
    startTransition(async () => {
      const { amountText, ...rest } = v;
      void amountText;
      const r = await quickReceipt({ ...rest, amount, paidOn });
      if (!r.ok) return setError(r.error);
      router.push(`/admin/receipts/?created=${r.receipt}`);
    });
  };

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={submit} className="space-y-6">
        <section className={card}>
          <h2 className={h2}>Received from</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Name *
              <input required value={v.name} onChange={(e) => set("name", e.target.value)} className={input} />
            </label>
            <label className={label}>
              Company
              <input value={v.company} onChange={(e) => set("company", e.target.value)} className={input} />
            </label>
            <label className={label}>
              WhatsApp / phone
              <input value={v.phone} onChange={(e) => set("phone", e.target.value)} className={input} dir="ltr" placeholder="+966…" />
            </label>
            <label className={label}>
              Email
              <input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} className={input} dir="ltr" />
            </label>
          </div>
          <p className="mt-2 text-[11px] text-ink/50">The customer is found by phone or email, or added to Customers.</p>
        </section>

        <section className={card}>
          <h2 className={h2}>Payment</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className={label}>
              Amount received *
              <input required inputMode="decimal" value={v.amountText} onChange={(e) => set("amountText", e.target.value)} className={`${input} text-lg font-semibold tabular-nums`} placeholder="0" />
            </label>
            <label className={label}>
              Currency
              <select value={v.currency} onChange={(e) => set("currency", e.target.value as Currency)} className={input}>
                {currencies.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className={label}>
              Date
              <input type="date" required value={paidOn} onChange={(e) => setPaidOn(e.target.value)} className={input} />
            </label>
            <label className={label}>
              Method
              <select value={v.method} onChange={(e) => set("method", e.target.value)} className={input}>
                {Object.entries(paymentMethods).map(([k, m]) => <option key={k} value={k}>{m.en}</option>)}
              </select>
            </label>
            <label className={`${label} sm:col-span-2`}>
              Reference (transfer no., card slip…)
              <input value={v.reference} onChange={(e) => set("reference", e.target.value)} className={input} />
            </label>
            <label className={label}>
              Receipt language
              <select value={v.language} onChange={(e) => set("language", e.target.value as "en" | "ar")} className={input}>
                <option value="en">English</option>
                <option value="ar">Arabic</option>
              </select>
            </label>
          </div>
          {vatPercent > 0 && (
            <label className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-navy">
              <input type="checkbox" checked={v.includesVat} onChange={(e) => set("includesVat", e.target.checked)} className="mt-1" />
              <span>
                Amount includes VAT {vatPercent}%
                {v.includesVat && amount > 0 && (
                  <span className="block text-xs text-ink/60">
                    {money(split.subtotal, v.currency)} + VAT {money(split.vat, v.currency)} = {money(amount, v.currency)}
                  </span>
                )}
              </span>
            </label>
          )}
          <label className={`${label} mt-4`}>
            Payment for (trip / service) *
            <textarea required rows={3} value={v.service} onChange={(e) => set("service", e.target.value)} className={input} dir="auto" placeholder="e.g. Taxi Khobar → Bahrain, 15 Dec 2026, GMC Yukon" />
          </label>
          <label className={`${label} mt-4`}>
            Note on the receipt (optional)
            <input value={v.notes} onChange={(e) => set("notes", e.target.value)} className={input} dir="auto" placeholder="e.g. Advance payment" />
          </label>
        </section>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-black/5 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl">
          <button disabled={pending || amount <= 0} className="rounded-lg bg-navy px-5 py-2 text-sm font-semibold text-white hover:bg-navy-light disabled:opacity-60">
            {pending ? "Creating…" : `Create receipt${amount > 0 ? ` · ${money(amount, v.currency)}` : ""}`}
          </button>
          {error && <span className="text-sm text-red-700">{error}</span>}
        </div>
      </form>

      <div className="2xl:sticky 2xl:top-4 2xl:self-start">
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink/50">Preview</p>
        <div className="overflow-x-auto rounded-xl bg-slate-200 p-3">
          <div className="min-w-[720px]">
            <ReceiptDocument
              settings={settings}
              data={{
                kind: "payment",
                receiptNumber: "RCT-…",
                paidOn,
                amount,
                method: v.method,
                reference: v.reference,
                notes: v.notes,
                currency: v.currency,
                language: v.language,
                payer: v.company ? `${v.name} – ${v.company}` : v.name,
                payerPhone: v.phone,
                service: v.service,
                invoiceNumber: "INV-…",
                invoiceTotal: amount,
                totalPaid: amount,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
