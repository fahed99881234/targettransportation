import Link from "next/link";

// Small shared pieces for the admin screens (server-safe, no hooks).

export const inputCls =
  "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";
export const labelCls = "block text-xs font-medium text-ink/70";
export const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light disabled:opacity-60";
export const btnSecondary = "inline-flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-cream disabled:opacity-60";
export const btnGold = "inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy hover:bg-gold-dark hover:text-white disabled:opacity-60";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-black/5 bg-white p-5 shadow-sm ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-semibold uppercase tracking-wider text-navy/70">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "error" | "success" | "warn"; children: React.ReactNode }) {
  const cls = {
    info: "bg-sky-50 text-sky-900",
    error: "bg-red-50 text-red-700",
    success: "bg-green-50 text-green-800",
    warn: "bg-amber-50 text-amber-900",
  }[kind];
  return <div role={kind === "error" ? "alert" : undefined} className={`rounded-xl px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export function Empty({ title, children, href, cta }: { title: string; children?: React.ReactNode; href?: string; cta?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center">
      <p className="font-semibold text-navy">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-sm text-ink/60">{children}</p>}
      {href && cta && (
        <Link href={href} className={`${btnPrimary} mt-5`}>
          {cta}
        </Link>
      )}
    </div>
  );
}

/** Shown when a table is missing because supabase/tbms.sql has not been run yet. */
export function SetupNeeded({ error }: { error: string }) {
  return (
    <Notice kind="warn">
      <p className="font-semibold">Database setup needed</p>
      <p className="mt-1">
        Run <code>web/supabase/tbms.sql</code> once in Supabase → SQL Editor, then reload this page.
      </p>
      <p className="mt-1 text-xs opacity-70">Details: {error}</p>
    </Notice>
  );
}

export const fmtDate = (d: string | null | undefined, withTime = false) =>
  d
    ? new Date(d.length === 10 ? d + "T12:00:00Z" : d).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        timeZone: "Asia/Riyadh",
      })
    : "—";
