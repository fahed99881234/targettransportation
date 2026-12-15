import Link from "next/link";
import { currentStaff, requireAdmin } from "@/lib/auth";
import { can, roleLabel, type Area } from "@/lib/roles";
import { headlineOption, isoDaysAgo, money, optionTotals, riyadhToday, routeText, statusBadge, statusLabel, type QuotationRow } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { expireOldQuotes } from "@/lib/tbms";
import { invoiceTotalsByCurrency } from "./invoices/load";
import { btnGold, btnSecondary, Card, Empty, fmtDate, PageHeader, SetupNeeded } from "./ui";

type QuoteLite = Pick<QuotationRow, "id" | "number" | "status" | "created_at" | "currency" | "journey" | "options" | "vat_percent" | "accepted_option" | "responded_at"> & {
  customers: { name: string } | null;
};

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  await requireAdmin();
  const me = (await currentStaff())!;
  const { denied } = await searchParams;
  const may = (a: Area) => can(me.role, a);
  await expireOldQuotes().catch(() => {});
  const db = adminDb();
  const today = riyadhToday();
  const monthStart = today.slice(0, 8) + "01";

  const [newReq, upcoming, quotes, activity, invoices] = await Promise.all([
    db.from("bookings").select("id", { count: "exact", head: true }).eq("status", "new"),
    db
      .from("bookings")
      .select("id, name, pickup, dropoff, travel_date, travel_time, vehicle")
      .in("status", ["confirmed", "assigned", "on_the_way", "picked_up"])
      .gte("travel_date", today)
      .order("travel_date")
      .limit(8),
    db
      .from("quotations")
      .select("id, number, status, created_at, currency, journey, options, vat_percent, accepted_option, responded_at, customers(name)")
      .gte("created_at", isoDaysAgo(90))
      .order("created_at", { ascending: false })
      .limit(500),
    db.from("audit_logs").select("created_at, actor, action, entity, entity_id").order("created_at", { ascending: false }).limit(12),
    db.from("invoices").select("status, currency, total_minor, due_date, payments(kind, amount_minor)").eq("status", "issued").limit(2000),
  ]);

  if (quotes.error) {
    return (
      <div>
        <PageHeader title="Overview" />
        <SetupNeeded error={quotes.error.message} />
      </div>
    );
  }

  const qs = (quotes.data ?? []) as unknown as QuoteLite[];
  const open = qs.filter((q) => ["approved", "sent", "viewed"].includes(q.status));
  const decided = qs.filter((q) => ["accepted", "converted", "rejected", "expired"].includes(q.status));
  const won = decided.filter((q) => q.status === "accepted" || q.status === "converted");
  const wonThisMonth = qs.filter((q) => (q.status === "accepted" || q.status === "converted") && (q.responded_at ?? q.created_at) >= monthStart);
  const valueByCur = new Map<string, number>();
  for (const q of wonThisMonth) {
    const o = headlineOption(q);
    if (o) valueByCur.set(q.currency, (valueByCur.get(q.currency) ?? 0) + optionTotals(o, Number(q.vat_percent)).total);
  }
  const conversion = decided.length ? Math.round((won.length / decided.length) * 100) : null;

  // Invoices table may not exist yet if tbms.sql was not re-run: then the tile shows "—".
  const owed = Object.entries(invoiceTotalsByCurrency((invoices.data ?? []) as unknown as Parameters<typeof invoiceTotalsByCurrency>[0])).filter(([, t]) => t.outstanding > 0);
  const overdue = owed.reduce((a, [, t]) => a + (t.overdue > 0 ? 1 : 0), 0);

  const kpis = [
    { area: "bookings" as Area, label: "New website requests", value: String(newReq.count ?? 0), href: "/admin/bookings/?status=new", hint: "Waiting for a quotation" },
    { area: "quotations" as Area, label: "Open quotations", value: String(open.length), href: "/admin/quotations/?status=open", hint: "Sent, waiting for the customer" },
    {
      area: "quotations" as Area,
      label: "Accepted this month",
      value: valueByCur.size ? [...valueByCur].map(([c, v]) => money(v, c as QuoteLite["currency"])).join(" + ") : "—",
      href: "/admin/quotations/?status=accepted",
      hint: `${wonThisMonth.length} quotation${wonThisMonth.length === 1 ? "" : "s"}, incl. VAT`,
    },
    {
      area: "invoices" as Area,
      label: "Unpaid invoices",
      value: owed.length ? owed.map(([c, v]) => money(v.outstanding, c as QuoteLite["currency"])).join(" + ") : "—",
      href: "/admin/invoices/?status=unpaid",
      hint: overdue ? "Some are past the due date" : "Balance still to collect",
    },
    { area: "quotations" as Area, label: "Conversion (90 days)", value: conversion === null ? "—" : `${conversion}%`, href: "/admin/quotations/", hint: `${won.length} won of ${decided.length} decided` },
  ];

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" })}
        actions={
          <>
            {may("bookings") && <Link href="/admin/bookings/?status=new" className={btnSecondary}>Website requests</Link>}
            {may("quotations") && <Link href="/admin/quotations/new/" className={btnGold}>+ New quotation</Link>}
          </>
        }
      />
      {denied && (
        <div className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your role ({roleLabel[me.role]}) cannot open that page. Ask the owner or a manager if you need it.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.filter((k) => may(k.area)).map((k) => (
          <Link key={k.label} href={k.href} className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:border-gold/40">
            <p className="text-xs font-medium uppercase tracking-wider text-ink/55">{k.label}</p>
            <p className="mt-2 text-2xl font-bold text-navy">{k.value}</p>
            <p className="mt-1 text-xs text-ink/50">{k.hint}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {may("quotations") && <Card title="Recent quotations" className="xl:col-span-2" actions={<Link href="/admin/quotations/" className="text-sm text-gold-dark hover:underline">All →</Link>}>
          {qs.length === 0 ? (
            <Empty title="No quotations yet" href="/admin/quotations/new/" cta="Create the first quotation">
              Turn a website request into a professional PDF quotation in a few minutes.
            </Empty>
          ) : (
            <ul className="divide-y divide-black/5">
              {qs.slice(0, 8).map((q) => {
                const o = headlineOption(q);
                return (
                  <li key={q.id}>
                    <Link href={`/admin/quotations/${q.id}/`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-slate-50">
                      <span className="w-32 font-mono text-xs text-ink/60">{q.number}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-navy">{routeText(q.journey)}</span>
                        <span className="block truncate text-xs text-ink/55">{q.customers?.name ?? "—"}</span>
                      </span>
                      <span className="text-sm font-semibold text-navy">{o ? money(optionTotals(o, Number(q.vat_percent)).total, q.currency) : "—"}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge[q.status]}`}>{statusLabel[q.status]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>}

        <Card title="Upcoming trips" actions={<Link href="/admin/dispatch/" className="text-sm text-gold-dark hover:underline">Dispatch →</Link>}>
          {(upcoming.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-ink/55">No confirmed trips coming up.</p>
          ) : (
            <ul className="space-y-3">
              {(upcoming.data ?? []).map((b) => (
                <li key={b.id} className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-xs font-semibold text-gold-dark">
                    {fmtDate(b.travel_date)} {b.travel_time ?? ""}
                  </p>
                  <p className="truncate text-sm font-medium text-navy">{b.pickup} → {b.dropoff}</p>
                  <p className="truncate text-xs text-ink/55">{[b.name, b.vehicle].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {may("staff") && <Card title="Recent activity" className="mt-6">
        {(activity.data ?? []).length === 0 ? (
          <p className="py-4 text-center text-sm text-ink/55">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y divide-black/5 text-sm">
            {(activity.data ?? []).map((a, i) => (
              <li key={i} className="flex flex-wrap gap-x-4 py-2">
                <span className="w-40 text-xs text-ink/50">{fmtDate(a.created_at, true)}</span>
                <span className="flex-1 text-navy">{a.action.replaceAll(".", " · ")}</span>
                <span className="text-xs text-ink/50">{a.actor}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>}
    </div>
  );
}
