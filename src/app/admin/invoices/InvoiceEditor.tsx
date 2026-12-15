"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { DocSettings } from "@/components/QuoteDocument";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { emptyItem, invoiceTotals, type BillTo, type InvoiceInput, type InvoiceItem } from "@/lib/invoice";
import { currencies, money, toMajor, toMinor, type Currency } from "@/lib/quote";
import { issueInvoice, saveInvoiceDraft } from "../invoice-actions";

const input = "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";
const label = "block text-xs font-medium text-ink/70";
const card = "rounded-2xl border border-black/5 bg-white p-5 shadow-sm";
const h2 = "mb-4 text-sm font-semibold uppercase tracking-wider text-navy/70";

/** Price field that keeps what the user types (e.g. "12.") until they leave the field. */
function PriceInput({ value, currency, onChange }: { value: number; currency: Currency; onChange: (minor: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      inputMode="decimal"
      value={text ?? (value ? toMajor(value, currency) : "")}
      onChange={(e) => {
        setText(e.target.value);
        onChange(toMinor(e.target.value, currency));
      }}
      onBlur={() => setText(null)}
      placeholder="0"
      className={`${input} text-end tabular-nums`}
    />
  );
}

export default function InvoiceEditor({ id, initial, settings, defaultDueDays }: { id: string | null; initial: InvoiceInput; settings: DocSettings; defaultDueDays: number }) {
  const router = useRouter();
  const [v, setV] = useState<InvoiceInput>(() => ({ ...initial, items: initial.items.length ? initial.items : [emptyItem()] }));
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  const set = <K extends keyof InvoiceInput>(k: K, val: InvoiceInput[K]) => {
    setV((x) => ({ ...x, [k]: val }));
    setDirty(true);
  };
  const setBill = (k: keyof BillTo, val: string) => set("billTo", { ...v.billTo, [k]: val });
  const setItem = (i: number, patch: Partial<InvoiceItem>) => set("items", v.items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const tot = invoiceTotals(v.items, v.vatPercent);

  const save = (then?: (id: string) => Promise<void>) => {
    setMsg(null);
    start(async () => {
      const r = await saveInvoiceDraft(id, v);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      setDirty(false);
      if (then && r.id) return then(r.id);
      setMsg({ ok: true, text: r.message ?? "Saved." });
      if (!id && r.id) router.replace(`/admin/invoices/${r.id}/`);
      else router.refresh();
    });
  };

  const issue = () => {
    if (!confirm(`Issue this invoice for ${money(tot.total, v.currency)}?\n\nIt gets its invoice number now and cannot be edited after that (only voided).`)) return;
    save(async (savedId) => {
      const r = await issueInvoice(savedId);
      if (!r.ok) {
        setMsg({ ok: false, text: r.error });
        if (!id) router.replace(`/admin/invoices/${savedId}/`);
        return;
      }
      if (!id) router.replace(`/admin/invoices/${savedId}/`);
      else router.refresh();
    });
  };

  const ar = v.language === "ar";

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <section className={card}>
          <h2 className={h2}>Bill to</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Name *
              <input value={v.billTo.name} onChange={(e) => setBill("name", e.target.value)} className={input} />
            </label>
            <label className={label}>
              Company
              <input value={v.billTo.company} onChange={(e) => setBill("company", e.target.value)} className={input} />
            </label>
            <label className={label}>
              Phone
              <input value={v.billTo.phone} onChange={(e) => setBill("phone", e.target.value)} className={input} dir="ltr" />
            </label>
            <label className={label}>
              Email
              <input type="email" value={v.billTo.email} onChange={(e) => setBill("email", e.target.value)} className={input} dir="ltr" />
            </label>
            <label className={label}>
              Address
              <input value={v.billTo.address} onChange={(e) => setBill("address", e.target.value)} className={input} />
            </label>
            <label className={label}>
              Customer VAT number (companies)
              <input value={v.billTo.vatNumber} onChange={(e) => setBill("vatNumber", e.target.value)} className={input} dir="ltr" />
            </label>
          </div>
        </section>

        <section className={card}>
          <h2 className={h2}>Invoice</h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <label className={label}>
              Language
              <select value={v.language} onChange={(e) => set("language", e.target.value as "en" | "ar")} className={input}>
                <option value="en">English</option>
                <option value="ar">Arabic</option>
              </select>
            </label>
            <label className={label}>
              Currency
              <select value={v.currency} onChange={(e) => set("currency", e.target.value as Currency)} className={input}>
                {currencies.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className={label}>
              VAT %
              <input type="number" min={0} max={100} step="0.01" value={v.vatPercent} onChange={(e) => set("vatPercent", Number(e.target.value) || 0)} className={input} />
            </label>
            <label className={label}>
              Due date
              <input type="date" value={v.dueDate} onChange={(e) => set("dueDate", e.target.value)} className={input} />
              {!v.dueDate && <span className="mt-1 block text-[11px] text-ink/50">Empty = {defaultDueDays === 0 ? "due on issue date" : `issue date + ${defaultDueDays} days`}</span>}
            </label>
          </div>
          {v.vatPercent > 0 && !settings.taxNumber && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">VAT is added, but the company VAT number is empty in Settings, so this will not be a ZATCA tax invoice (no QR code).</p>
          )}
          <label className={`${label} mt-4`}>
            Service description (shown under &quot;Service&quot;)
            <textarea rows={3} value={v.trip} onChange={(e) => set("trip", e.target.value)} className={input} dir="auto" placeholder="e.g. Riyadh → Dubai, 20 Dec 2026, GMC Yukon" />
          </label>
        </section>

        <section className={card}>
          <h2 className={h2}>Lines</h2>
          <div className="space-y-2">
            <div className="hidden grid-cols-[1fr_70px_130px_110px_32px] gap-2 text-[11px] font-medium uppercase tracking-wide text-ink/50 sm:grid">
              <span>Description</span>
              <span className="text-center">Qty</span>
              <span className="text-end">Unit price ({v.currency})</span>
              <span className="text-end">Amount</span>
              <span />
            </div>
            {v.items.map((it, i) => (
              <div key={it.id} className="grid grid-cols-[1fr_70px] gap-2 rounded-lg bg-slate-50 p-2 sm:grid-cols-[1fr_70px_130px_110px_32px] sm:items-center sm:bg-transparent sm:p-0">
                <input value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder="e.g. Private transfer Riyadh → Dubai" className={`${input} mt-0`} dir="auto" />
                <input type="number" min={1} value={it.qty} onChange={(e) => setItem(i, { qty: Math.max(1, Number(e.target.value) || 1) })} className={`${input} mt-0 text-center`} />
                <PriceInput value={it.unit} currency={v.currency} onChange={(unit) => setItem(i, { unit })} />
                <span className="text-end text-sm font-medium tabular-nums text-navy">{money(it.unit * it.qty, v.currency)}</span>
                <button type="button" onClick={() => set("items", v.items.filter((_, j) => j !== i))} className="text-lg text-ink/40 hover:text-red-600" aria-label="Remove line">×</button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => set("items", [...v.items, emptyItem()])} className="rounded-lg border border-black/10 px-3 py-1.5 text-sm text-navy hover:bg-cream">+ Add line</button>
            <button type="button" onClick={() => set("items", [...v.items, { ...emptyItem(), description: ar ? "خصم" : "Discount", unit: 0 }])} className="rounded-lg border border-black/10 px-3 py-1.5 text-sm text-navy hover:bg-cream">+ Discount line</button>
          </div>
          <p className="mt-2 text-[11px] text-ink/50">For a discount, type a minus price, e.g. -50.</p>
          <dl className="ms-auto mt-4 max-w-xs space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd className="tabular-nums">{money(tot.subtotal, v.currency)}</dd></div>
            {v.vatPercent > 0 && <div className="flex justify-between"><dt className="text-ink/60">VAT {v.vatPercent}%</dt><dd className="tabular-nums">{money(tot.vat, v.currency)}</dd></div>}
            <div className="flex justify-between border-t border-black/10 pt-1 text-base font-bold text-navy"><dt>Total</dt><dd className="tabular-nums">{money(tot.total, v.currency)}</dd></div>
          </dl>
        </section>

        <section className={card}>
          <h2 className={h2}>Notes</h2>
          <div className="grid gap-4">
            <label className={label}>
              Note on the invoice (customer sees this)
              <textarea rows={2} value={v.notes} onChange={(e) => set("notes", e.target.value)} className={input} dir="auto" />
            </label>
            <label className={label}>
              Terms (one per line, optional)
              <textarea rows={3} value={v.terms.join("\n")} onChange={(e) => set("terms", e.target.value.split("\n"))} className={input} dir="auto" />
            </label>
            <label className={label}>
              Internal note (only staff see this)
              <textarea rows={2} value={v.internalNotes} onChange={(e) => set("internalNotes", e.target.value)} className={`${input} bg-amber-50/50`} />
            </label>
          </div>
        </section>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-black/5 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl">
          <button disabled={pending} onClick={() => save()} className="rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-cream disabled:opacity-60">
            {pending ? "Saving…" : id ? "Save draft" : "Create draft"}
          </button>
          <button disabled={pending} onClick={issue} className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-light disabled:opacity-60">
            Issue invoice
          </button>
          {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
          {msg && <span className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</span>}
        </div>
      </div>

      <div className="2xl:sticky 2xl:top-4 2xl:self-start">
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink/50">Preview</p>
        <div className="overflow-x-auto rounded-xl bg-slate-200 p-3">
          <div className="min-w-[720px]">
            <InvoiceDocument
              settings={settings}
              data={{
                number: null,
                status: "draft",
                issueDate: null,
                dueDate: v.dueDate || null,
                language: v.language,
                currency: v.currency,
                items: v.items.filter((x) => x.description || x.unit),
                vatPercent: v.vatPercent,
                billTo: v.billTo,
                trip: v.trip,
                notes: v.notes,
                terms: v.terms.map((x) => x.trim()).filter(Boolean),
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
