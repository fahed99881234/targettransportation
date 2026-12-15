import { Resend } from "resend";
import { site, waLink } from "./site";

export type BookingEmailData = {
  id?: string;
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
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function table(rows: [string, string][]) {
  return `<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="border-bottom:1px solid #eee;color:#666">${esc(k)}</td><td style="border-bottom:1px solid #eee;color:#0f172a;font-weight:600">${esc(v)}</td></tr>`
    )
    .join("")}</table>`;
}

const layout = (title: string, body: string) => `
<div style="background:#faf5e5;padding:24px">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden">
    <div style="background:#0f172a;padding:20px 24px;color:#dca54a;font-family:Arial,sans-serif;font-size:18px;font-weight:700">${esc(site.name)}</div>
    <div style="padding:24px;font-family:Arial,sans-serif;color:#4a4a4a;font-size:15px;line-height:1.6">
      <h2 style="color:#0f172a;margin:0 0 16px">${esc(title)}</h2>
      ${body}
    </div>
  </div>
</div>`;

/** Sends the new-booking alert to the team and, if given, a confirmation to the customer. Never throws. */
export async function sendBookingEmails(b: BookingEmailData): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = (process.env.BOOKING_NOTIFY_EMAIL || site.email).split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || !from) return { sent: false, error: "Resend is not configured" };

  const resend = new Resend(key);
  const details = table([
    ["Name", b.name],
    ["Phone", b.phone],
    ["Email", b.email],
    ["Pickup", b.pickup],
    ["Drop-off", b.dropoff],
    ["Date", b.date],
    ["Time", b.time],
    ["Passengers", b.passengers],
    ["Vehicle", b.vehicle],
    ["Notes", b.notes],
  ]);

  try {
    const phoneDigits = b.phone.replace(/[^\d]/g, "");
    const admin = await resend.emails.send({
      from,
      to,
      replyTo: b.email || undefined,
      subject: `New booking: ${b.pickup} → ${b.dropoff}${b.date ? ` (${b.date})` : ""}`,
      html: layout(
        "New booking request",
        `${details}
        <p style="margin-top:20px">
          ${phoneDigits ? `<a href="https://wa.me/${phoneDigits}" style="background:#25D366;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:600">WhatsApp customer</a>` : ""}
          <a href="${site.url}/admin/bookings/" style="margin-left:8px;color:#b98330;font-weight:600">Open admin panel</a>
        </p>
        <p style="font-size:12px;color:#999">From page: ${esc(b.sourcePage || "/")}</p>`
      ),
    });
    if (admin.error) return { sent: false, error: admin.error.message };

    if (b.email) {
      await resend.emails.send({
        from,
        to: b.email,
        replyTo: to[0],
        subject: `We received your booking request – ${site.name}`,
        html: layout(
          `Thank you${b.name ? `, ${b.name}` : ""}!`,
          `<p>We have received your booking request. Our team will contact you shortly on WhatsApp or by phone to confirm the fare and driver details.</p>
          ${details}
          <p style="margin-top:20px">Need help now? <a href="${waLink()}" style="color:#b98330;font-weight:600">WhatsApp us</a> or call <a href="tel:${site.phone}" style="color:#b98330;font-weight:600">${site.phoneDisplay}</a>.</p>`
        ),
      });
    }
    return { sent: true };
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : String(e) };
  }
}
