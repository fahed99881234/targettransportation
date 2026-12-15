"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  bookingStatusBadge,
  bookingStatusLabel,
  borderCountries,
  customerDriverText,
  driverTripText,
  nextSteps,
  stepLabel,
  waNumber,
  type BookingStatus,
} from "@/lib/dispatch";
import { money, toMajor, toMinor, type Currency } from "@/lib/quote";
import { assignTrip, markNotified, setTripStatus } from "../dispatch-actions";

export type TripCardData = {
  id: string;
  ref: string;
  quotationId: string | null;
  status: BookingStatus;
  pickup: string;
  dropoff: string;
  date: string | null;
  time: string | null;
  passengers: string | null;
  requestedVehicle: string | null;
  notes: string | null;
  customerName: string;
  customerPhone: string;
  customerId: string | null;
  language: "en" | "ar";
  currency: string;
  border: string;
  driverId: string | null;
  vehicleId: string | null;
  instructions: string;
  driverPay: number | null;
  driverNotifiedAt: string | null;
  customerNotifiedAt: string | null;
  times: { started: string | null; pickedUp: string | null; completed: string | null };
  drivers: { id: string; name: string; phone: string; vehicleId: string | null; warnings: string[]; busy: string[] }[];
};

type VehicleOpt = { id: string; label: string; name: string; active: boolean };

const input = "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";
const label = "block text-xs font-medium text-ink/70";
const hm = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "");

export default function TripCard({ trip, vehicles, company }: { trip: TripCardData; vehicles: VehicleOpt[]; company: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const cur = trip.currency as Currency;
  const [driverId, setDriverId] = useState(trip.driverId ?? "");
  const [vehicleId, setVehicleId] = useState(trip.vehicleId ?? "");
  const [instructions, setInstructions] = useState(trip.instructions);
  const [pay, setPay] = useState(trip.driverPay === null ? "" : toMajor(trip.driverPay, cur));
  const closed = ["completed", "cancelled", "no_show"].includes(trip.status);
  const chosen = trip.drivers.find((d) => d.id === driverId);
  const saved = trip.drivers.find((d) => d.id === trip.driverId);
  const savedVehicle = vehicles.find((v) => v.id === trip.vehicleId);
  const dirty = driverId !== (trip.driverId ?? "") || vehicleId !== (trip.vehicleId ?? "") || instructions !== trip.instructions || pay !== (trip.driverPay === null ? "" : toMajor(trip.driverPay, cur));

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setMsg(null);
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? (r.message ? { ok: true, text: r.message } : null) : { ok: false, text: r.error ?? "Failed." });
      router.refresh();
    });
  };

  const save = () => {
    if (chosen?.warnings.length && !confirm(`${chosen.name}: ${chosen.warnings.join(", ")}.\n\nAssign anyway?`)) return;
    if (chosen?.busy.length && !confirm(`${chosen.name} already has on this day:\n${chosen.busy.join("\n")}\n\nAssign anyway?`)) return;
    run(() => assignTrip(trip.id, { driverId: driverId || null, vehicleId: vehicleId || null, instructions, driverPay: pay.trim() ? toMinor(pay, cur) : null }));
  };

  const textTrip = { ref: trip.ref, pickup: trip.pickup, dropoff: trip.dropoff, date: trip.date, time: trip.time, passengers: trip.passengers, customerName: trip.customerName, customerPhone: trip.customerPhone, notes: trip.notes, instructions: trip.instructions };
  const driverWa = waNumber(saved?.phone);
  const customerWa = waNumber(trip.customerPhone);

  return (
    <article className={`rounded-2xl border bg-white p-5 shadow-sm ${!trip.driverId && !closed ? "border-amber-300" : "border-black/5"} ${closed ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-4">
          <span className="min-w-[60px] rounded-lg bg-navy px-2 py-1.5 text-center text-lg font-bold text-white tabular-nums">{trip.time?.slice(0, 5) || "--:--"}</span>
          <div>
            <p className="text-lg font-semibold text-navy">
              {trip.pickup} <span className="text-gold">→</span> {trip.dropoff}
              {trip.border && <span className="ms-2 rounded bg-sky-100 px-1.5 align-middle text-[11px] font-semibold text-sky-800">Cross-border · {borderCountries[trip.border]}</span>}
            </p>
            <p className="text-sm text-ink/70">
              {trip.customerName || "No name"} · {trip.customerPhone}
              {trip.passengers && ` · ${trip.passengers} pax`}
              {trip.requestedVehicle && ` · asked for ${trip.requestedVehicle}`}
            </p>
            {trip.notes && <p className="mt-1 text-sm text-ink/60">Note: {trip.notes}</p>}
          </div>
        </div>
        <div className="text-end">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${bookingStatusBadge[trip.status]}`}>{bookingStatusLabel[trip.status]}</span>
          <p className="mt-1 text-xs text-ink/50">
            {trip.ref && trip.quotationId && <Link href={`/admin/quotations/${trip.quotationId}/`} className="hover:underline">{trip.ref}</Link>}
            {trip.customerId && <> · <Link href={`/admin/customers/${trip.customerId}/`} className="hover:underline">customer</Link></>}
          </p>
          {(trip.times.started || trip.times.pickedUp || trip.times.completed) && (
            <p className="mt-1 text-[11px] text-ink/55">
              {[trip.times.started && `left ${hm(trip.times.started)}`, trip.times.pickedUp && `picked up ${hm(trip.times.pickedUp)}`, trip.times.completed && `done ${hm(trip.times.completed)}`].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      </div>

      {!closed && (
        <div className="mt-4 grid gap-3 border-t border-black/5 pt-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_0.7fr_2fr_auto] lg:items-end">
          <label className={label}>
            Driver
            <select
              value={driverId}
              onChange={(e) => {
                setDriverId(e.target.value);
                const d = trip.drivers.find((x) => x.id === e.target.value);
                if (d?.vehicleId && !vehicleId) setVehicleId(d.vehicleId);
              }}
              className={input}
            >
              <option value="">— not assigned —</option>
              {trip.drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.busy.length ? ` (${d.busy.length} other trip${d.busy.length === 1 ? "" : "s"})` : ""}
                  {d.warnings.length ? " ⚠" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Vehicle
            <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={input}>
              <option value="">— choose —</option>
              {vehicles.filter((v) => v.active || v.id === vehicleId).map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
          <label className={label}>
            Driver pay ({cur})
            <input inputMode="decimal" value={pay} onChange={(e) => setPay(e.target.value)} className={`${input} tabular-nums`} placeholder="—" />
          </label>
          <label className={label}>
            Instructions for the driver
            <input value={instructions} onChange={(e) => setInstructions(e.target.value)} className={input} placeholder="e.g. Meet at arrivals with name board, flight SV1234" />
          </label>
          <button disabled={pending || !dirty} onClick={save} className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light disabled:opacity-40">
            {pending ? "…" : "Save"}
          </button>
          {chosen && (chosen.warnings.length > 0 || chosen.busy.length > 0) && (
            <p className="text-xs text-amber-800 sm:col-span-2 lg:col-span-5">
              ⚠ {chosen.name}: {[...chosen.warnings, ...chosen.busy.map((b) => `also ${b}`)].join(" · ")}
            </p>
          )}
        </div>
      )}

      {closed && saved && (
        <p className="mt-3 text-sm text-ink/70">
          Driver: <b>{saved.name}</b>{savedVehicle && ` · ${savedVehicle.label}`}{trip.driverPay !== null && ` · pay ${money(trip.driverPay, cur)}`}
        </p>
      )}

      {!closed && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {saved && driverWa && (
            <a
              href={`https://wa.me/${driverWa}?text=${encodeURIComponent(driverTripText(textTrip, saved.name, savedVehicle?.label ?? "", company))}`}
              target="_blank"
              rel="noopener"
              onClick={() => run(() => markNotified(trip.id, "driver"))}
              className="rounded-lg bg-[#25D366] px-3 py-1.5 text-sm font-medium text-white hover:brightness-95"
            >
              Send trip to driver {trip.driverNotifiedAt && "✓"}
            </a>
          )}
          {saved && customerWa && (
            <a
              href={`https://wa.me/${customerWa}?text=${encodeURIComponent(customerDriverText(textTrip, saved.name, saved.phone, savedVehicle?.name ?? "", company, trip.language))}`}
              target="_blank"
              rel="noopener"
              onClick={() => run(() => markNotified(trip.id, "customer"))}
              className="rounded-lg border border-[#25D366] px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-50"
            >
              Send driver details to customer {trip.customerNotifiedAt && "✓"}
            </a>
          )}
          {saved && dirty && <span className="text-xs text-amber-700">Save first, then send.</span>}
          <span className="flex-1" />
          {(nextSteps[trip.status] ?? []).map((st) => (
            <button
              key={st}
              disabled={pending}
              onClick={() => run(() => setTripStatus(trip.id, st), st === "cancelled" || st === "no_show" ? `Mark this trip as "${bookingStatusLabel[st]}"?` : undefined)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${st === "cancelled" || st === "no_show" ? "text-red-600 hover:bg-red-50" : "bg-navy text-white hover:bg-navy-light"}`}
            >
              {stepLabel[st]}
            </button>
          ))}
        </div>
      )}
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
    </article>
  );
}
