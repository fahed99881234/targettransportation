"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { bookingStatuses, borderCountries, type BookingStatus } from "@/lib/dispatch";
import { phoneDigits } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { audit } from "@/lib/tbms";
import type { ActionResult } from "./tbms-actions";

const s = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/.test(v) ? v : null);

function refresh() {
  revalidatePath("/admin/dispatch/");
  revalidatePath("/admin/bookings/");
  revalidatePath("/admin/drivers/", "layout");
}

// ───────────── Drivers ─────────────

export async function saveDriver(form: FormData) {
  const actor = await requireAdmin("dispatch");
  const db = adminDb();
  const id = uuid(form.get("id"));
  const status = s(form.get("status"), 10);
  const row = {
    name: s(form.get("name"), 120),
    phone: s(form.get("phone"), 40) || null,
    alt_phone: s(form.get("alt_phone"), 40) || null,
    nationality: s(form.get("nationality"), 60) || null,
    id_number: s(form.get("id_number"), 40) || null,
    id_expiry: date(form.get("id_expiry")),
    license_number: s(form.get("license_number"), 40) || null,
    license_expiry: date(form.get("license_expiry")),
    vehicle_id: uuid(form.get("vehicle_id")),
    languages: s(form.get("languages"), 200).split(",").map((x) => x.trim()).filter(Boolean).slice(0, 8),
    cross_border: form.getAll("cross_border").map((x) => s(x, 2)).filter((x) => x in borderCountries),
    status: ["active", "off", "left"].includes(status) ? status : "active",
    notes: s(form.get("notes"), 2000) || null,
    updated_at: new Date().toISOString(),
  };
  const back = `/admin/drivers/${id ?? "new"}/`;
  if (!row.name) redirect(`${back}?error=${encodeURIComponent("Driver name is required.")}`);
  if (row.phone && phoneDigits(row.phone).length < 8) redirect(`${back}?error=${encodeURIComponent("Enter the full phone number with country code, e.g. +966 5x xxx xxxx.")}`);
  const res = id ? await db.from("drivers").update(row).eq("id", id).select("id").single() : await db.from("drivers").insert(row).select("id").single();
  if (res.error) redirect(`${back}?error=${encodeURIComponent(res.error.message + (res.error.message.includes("drivers") ? " — run supabase/tbms.sql again." : ""))}`);
  await audit(actor, id ? "driver.update" : "driver.create", "driver", res.data!.id, { name: row.name });
  refresh();
  redirect(`/admin/drivers/${res.data!.id}/?saved=1`);
}

/** Deletes a driver with no trips; a driver with trips is kept for the history and marked "left". */
export async function deleteDriver(id: string) {
  const actor = await requireAdmin("dispatch");
  const db = adminDb();
  const { count } = await db.from("bookings").select("id", { count: "exact", head: true }).eq("driver_id", id);
  if (count) {
    await db.from("drivers").update({ status: "left", updated_at: new Date().toISOString() }).eq("id", id);
    await audit(actor, "driver.left", "driver", id);
  } else {
    await db.from("drivers").delete().eq("id", id);
    await audit(actor, "driver.delete", "driver", id);
  }
  refresh();
  redirect("/admin/drivers/");
}

// ───────────── Dispatch ─────────────

export type AssignInput = { driverId: string | null; vehicleId: string | null; instructions: string; driverPay: number | null };

export async function assignTrip(bookingId: string, a: AssignInput): Promise<ActionResult> {
  const actor = await requireAdmin("dispatch");
  const db = adminDb();
  const { data: b } = await db.from("bookings").select("status, driver_id").eq("id", bookingId).single();
  if (!b) return { ok: false, error: "Booking not found." };
  if (["completed", "cancelled", "no_show"].includes(b.status)) return { ok: false, error: "This trip is already closed." };
  const driverId = uuid(a.driverId);
  const pay = a.driverPay === null || a.driverPay === undefined ? null : Math.max(0, Math.round(Number(a.driverPay) || 0));
  const patch: Record<string, unknown> = {
    driver_id: driverId,
    vehicle_id: uuid(a.vehicleId),
    driver_instructions: s(a.instructions, 1000) || null,
    driver_pay_minor: pay,
  };
  if (driverId && driverId !== b.driver_id) {
    patch.assigned_at = new Date().toISOString();
    patch.driver_notified_at = null;
    patch.customer_notified_at = null;
  }
  // A new or confirmed trip becomes "assigned"; taking the driver off sends it back to "confirmed".
  if (driverId && (b.status === "new" || b.status === "confirmed")) patch.status = "assigned";
  if (!driverId && b.status === "assigned") patch.status = "confirmed";
  const { error } = await db.from("bookings").update(patch).eq("id", bookingId);
  if (error) return { ok: false, error: error.message + (error.message.includes("driver") ? " — run supabase/tbms.sql again." : "") };
  await audit(actor, driverId ? "booking.assign" : "booking.unassign", "booking", bookingId, { driver: driverId, vehicle: patch.vehicle_id });
  refresh();
  return { ok: true, message: driverId ? "Driver assigned." : "Driver removed." };
}

const stamp: Partial<Record<BookingStatus, string>> = { on_the_way: "started_at", picked_up: "picked_up_at", completed: "completed_at" };

export async function setTripStatus(bookingId: string, status: BookingStatus): Promise<ActionResult> {
  const actor = await requireAdmin("dispatch");
  if (!(bookingStatuses as readonly string[]).includes(status)) return { ok: false, error: "Unknown status." };
  const db = adminDb();
  const { data: b } = await db.from("bookings").select("status, driver_id").eq("id", bookingId).single();
  if (!b) return { ok: false, error: "Booking not found." };
  if (["on_the_way", "picked_up"].includes(status) && !b.driver_id) return { ok: false, error: "Assign a driver first." };
  const patch: Record<string, unknown> = { status };
  if (stamp[status]) patch[stamp[status]!] = new Date().toISOString();
  const { error } = await db.from("bookings").update(patch).eq("id", bookingId);
  if (error) return { ok: false, error: error.message + (error.message.includes("check") ? " — run supabase/tbms.sql again." : "") };
  await audit(actor, `booking.status.${status}`, "booking", bookingId, { from: b.status });
  refresh();
  return { ok: true };
}

export async function markNotified(bookingId: string, who: "driver" | "customer"): Promise<ActionResult> {
  const actor = await requireAdmin("dispatch");
  await adminDb()
    .from("bookings")
    .update(who === "driver" ? { driver_notified_at: new Date().toISOString() } : { customer_notified_at: new Date().toISOString() })
    .eq("id", bookingId);
  await audit(actor, `booking.whatsapp.${who}`, "booking", bookingId);
  refresh();
  return { ok: true };
}
