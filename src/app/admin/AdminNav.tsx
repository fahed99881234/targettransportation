"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { areaOf, can, roleLabel, type Role } from "@/lib/roles";

const items = [
  { href: "/admin/", label: "Overview", icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/admin/quotations/", label: "Quotations", icon: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" },
  { href: "/admin/bookings/", label: "Bookings", icon: "M4 6h16v14H4zM4 10h16M9 3v5M15 3v5" },
  { href: "/admin/dispatch/", label: "Dispatch", icon: "M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" },
  { href: "/admin/drivers/", label: "Drivers", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0M9 17h6" },
  { href: "/admin/invoices/", label: "Invoices", icon: "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4" },
  { href: "/admin/receipts/", label: "Receipts", icon: "M4 4h16v13l-3 3H4zM8 9h8M8 13h5M14 17l2 2 4-4" },
  { href: "/admin/expenses/", label: "Expenses", icon: "M3 7h18v12H3zM3 11h18M7 15h3M16 3l-4 4-4-4" },
  { href: "/admin/reports/", label: "Reports", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/admin/customers/", label: "Customers", icon: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M17 11a3 3 0 100-6M22 21a6 6 0 00-5-5.9" },
  { href: "/admin/pricing/", label: "Pricing", icon: "M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" },
  { href: "/admin/vehicles/", label: "Vehicles", icon: "M3 13l2-6h14l2 6v5H3zM3 13h18M7 18v2M17 18v2M7 15.5h.01M17 15.5h.01" },
  { href: "/admin/pages/", label: "Website pages", icon: "M4 4h16v16H4zM4 9h16M9 9v11" },
  { href: "/admin/staff/", label: "Staff & roles", icon: "M16 11a3 3 0 100-6 3 3 0 000 6zM8 11a3 3 0 100-6 3 3 0 000 6zM2 20a6 6 0 0112 0M14 20a6 6 0 018 0" },
  { href: "/admin/settings/", label: "Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 3h-4l-.5 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 000 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2L10 21h4l.5-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" },
];

export default function AdminNav({ email, role, signOut }: { email: string; role: Role; signOut: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin/" ? path === "/admin" || path === "/admin/" : path.startsWith(href.slice(0, -1)));

  const nav = (
    <nav className="flex flex-col gap-1 px-3">
      {items.filter((it) => can(role, areaOf(it.href))).map((it) => (
        <Link
          key={it.href}
          href={it.href}
          onClick={() => setOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            active(it.href) ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={it.icon} />
          </svg>
          {it.label}
        </Link>
      ))}
    </nav>
  );

  const foot = (
    <div className="border-t border-white/10 px-6 py-4 text-sm">
      <a href="/" target="_blank" className="block text-white/65 hover:text-white">View website ↗</a>
      <Link href="/admin/account/" onClick={() => setOpen(false)} className="mt-3 block truncate text-xs text-white/55 hover:text-white" title={email}>
        {email} · {roleLabel[role]}
      </Link>
      <Link href="/admin/account/" onClick={() => setOpen(false)} className="mt-1 block text-white/65 hover:text-white">My account</Link>
      <form action={signOut}>
        <button className="mt-2 text-white/75 hover:text-white">Log out</button>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-60 flex-col bg-navy text-white lg:flex">
        <Link href="/admin/" className="px-6 py-6 text-base font-bold tracking-wide">
          Target <span className="text-gold">Admin</span>
        </Link>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        {foot}
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 text-white lg:hidden">
        <Link href="/admin/" className="font-bold">Target <span className="text-gold">Admin</span></Link>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu" className="rounded-lg p-2 hover:bg-white/10">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 top-[60px] z-20 flex flex-col bg-navy pt-2 text-white lg:hidden">
          <div className="flex-1 overflow-y-auto">{nav}</div>
          {foot}
        </div>
      )}
    </>
  );
}
