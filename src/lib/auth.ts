import { redirect } from "next/navigation";
import { authClient, hasSupabase } from "./supabase";

const admins = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const isAdminEmail = (email?: string | null) => !!email && admins().includes(email.toLowerCase());

/** The logged-in admin's email, or null. */
export async function currentAdmin(): Promise<string | null> {
  if (!hasSupabase) return null;
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  return isAdminEmail(data.user?.email) ? data.user!.email! : null;
}

/** Use at the top of every admin page and admin server action. */
export async function requireAdmin(): Promise<string> {
  const email = await currentAdmin();
  if (!email) redirect("/admin/login/");
  return email;
}
