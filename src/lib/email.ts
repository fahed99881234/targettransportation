import { Resend } from "resend";
import { site, waLink } from "./site";

export type BookingEmailData = {
  id?: string;
  quote?: { id: string; number: string; priced: boolean } | null;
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
        ${b.quote ? `<p style="margin-top:16px;background:#faf5e5;padding:12px 14px;border-radius:10px">Draft quotation <b>${esc(b.quote.number)}</b> is ready ${b.quote.priced ? "with the price from your rate list" : "<b>without a price</b> (route not in the rate list)"}. <a href="${site.url}/admin/quotations/${b.quote.id}/" style="color:#b98330;font-weight:600">Check and send it →</a></p>` : ""}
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

export type QuotationEmailData = {
  to: string;
  customerName: string;
  number: string;
  route: string;
  link: string;
  validUntil: string | null;
  company: string;
  whatsapp: string;
  language: "en" | "ar";
};

/** Sends the customer a link to their quotation (view, download PDF, accept). */
export async function sendQuotationEmail(q: QuotationEmailData): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false, error: "Resend is not configured (RESEND_API_KEY / EMAIL_FROM)" };
  const ar = q.language === "ar";
  const wa = q.whatsapp.replace(/[^\d]/g, "");
  const button = `<a href="${q.link}" style="display:inline-block;background:#dca54a;color:#0f172a;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">${ar ? "عرض عرض السعر" : "View your quotation"}</a>`;
  const body = ar
    ? `<div dir="rtl" style="text-align:right">
        <p>مرحباً ${esc(q.customerName)}،</p>
        <p>شكراً لتواصلك معنا. عرض السعر رقم <b>${esc(q.number)}</b> لرحلتك <b>${esc(q.route)}</b> جاهز.</p>
        ${q.validUntil ? `<p>العرض صالح حتى ${esc(q.validUntil)}.</p>` : ""}
        <p style="margin:24px 0">${button}</p>
        <p>يمكنك من الرابط تحميل العرض بصيغة PDF وقبوله مباشرة. للاستفسار تواصل معنا عبر <a href="https://wa.me/${wa}" style="color:#b98330">واتساب</a>.</p>
      </div>`
    : `<p>Dear ${esc(q.customerName)},</p>
       <p>Thank you for contacting us. Your quotation <b>${esc(q.number)}</b> for <b>${esc(q.route)}</b> is ready.</p>
       ${q.validUntil ? `<p>The offer is valid until ${esc(q.validUntil)}.</p>` : ""}
       <p style="margin:24px 0">${button}</p>
       <p>From the link you can download the PDF and accept the offer online. Questions? <a href="https://wa.me/${wa}" style="color:#b98330">WhatsApp us</a>.</p>`;
  try {
    const res = await new Resend(key).emails.send({
      from,
      to: q.to,
      subject: ar ? `عرض سعر ${q.number} – ${q.company}` : `Your quotation ${q.number} – ${q.company}`,
      html: layout(ar ? "عرض السعر" : "Your quotation", body),
    });
    if (res.error) return { sent: false, error: res.error.message };
    return { sent: true };
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export type DocumentEmail = { to: string; subject: string; heading: string; greeting: string; text: string; button: string; link: string; rtl: boolean };

/** Sends the customer a link to a document (invoice, receipt). */
export async function sendDocumentEmail(m: DocumentEmail): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false, error: "Resend is not configured (RESEND_API_KEY / EMAIL_FROM)" };
  const body = `<div${m.rtl ? ' dir="rtl" style="text-align:right"' : ""}>
      <p>${esc(m.greeting)}</p>
      <p>${esc(m.text)}</p>
      <p style="margin:24px 0"><a href="${m.link}" style="display:inline-block;background:#dca54a;color:#0f172a;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">${esc(m.button)}</a></p>
    </div>`;
  try {
    const res = await new Resend(key).emails.send({ from, to: m.to, subject: m.subject, html: layout(m.heading, body) });
    if (res.error) return { sent: false, error: res.error.message };
    return { sent: true };
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Short alert to the team (BOOKING_NOTIFY_EMAIL), e.g. when a customer accepts a quotation. Never throws. */
export async function sendTeamAlert(subject: string, lines: [string, string][], link: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = (process.env.BOOKING_NOTIFY_EMAIL || site.email).split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || !from) return;
  try {
    await new Resend(key).emails.send({
      from,
      to,
      subject,
      html: layout(subject, `${table(lines)}<p style="margin-top:20px"><a href="${link}" style="color:#b98330;font-weight:600">Open in admin panel</a></p>`),
    });
  } catch (e) {
    console.error("team alert failed:", e instanceof Error ? e.message : e);
  }
}
