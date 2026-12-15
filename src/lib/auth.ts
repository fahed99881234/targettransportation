import { redirect } from "next/navigation";
import { cache } from "react";
import { can, roles, type Area, type Role } from "./roles";
import { adminDb, authClient, hasSupabase } from "./supabase";

const admins = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/** Owners: the emails in ADMIN_EMAILS. They always have full access. */
export const isAdminEmail = (email?: string | null) => !!email && admins().includes(email.toLowerCase());

export type Staff = { email: string; name: string; role: Role; mfaPending: boolean; mfaOn: boolean };

/** Staff row for an email (not owners). Null if none, inactive, or the table is not created yet. */
export async function staffRole(email: string): Promise<{ name: string; role: Role } | null> {
  const { data, error } = await adminDb().from("staff").select("name, role, active").eq("email", email.toLowerCase()).maybeSingle();
  if (error || !data || !data.active || !(roles as readonly string[]).includes(data.role)) return null;
  return { name: data.name ?? "", role: data.role as Role };
}

/** The logged-in staff member (owner or staff table), once per request. */
export const currentStaff = cache(async (): Promise<Staff | null> => {
  if (!hasSupabase) return null;
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  let who: { name: string; role: Role } | null = isAdminEmail(email) ? { name: "", role: "owner" } : null;
  if (!who) who = await staffRole(email);
  if (!who) return null;
  // Two-step login: a user with an authenticator app must enter its code before using the admin.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const mfaOn = aal?.nextLevel === "aal2";
  const mfaPending = mfaOn && aal?.currentLevel !== "aal2";
  return { email, name: who.name, role: who.role, mfaPending, mfaOn };
});

/** The logged-in staff email, or null (also null while the 2-step code is still needed). */
export async function currentAdmin(): Promise<string | null> {
  const s = await currentStaff();
  return s && !s.mfaPending ? s.email : null;
}

/** Use at the top of every admin page and admin server action. With an area, the role must allow it. */
export async function requireAdmin(area?: Area): Promise<string> {
  const s = await currentStaff();
  if (!s) redirect("/admin/login/");
  if (s.mfaPending) redirect("/admin/login/mfa/");
  if (area && !can(s.role, area)) redirect(`/admin/?denied=${area}`);
  return s.email;
}
