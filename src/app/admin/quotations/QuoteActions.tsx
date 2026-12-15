"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { QuoteStatus } from "@/lib/quote";
import { convertToBooking, emailQuotation, markQuotationSent, setQuotationStatus, type ActionResult } from "../tbms-actions";

type Props = {
  id: string;
  status: QuoteStatus;
  link: string;
  whatsappText: string;
  customerPhone: string;
  customerEmail: string;
  options: { id: string; label: string }[];
  bookingId: string | null;
};

const btn = "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-50";
const primary = `${btn} bg-navy text-white hover:bg-navy-light`;
const secondary = `${btn} border border-black/10 bg-white text-navy hover:bg-cream`;
const green = `${btn} bg-[#25D366] text-white hover:brightness-95`;

export default function QuoteActions({ id, status, link, whatsappText, customerPhone, customerEmail, options, bookingId }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [acceptOpt, setAcceptOpt] = useState(options[0]?.id ?? "");

  const run = (fn: () => Promise<ActionResult>, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setMsg(null);
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? (r.message ? { ok: true, text: r.message } : null) : { ok: false, text: r.error });
      router.refresh();
    });
  };

  const wa = customerPhone.replace(/\D/g, "").replace(/^00/, "");
  const canShare = ["approved", "sent", "viewed", "accepted"].includes(status);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === "draft" && (
          <>
            <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "approved"))} className={primary}>Approve</button>
            <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "pending_approval"))} className={secondary}>Send for manager approval</button>
          </>
        )}
        {status === "pending_approval" && (
          <>
            <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "approved"))} className={primary}>Approve</button>
            <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "draft"))} className={secondary}>Back to draft</button>
          </>
        )}

        {canShare && (
          <>
            {wa ? (
              <a
                href={`https://wa.me/${wa}?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener"
                onClick={() => status !== "accepted" && run(() => markQuotationSent(id, "whatsapp"))}
                className={green}
              >
                Send on WhatsApp
              </a>
            ) : (
              <span className="self-center text-xs text-ink/50">No WhatsApp number</span>
            )}
            {customerEmail && (
              <button disabled={pending} onClick={() => run(() => emailQuotation(id), `Email the quotation link to ${customerEmail}?`)} className={secondary}>
                Email to customer
              </button>
            )}
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setMsg({ ok: true, text: "Customer link copied." });
              }}
              className={secondary}
            >
              Copy customer link
            </button>
          </>
        )}

        <a href={`${link}?print=1`} target="_blank" rel="noopener" className={secondary}>
          PDF / Print
        </a>
        {["draft", "pending_approval", "approved", "sent", "viewed", "accepted", "expired"].includes(status) && (
          <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "cancelled"), "Cancel this quotation? The customer link will show it as cancelled.")} className={`${btn} text-red-700 hover:bg-red-50`}>
            Cancel quotation
          </button>
        )}
        {(status === "rejected" || status === "expired") && (
          <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "approved"))} className={secondary}>Re-open</button>
        )}
      </div>

      {(status === "sent" || status === "viewed") && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm">
          <span className="text-ink/70">Customer replied on WhatsApp?</span>
          {options.length > 1 && (
            <select value={acceptOpt} onChange={(e) => setAcceptOpt(e.target.value)} className="rounded-lg border border-black/10 px-2 py-1.5 text-sm">
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          )}
          <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "accepted", acceptOpt))} className={`${btn} bg-green-600 text-white hover:bg-green-700`}>Mark accepted</button>
          <button disabled={pending} onClick={() => run(() => setQuotationStatus(id, "rejected"), "Mark this quotation as rejected?")} className={secondary}>Mark rejected</button>
        </div>
      )}

      {status === "accepted" && !bookingId && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-green-50 p-3 text-sm text-green-900">
          Customer accepted. Create the confirmed booking:
          <button disabled={pending} onClick={() => run(() => convertToBooking(id), "Create a confirmed booking from this quotation?")} className={`${btn} bg-green-700 text-white hover:bg-green-800`}>
            Convert to booking
          </button>
        </div>
      )}

      {pending && <p className="text-xs text-ink/50">Working…</p>}
      {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`} role={msg.ok ? undefined : "alert"}>{msg.text}</p>}
    </div>
  );
}
