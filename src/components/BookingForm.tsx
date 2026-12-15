"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { createBooking } from "@/app/actions/booking";
import { dict, type Locale } from "@/lib/i18n";
import { waLink } from "@/lib/site";
import { CheckIcon, WhatsAppIcon } from "./Icons";

const passengers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"];

type Props = { defaultPickup?: string; defaultDropoff?: string; title?: string; dark?: boolean; locale?: Locale };

const empty = (pickup: string, dropoff: string) => ({
  pickup,
  dropoff,
  date: "",
  time: "",
  passengers: "1",
  vehicle: "GMC Yukon",
  name: "",
  phone: "",
  email: "",
  notes: "",
  company: "",
});

/** Booking form: saves the request (Supabase + email alert) and opens WhatsApp with the details. */
export default function BookingForm({ defaultPickup = "", defaultDropoff = "", title, dark, locale = "en" }: Props) {
  const t = dict[locale].form;
  // Vehicle values stay in English for the WhatsApp message and admin panel; only labels change.
  const vehicles = dict.en.form.vehicles;
  const pathname = usePathname();
  const [f, setF] = useState(() => empty(defaultPickup, defaultDropoff));
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\+?[\d\s()-]{7,20}$/.test(f.phone.trim())) {
      setError(t.invalidPhone);
      return;
    }
    const msg = [
      "Hello Target Transportation, I want to book a taxi.",
      f.name && `Name: ${f.name}`,
      `Phone: ${f.phone}`,
      `Pickup: ${f.pickup}`,
      `Drop-off: ${f.dropoff}`,
      f.date && `Date: ${f.date}`,
      f.time && `Time: ${f.time}`,
      `Passengers: ${f.passengers}`,
      `Vehicle: ${f.vehicle}`,
      f.notes && `Notes: ${f.notes}`,
    ]
      .filter(Boolean)
      .join("\n");
    // Open WhatsApp right away (inside the click) so popup blockers allow it.
    window.open(waLink(msg), "_blank", "noopener");

    setState("sending");
    try {
      const res = await createBooking({ ...f, sourcePage: pathname });
      if (!res.ok) {
        setError(locale === "en" ? res.error : t.invalidPhone);
        setState("idle");
        return;
      }
      setState("done");
    } catch {
      // Saving failed (network). WhatsApp already has the details, so treat as sent.
      setState("done");
    }
  }

  const input =
    "w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-navy outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30";
  const label = `mb-1.5 block text-xs font-semibold uppercase tracking-wide ${dark ? "text-white/70" : "text-navy/70"}`;
  const box = `relative rounded-3xl p-6 shadow-2xl sm:p-8 ${dark ? "bg-navy-light/90 ring-1 ring-white/10" : "bg-white"}`;

  if (state === "done") {
    return (
      <div className={`${box} text-center`} role="status">
        <span className="mx-auto inline-flex rounded-full bg-green-100 p-4 text-green-700">
          <CheckIcon className="h-8 w-8" />
        </span>
        <h2 className={`mt-4 text-2xl font-bold ${dark ? "!text-white" : ""}`}>{t.doneTitle}</h2>
        <p className={`mt-3 ${dark ? "text-white/70" : ""}`}>
          {t.doneThanks}{f.name ? ` ${f.name}` : ""}! {t.doneText.replace("{phone}", f.phone)} {f.email ? t.doneEmail : ""}
        </p>
        <p className={`mt-2 text-sm ${dark ? "text-white/50" : "text-ink/60"}`}>
          {t.doneWa}
        </p>
        <button
          type="button"
          className="btn-navy mt-6"
          onClick={() => {
            setF(empty(defaultPickup, defaultDropoff));
            setState("idle");
          }}
        >
          {t.another}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={box}>
      <h2 className={`mb-6 text-2xl font-bold ${dark ? "!text-white" : ""}`}>{title ?? t.title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-pickup">{t.pickup}</label>
          <input id="bf-pickup" required maxLength={200} className={input} placeholder={t.pickupPh} value={f.pickup} onChange={set("pickup")} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-dropoff">{t.dropoff}</label>
          <input id="bf-dropoff" required maxLength={200} className={input} placeholder={t.dropoffPh} value={f.dropoff} onChange={set("dropoff")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-date">{t.date}</label>
          <input id="bf-date" type="date" className={input} value={f.date} onChange={set("date")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-time">{t.time}</label>
          <input id="bf-time" type="time" className={input} value={f.time} onChange={set("time")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-pax">{t.passengers}</label>
          <select id="bf-pax" className={input} value={f.passengers} onChange={set("passengers")}>
            {passengers.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="bf-vehicle">{t.vehicle}</label>
          <select id="bf-vehicle" className={input} value={f.vehicle} onChange={set("vehicle")}>
            {vehicles.map((v, i) => <option key={v} value={v}>{t.vehicles[i]}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="bf-name">{t.name}</label>
          <input id="bf-name" maxLength={120} autoComplete="name" className={input} value={f.name} onChange={set("name")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-phone">{t.phone}</label>
          <input id="bf-phone" required type="tel" maxLength={20} autoComplete="tel" className={input} placeholder="+966 5x xxx xxxx" dir="ltr" value={f.phone} onChange={set("phone")} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-email">{t.email}</label>
          <input id="bf-email" type="email" maxLength={200} autoComplete="email" className={input} value={f.email} onChange={set("email")} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-notes">{t.notes}</label>
          <textarea id="bf-notes" rows={2} maxLength={1000} className={input} value={f.notes} onChange={set("notes")} />
        </div>
        {/* Honeypot for spam bots: hidden from people and screen readers */}
        <div aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-0 w-0 overflow-hidden opacity-0">
          <label htmlFor="bf-company">Company</label>
          <input id="bf-company" tabIndex={-1} autoComplete="off" value={f.company} onChange={set("company")} />
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="btn-gold mt-6 w-full py-4 text-base disabled:opacity-60">
        <WhatsAppIcon className="h-5 w-5" /> {state === "sending" ? t.sending : t.send}
      </button>
      <p className={`mt-3 text-center text-xs ${dark ? "text-white/50" : "text-ink/60"}`}>
        {t.note}
      </p>
    </form>
  );
}
