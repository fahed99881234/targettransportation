import type { Metadata } from "next";
import { connection } from "next/server";
import { currentStaff } from "@/lib/auth";
import { signOut } from "./actions";
import AdminNav from "./AdminNav";

export const metadata: Metadata = {
  title: { absolute: "Admin – Target Transportation" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection(); // admin is always rendered per request, never cached
  const staff = await currentStaff();
  if (!staff || staff.mfaPending) {
    return (
      <div className="min-h-screen bg-slate-50">
        <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav email={staff.email} role={staff.role} signOut={signOut} />
      <main className="px-4 py-6 sm:px-6 lg:ms-60 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
