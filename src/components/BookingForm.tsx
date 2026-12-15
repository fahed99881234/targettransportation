"use client";

import { useState } from "react";
import { waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Icons";

const vehicles = ["GMC Yukon", "GMC Yukon XL", "SUV", "Sedan", "Van", "Not Sure"];
const passengers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"];

type Props = { defaultPickup?: string; defaultDropoff?: string; title?: string; dark?: boolean };

/** Booking form: sends the trip details as a prefilled WhatsApp message. */
export default function BookingForm({ defaultPickup = "", defaultDropoff = "", title = "Book Your Ride", dark }: Props) {
  const [f, setF] = useState({
    pickup: defaultPickup,
    dropoff: defaultDropoff,
    date: "",
    time: "",
    passengers: "1",
    vehicle: "GMC Yukon",
    name: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const msg = [
      "Hello Target Transportation, I want to book a taxi.",
      f.name && `Name: ${f.name}`,
      `Pickup: ${f.pickup}`,
      `Drop-off: ${f.dropoff}`,
      f.date && `Date: ${f.date}`,
      f.time && `Time: ${f.time}`,
      `Passengers: ${f.passengers}`,
      `Vehicle: ${f.vehicle}`,
    ]
      .filter(Boolean)
      .join("\n");
    window.open(waLink(msg), "_blank", "noopener");
  }

  const input =
    "w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-navy outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30";
  const label = `mb-1.5 block text-xs font-semibold uppercase tracking-wide ${dark ? "text-white/70" : "text-navy/70"}`;

  return (
    <form
      onSubmit={submit}
      className={`rounded-3xl p-6 shadow-2xl sm:p-8 ${dark ? "bg-navy-light/90 ring-1 ring-white/10" : "bg-white"}`}
    >
      <h2 className={`mb-6 text-2xl font-bold ${dark ? "!text-white" : ""}`}>{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-pickup">Pickup location</label>
          <input id="bf-pickup" required className={input} placeholder="e.g. Al Khobar, hotel or airport" value={f.pickup} onChange={set("pickup")} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-dropoff">Drop-off location</label>
          <input id="bf-dropoff" required className={input} placeholder="e.g. Manama, Bahrain" value={f.dropoff} onChange={set("dropoff")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-date">Date</label>
          <input id="bf-date" type="date" className={input} value={f.date} onChange={set("date")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-time">Time</label>
          <input id="bf-time" type="time" className={input} value={f.time} onChange={set("time")} />
        </div>
        <div>
          <label className={label} htmlFor="bf-pax">Passengers</label>
          <select id="bf-pax" className={input} value={f.passengers} onChange={set("passengers")}>
            {passengers.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="bf-vehicle">Vehicle</label>
          <select id="bf-vehicle" className={input} value={f.vehicle} onChange={set("vehicle")}>
            {vehicles.map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="bf-name">Your name (optional)</label>
          <input id="bf-name" className={input} value={f.name} onChange={set("name")} />
        </div>
      </div>
      <button type="submit" className="btn-gold mt-6 w-full py-4 text-base">
        <WhatsAppIcon className="h-5 w-5" /> Send booking on WhatsApp
      </button>
      <p className={`mt-3 text-center text-xs ${dark ? "text-white/50" : "text-ink/60"}`}>
        We reply with your fare and driver details. No payment needed to request.
      </p>
    </form>
  );
}
