import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: { absolute: "Admin – Target Transportation" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection(); // admin is always rendered per request, never cached
  const admin = await currentAdmin();
  return (
    <div className="min-h-screen bg-slate-50">
      {admin && (
        <div className="bg-navy text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/admin/bookings/" className="text-sm font-bold tracking-wide">Admin Panel</Link>
            <nav className="flex gap-1 text-sm font-medium">
              <Link href="/admin/bookings/" className="rounded-lg px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white">Bookings</Link>
              <Link href="/admin/pages/" className="rounded-lg px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white">Pages &amp; Blog</Link>
              <a href="/" target="_blank" className="rounded-lg px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white">View site ↗</a>
            </nav>
            <form action={signOut} className="ml-auto flex items-center gap-3 text-sm">
              <span className="hidden text-white/60 sm:inline">{admin}</span>
              <button className="rounded-lg border border-white/20 px-3 py-1.5 hover:bg-white/10">Log out</button>
            </form>
          </div>
        </div>
      )}
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
