"use server";

import { sendBookingEmails } from "@/lib/email";
import { adminDb, hasSupabase } from "@/lib/supabase";
import { draftQuoteFromRequest, type AutoQuote } from "@/lib/autoquote";
import { findOrCreateCustomer } from "@/lib/tbms";

export type BookingInput = {
  name: string;
  phone: string;
  email: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  passengers: string;
  vehicle: string;
  notes: string;
  sourcePage: string;
  company?: string; // honeypot: real visitors never fill it
};

export type BookingResult = { ok: true } | { ok: false; error: string };

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Saves a booking to Supabase and emails the team. Called by the booking form. */
export async function createBooking(input: BookingInput): Promise<BookingResult> {
  if (clip(input.company, 100)) return { ok: true }; // bot: pretend success, store nothing

  const b = {
    name: clip(input.name, 120),
    phone: clip(input.phone, 40),
    email: clip(input.email, 200).toLowerCase(),
    pickup: clip(input.pickup, 200),
    dropoff: clip(input.dropoff, 200),
    date: clip(input.date, 10),
    time: clip(input.time, 10),
    passengers: clip(input.passengers, 5),
    vehicle: clip(input.vehicle, 40),
    notes: clip(input.notes, 1000),
    sourcePage: clip(input.sourcePage, 200),
  };

  if (!b.pickup || !b.dropoff) return { ok: false, error: "Please enter pickup and drop-off locations." };
  if (!/^\+?[\d\s()-]{7,20}$/.test(b.phone)) return { ok: false, error: "Please enter a valid phone / WhatsApp number." };
  if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) return { ok: false, error: "Please enter a valid email address." };
  if (b.date && !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) b.date = "";

  let id: string | undefined;
  let quote: AutoQuote | null = null;
  if (hasSupabase) {
    const { data, error } = await adminDb()
      .from("bookings")
      .insert({
        name: b.name || null,
        phone: b.phone,
        email: b.email || null,
        pickup: b.pickup,
        dropoff: b.dropoff,
        travel_date: b.date || null,
        travel_time: b.time || null,
        passengers: b.passengers || null,
        vehicle: b.vehicle || null,
        notes: b.notes || null,
        source_page: b.sourcePage || null,
      })
      .select("id")
      .single();
    if (error) console.error("Booking insert failed:", error.message);
    id = data?.id;
    // Link the request to a customer profile (same WhatsApp / email = same customer).
    // Never blocks the booking: if the CRM tables are missing it is simply skipped.
    if (id) {
      try {
        const customer = await findOrCreateCustomer({ name: b.name, phone: b.phone, email: b.email });
        if (customer) await adminDb().from("bookings").update({ customer_id: customer.id }).eq("id", id);
      } catch (e) {
        console.error("Customer link skipped:", e instanceof Error ? e.message : e);
      }
      // Draft quotation for staff to check (never sent automatically).
      try {
        quote = await draftQuoteFromRequest(id);
      } catch (e) {
        console.error("Auto quotation skipped:", e instanceof Error ? e.message : e);
      }
    }
  }

  const mail = await sendBookingEmails({ ...b, id, quote });
  if (!mail.sent) console.error("Booking email not sent:", mail.error);

  return { ok: true };
}
