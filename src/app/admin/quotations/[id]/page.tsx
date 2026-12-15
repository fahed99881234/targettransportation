import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { headlineOption, isExpired, money, optionTotals, routeText, statusBadge, statusLabel, type QuoteInput, type QuotationRow } from "@/lib/quote";
import { site } from "@/lib/site";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { deleteQuotation, duplicateQuotation } from "../../tbms-actions";
import { fmtDate } from "../../ui";
import { docSettings, loadVehicles } from "../load";
import QuoteActions from "../QuoteActions";
import QuoteBuilder from "../QuoteBuilder";

type Row = QuotationRow & { customers: { id: string; code: string | null; name: string; company: string | null; email: string | null; phone: string | null; type: string; blocked: boolean; blocked_reason: string | null; vip: boolean } | null };

export default async function EditQuotation({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("quotations");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = adminDb();
  const { data } = await db.from("quotations").select("*, customers(id, code, name, company, email, phone, type, blocked, blocked_reason, vip)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const q = data as Row;
  const [settings, vehicles, revisions, log] = await Promise.all([
    getSettings(),
    loadVehicles(),
    db.from("quotation_revisions").select("revision, created_at, created_by").eq("quotation_id", id).order("revision", { ascending: false }),
    db.from("audit_logs").select("created_at, actor, action").eq("entity", "quotation").eq("entity_id", id).order("created_at", { ascending: false }).limit(30),
  ]);
  const c = q.customers;
  const link = `${site.url}/q/${q.public_token}/`;
  const head = headlineOption(q);
  const total = head ? money(optionTotals(head, Number(q.vat_percent)).total, q.currency) : "";
  const ar = q.language === "ar";
  const whatsappText = ar
    ? `مرحباً ${c?.name ?? ""}،\nعرض السعر رقم ${q.number} لرحلتك ${routeText(q.journey)} جاهز.\nيمكنك مشاهدته وتحميله بصيغة PDF وقبوله من هنا:\n${link}\n\n${settings.displayName}`
    : `Hello ${c?.name ?? ""},\nYour quotation ${q.number} for ${routeText(q.journey)} is ready${total ? ` (${total})` : ""}.\nView, download the PDF and accept it here:\n${link}\n\n${settings.displayName}`;

  const initial: QuoteInput = {
    customer: { id: c?.id ?? null, name: c?.name ?? "", company: c?.company ?? "", email: c?.email ?? "", phone: c?.phone ?? "", type: (c?.type as QuoteInput["customer"]["type"]) ?? "individual" },
    language: q.language,
    currency: q.currency,
    validUntil: q.valid_until ?? "",
    tripType: q.trip_type,
    journeyType: q.journey_type ?? "",
    journey: q.journey,
    crossBorder: q.cross_border,
    options: q.options,
    vatPercent: Number(q.vat_percent),
    inclusions: q.inclusions,
    exclusions: q.exclusions,
    terms: q.terms,
    customerNotes: q.customer_notes ?? "",
    internalNotes: q.internal_notes ?? "",
    bookingRequestId: q.booking_request_id,
  };
  const accepted = q.accepted_option ? q.options.find((o) => o.id === q.accepted_option) : null;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/quotations/" className="text-sm text-ink/60 hover:underline">← All quotations</Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold">
            <span className="font-mono">{q.number}</span>
            {q.revision > 0 && <span className="text-base font-medium text-ink/50">rev {q.revision}</span>}
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadge[q.status]}`}>{statusLabel[q.status]}</span>
            {isExpired(q) && <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">Past validity date</span>}
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            {routeText(q.journey)} · created {fmtDate(q.created_at, true)}{q.created_by ? ` by ${q.created_by}` : ""}
            {c && (
              <>
                {" · "}
                <Link href={`/admin/customers/${c.id}/`} className="text-gold-dark hover:underline">{c.name || c.code}</Link>
                {c.vip && <span className="ms-1 rounded bg-gold/20 px-1.5 text-xs text-gold-dark">VIP</span>}
              </>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          {(q.status === "accepted" || q.status === "converted") && (
            <Link href={`/admin/invoices/new/?quotation=${q.id}`} className="rounded-lg bg-gold px-3.5 py-2 text-sm font-semibold text-navy hover:bg-gold-dark hover:text-white">
              Create invoice
            </Link>
          )}
          <form action={duplicateQuotation.bind(null, q.id)}>
            <button className="rounded-lg border border-black/10 bg-white px-3.5 py-2 text-sm text-navy hover:bg-cream">Duplicate</button>
          </form>
          {q.status === "draft" && !q.sent_at && (
            <form action={deleteQuotation.bind(null, q.id)}>
              <button className="rounded-lg px-3.5 py-2 text-sm text-red-600 hover:bg-red-50">Delete draft</button>
            </form>
          )}
        </div>
      </div>

      {c?.blocked && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          <b>Restricted customer.</b> {c.blocked_reason ?? "See the customer profile."}
        </p>
      )}

      <div className="mb-6 rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
        <QuoteActions
          id={q.id}
          status={q.status}
          link={link}
          whatsappText={whatsappText}
          customerPhone={c?.phone ?? ""}
          customerEmail={c?.email ?? ""}
          options={q.options.filter((o) => o.showInPdf).map((o) => ({ id: o.id, label: `${o.title}${o.vehicleName ? " – " + o.vehicleName : ""}` }))}
          bookingId={q.booking_id}
        />
        <div className="mt-4 grid gap-x-6 gap-y-1 border-t border-black/5 pt-3 text-xs text-ink/60 sm:grid-cols-2 lg:grid-cols-4">
          <span>Sent: {fmtDate(q.sent_at, true)}</span>
          <span>Opened by customer: {fmtDate(q.viewed_at, true)}</span>
          <span>Answered: {fmtDate(q.responded_at, true)}{accepted ? ` · chose ${accepted.title}` : ""}</span>
          <span>
            Booking:{" "}
            {q.booking_id ? <Link href="/admin/bookings/?status=active" className="text-gold-dark hover:underline">created</Link> : "—"}
          </span>
        </div>
        {q.response_note && <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-sm"><b>Customer note:</b> {q.response_note}</p>}
      </div>

      <QuoteBuilder
        key={`${q.id}-${q.revision}-${q.updated_at}`}
        id={q.id}
        number={q.number}
        revision={q.revision}
        issued={q.created_at}
        locked={q.status === "converted"}
        initial={initial}
        vehicles={vehicles}
        settings={docSettings(settings)}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-navy/70">Revision history</h2>
          {(revisions.data ?? []).length === 0 ? (
            <p className="text-sm text-ink/55">No earlier revisions. When you change a quotation that was already sent, the previous version is kept here.</p>
          ) : (
            <ul className="divide-y divide-black/5 text-sm">
              {(revisions.data ?? []).map((r) => (
                <li key={r.revision} className="flex items-center justify-between py-2">
                  <span>Revision {r.revision} · replaced {fmtDate(r.created_at, true)}{r.created_by ? ` by ${r.created_by}` : ""}</span>
                  <a href={`/admin/quotations/${q.id}/rev/${r.revision}/`} target="_blank" className="text-gold-dark hover:underline">View</a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-navy/70">Activity</h2>
          <ul className="divide-y divide-black/5 text-sm">
            {(log.data ?? []).map((a, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="text-navy">{a.action.replace("quotation.", "").replaceAll(".", " ")}</span>
                <span className="text-xs text-ink/50">{a.actor} · {fmtDate(a.created_at, true)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
