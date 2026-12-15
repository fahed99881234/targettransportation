"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { paymentMethods } from "@/lib/invoice";
import { money, riyadhToday, toMajor, toMinor, type Currency } from "@/lib/quote";
import type { ActionResult } from "../tbms-actions";
import { emailInvoice, emailReceipt, markInvoiceSent, markReceiptSent, recordPayment, voidInvoice } from "../invoice-actions";

const btn = "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-50";
const primary = `${btn} bg-navy text-white hover:bg-navy-light`;
const secondary = `${btn} border border-black/10 bg-white text-navy hover:bg-cream`;
const green = `${btn} bg-[#25D366] text-white hover:brightness-95`;
const input = "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";
const label = "block text-xs font-medium text-ink/70";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<ActionResult>, after?: () => void) => {
    setMsg(null);
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? (r.message ? { ok: true, text: r.message } : null) : { ok: false, text: r.error });
      if (r.ok) after?.();
      router.refresh();
    });
  };
  return { pending, msg, run };
}

export function SendInvoice({ id, link, pdfLink, whatsappText, phone, email, canVoid }: { id: string; link: string; pdfLink: string; whatsappText: string; phone: string; email: string; canVoid: boolean }) {
  const { pending, msg, run } = useRun();
  const [copied, setCopied] = useState(false);
  const wa = phone.replace(/\D/g, "").replace(/^00/, "");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {wa ? (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noopener" onClick={() => run(() => markInvoiceSent(id))} className={green}>
            Send on WhatsApp
          </a>
        ) : (
          <span className="self-center text-xs text-ink/50">No phone number on the invoice</span>
        )}
        {email && (
          <button disabled={pending} onClick={() => confirm(`Email the invoice link to ${email}?`) && run(() => emailInvoice(id))} className={secondary}>
            Email to customer
          </button>
        )}
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className={secondary}
        >
          {copied ? "Copied ✓" : "Copy customer link"}
        </button>
        <a href={pdfLink} target="_blank" className={secondary}>Download PDF</a>
        {canVoid && (
          <button
            disabled={pending}
            onClick={() => {
              const why = prompt("Why is this invoice being voided? (kept in the record)");
              if (why?.trim()) run(() => voidInvoice(id, why));
            }}
            className={`${btn} text-red-600 hover:bg-red-50`}
          >
            Void invoice
          </button>
        )}
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
    </div>
  );
}

export function PaymentForm({ invoiceId, currency, balance, net, allowPayment }: { invoiceId: string; currency: Currency; balance: number; net: number; allowPayment: boolean }) {
  const { pending, msg, run } = useRun();
  const [kind, setKind] = useState<"payment" | "refund">(allowPayment ? "payment" : "refund");
  const [amount, setAmount] = useState(balance > 0 ? toMajor(balance, currency) : "");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(riyadhToday);
  const [notes, setNotes] = useState("");
  const minor = toMinor(amount, currency);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const what = kind === "refund" ? "refund" : "payment";
    if (!confirm(`Record a ${what} of ${money(minor, currency)}? A receipt number is given and it cannot be edited.`)) return;
    run(
      () => recordPayment(invoiceId, { kind, amount: minor, method, reference, paidOn, notes }),
      () => {
        setReference("");
        setNotes("");
        setAmount("");
      },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex gap-2">
        {allowPayment && (
          <button type="button" onClick={() => { setKind("payment"); setAmount(balance > 0 ? toMajor(balance, currency) : ""); }} className={`rounded-full px-3 py-1 text-sm ${kind === "payment" ? "bg-navy text-white" : "bg-slate-100 text-navy"}`}>
            Payment received
          </button>
        )}
        {net > 0 && (
          <button type="button" onClick={() => { setKind("refund"); setAmount(""); }} className={`rounded-full px-3 py-1 text-sm ${kind === "refund" ? "bg-navy text-white" : "bg-slate-100 text-navy"}`}>
            Refund
          </button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>
          Amount ({currency})
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${input} tabular-nums`} required />
        </label>
        <label className={label}>
          Method
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={input}>
            {Object.entries(paymentMethods).map(([k, m]) => <option key={k} value={k}>{m.en}</option>)}
          </select>
        </label>
        <label className={label}>
          Date
          <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} className={input} required />
        </label>
        <label className={`${label} sm:col-span-3`}>
          Reference (transfer no., card slip, etc.)
          <input value={reference} onChange={(e) => setReference(e.target.value)} className={input} />
        </label>
        <label className={`${label} sm:col-span-3`}>
          Note (shown on the receipt)
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={input} />
        </label>
      </div>
      {kind === "payment" && minor > balance && balance > 0 && <p className="text-xs text-amber-700">This is more than the balance due ({money(balance, currency)}).</p>}
      <div className="flex items-center gap-3">
        <button disabled={pending || minor <= 0} className={primary}>{pending ? "Saving…" : kind === "refund" ? "Record refund" : "Record payment"}</button>
        {msg && <span className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</span>}
      </div>
    </form>
  );
}

/** PDF, WhatsApp and email buttons for one receipt. */
export function ReceiptSend({ paymentId, link, whatsappText, phone, email, sentAt }: { paymentId: string; link: string; whatsappText: string; phone: string; email: string; sentAt: string | null }) {
  const { pending, msg, run } = useRun();
  const wa = phone.replace(/D/g, "").replace(/^00/, "");
  const small = "rounded-md px-2 py-1 text-xs font-medium";
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
      <a href={`${link}?print=1`} target="_blank" className={`${small} border border-black/10 text-navy hover:bg-cream`}>PDF</a>
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noopener" onClick={() => run(() => markReceiptSent(paymentId))} className={`${small} bg-[#25D366] text-white hover:brightness-95`}>
          WhatsApp
        </a>
      )}
      {email && (
        <button disabled={pending} onClick={() => confirm(`Email this receipt to ${email}?`) && run(() => emailReceipt(paymentId))} className={`${small} border border-black/10 text-navy hover:bg-cream`}>
          Email
        </button>
      )}
      {sentAt && <span className="text-[10px] text-ink/45" title={sentAt}>sent ✓</span>}
      {msg && <span className={`w-full text-end text-[11px] ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</span>}
    </span>
  );
}
