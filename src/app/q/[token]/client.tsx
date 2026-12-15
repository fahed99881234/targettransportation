"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import SignaturePad from "@/components/SignaturePad";
import { respondToQuote } from "../actions";

/** Sets the tab title, which browsers use as the file name for "Save as PDF". */
export function FileName({ name }: { name: string }) {
  useEffect(() => {
    document.title = name;
  }, [name]);
  return null;
}

export function PrintButton({ label, fileName }: { label: string; fileName: string }) {
  return (
    <button
      onClick={() => {
        document.title = fileName;
        window.print();
      }} className="rounded-lg bg-[#0f172a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e293b]">
      {label}
    </button>
  );
}

export function AutoPrint() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return null;
}

type Opt = { id: string; label: string; recommended: boolean };

export function Respond({ token, lang, options, customerName }: { token: string; lang: "en" | "ar"; options: Opt[]; customerName: string }) {
  const ar = lang === "ar";
  const router = useRouter();
  const [choice, setChoice] = useState(options.find((o) => o.recommended)?.id ?? options[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [sig, setSig] = useState("");
  const [name, setName] = useState(customerName);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  const send = (decision: "accept" | "reject") => {
    if (decision === "reject" && !confirm(ar ? "هل تريد رفض هذا العرض؟" : "Decline this quotation?")) return;
    if (decision === "accept" && (!name.trim() || !sig)) {
      setErr(ar ? "يرجى كتابة اسمك والتوقيع في المربع لقبول العرض." : "Please type your name and sign in the box to accept.");
      return;
    }
    setErr("");
    start(async () => {
      const r = await respondToQuote(token, decision, choice, note, sig, name);
      if (!r.ok) setErr(r.error);
      else router.refresh();
    });
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-[#0f172a]">{ar ? "تأكيد العرض" : "Confirm this quotation"}</h2>
      {options.length > 1 && (
        <fieldset className="mt-4 space-y-2">
          <legend className="text-sm text-slate-600">{ar ? "اختر السيارة:" : "Choose your vehicle:"}</legend>
          {options.map((o) => (
            <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${choice === o.id ? "border-[#dca54a] bg-[#faf5e5]" : "border-slate-200"}`}>
              <input type="radio" name="opt" checked={choice === o.id} onChange={() => setChoice(o.id)} />
              <span className="font-medium text-[#0f172a]">{o.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <label className="mt-4 block text-sm text-slate-600">
        {ar ? "ملاحظة (اختياري)" : "Note (optional)"}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
      </label>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-slate-600">
          {ar ? "الاسم الكامل" : "Full name"}
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
        <div className="text-sm text-slate-600">
          {ar ? "التوقيع" : "Signature"}
          <div className="mt-1">
            <SignaturePad onChange={setSig} height={130} hint={ar ? "وقّع هنا بإصبعك أو بالماوس" : "Sign here with your finger or mouse"} clearLabel={ar ? "مسح" : "Clear"} />
          </div>
        </div>
      </div>
      {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button disabled={pending} onClick={() => send("accept")} className="rounded-lg bg-green-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">
          {pending ? "…" : ar ? "قبول العرض" : "Accept quotation"}
        </button>
        <button disabled={pending} onClick={() => send("reject")} className="rounded-lg border border-slate-200 px-6 py-2.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          {ar ? "رفض" : "Decline"}
        </button>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {ar ? "القبول يعني موافقتك على السعر والشروط. سيتم تأكيد الحجز وتفاصيل السائق من قبل فريقنا." : "Accepting means you agree to the price and terms. Our team will then confirm the booking and driver details."}
      </p>
    </div>
  );
}
