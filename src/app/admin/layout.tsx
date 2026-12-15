import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { site } from "@/lib/site";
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
        <header className="border-b border-black/5 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/admin/bookings/" className="flex items-center gap-2">
              <Image src={site.logo} alt="" width={100} height={33} className="h-8 w-auto" />
              <span className="text-sm font-semibold text-navy">Admin</span>
            </Link>
            <nav className="flex gap-1 text-sm font-medium">
              <Link href="/admin/bookings/" className="rounded-lg px-3 py-2 text-navy hover:bg-cream">Bookings</Link>
              <Link href="/admin/pages/" className="rounded-lg px-3 py-2 text-navy hover:bg-cream">Pages &amp; Blog</Link>
              <a href="/" target="_blank" className="rounded-lg px-3 py-2 text-navy hover:bg-cream">View site ↗</a>
            </nav>
            <form action={signOut} className="ml-auto flex items-center gap-3 text-sm">
              <span className="hidden text-ink/60 sm:inline">{admin}</span>
              <button className="rounded-lg border border-black/10 px-3 py-1.5 hover:bg-cream">Log out</button>
            </form>
          </div>
        </header>
      )}
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
