"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentStaff, isAdminEmail, requireAdmin } from "@/lib/auth";
import { adminDb, authClient } from "@/lib/supabase";
import { audit } from "@/lib/tbms";
import type { ActionResult } from "./tbms-actions";

const s = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const staffRoles = ["manager", "sales", "accounts", "dispatcher"];
const back = (msg: string, kind: "error" | "saved" = "error") => redirect(`/admin/staff/?${kind}=${encodeURIComponent(msg)}`);

/** Finds a login (Supabase Auth user) by email. */
async function findUser(email: string) {
  const db = adminDb();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

function checkPassword(p: string) {
  if (p.length < 10) return "The password must be at least 10 characters.";
  if (!/[a-zA-Z]/.test(p) || !/\d/.test(p)) return "Use letters and numbers in the password.";
  return null;
}

/** Adds or updates a staff member; with a password, also creates their login or sets a new password. */
export async function saveStaff(form: FormData) {
  const actor = await requireAdmin("staff");
  const email = s(form.get("email")).toLowerCase();
  const name = s(form.get("name"), 80);
  const role = s(form.get("role"), 20);
  const password = String(form.get("password") ?? "");
  const active = form.get("active") !== "off";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back("Enter a valid email.");
  if (isAdminEmail(email)) back("This email is an owner (ADMIN_EMAILS) and already has full access.");
  if (!staffRoles.includes(role)) back("Choose a role.");
  if (password) {
    const bad = checkPassword(password);
    if (bad) back(bad);
  }
  const db = adminDb();
  const { error } = await db.from("staff").upsert({ email, name, role, active, created_by: actor });
  if (error) back(error.message + (error.message.includes("staff") ? " — run supabase/tbms.sql again." : ""));
  if (password) {
    const user = await findUser(email);
    const res = user
      ? await db.auth.admin.updateUserById(user.id, { password })
      : await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (res.error) back("Saved the role, but the login could not be set: " + res.error.message);
  }
  await audit(actor, "staff.save", "staff", email, { role, active, password: password ? "set" : undefined });
  revalidatePath("/admin/staff/");
  back(password ? `${email} saved. Give them the password privately; they can change it under My account.` : `${email} saved.`, "saved");
}

/** Removes access. The login itself stays (Supabase) but can no longer open the admin. */
export async function removeStaff(email: string) {
  const actor = await requireAdmin("staff");
  await adminDb().from("staff").delete().eq("email", email.toLowerCase());
  await audit(actor, "staff.remove", "staff", email);
  revalidatePath("/admin/staff/");
  back(`${email} removed.`, "saved");
}

// ───────────── My account: password and two-step login ─────────────

export async function changeMyPassword(_: unknown, form: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const p = String(form.get("password") ?? "");
  const bad = checkPassword(p);
  if (bad) return { ok: false, error: bad };
  if (p !== String(form.get("confirm") ?? "")) return { ok: false, error: "The two passwords are not the same." };
  const { error } = await (await authClient()).auth.updateUser({ password: p });
  if (error) return { ok: false, error: error.message };
  await audit(me, "account.password", "staff", me);
  return { ok: true, message: "Password changed." };
}

/** Step 1 of turning on two-step login: returns the QR code to scan. */
export async function startMfa(): Promise<{ ok: true; factorId: string; qr: string; secret: string } | { ok: false; error: string }> {
  await requireAdmin();
  const sb = await authClient();
  // Remove unfinished setups first, so a new QR can be made.
  const { data: list } = await sb.auth.mfa.listFactors();
  for (const f of list?.all ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}` });
  if (error || !data) return { ok: false, error: (error?.message ?? "Could not start.") + " Two-step login (TOTP) must be enabled in Supabase → Authentication → Multi-Factor." };
  return { ok: true, factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Step 2: the 6-digit code from the app proves it works; from now on it is asked at every login. */
export async function confirmMfa(factorId: string, code: string): Promise<ActionResult> {
  const me = await requireAdmin();
  const sb = await authClient();
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\D/g, "") });
  if (error) return { ok: false, error: "Wrong code. Check the time on your phone and try the newest code." };
  await audit(me, "account.mfa.on", "staff", me);
  revalidatePath("/admin/account/");
  return { ok: true, message: "Two-step login is on." };
}

export async function disableMfa(): Promise<ActionResult> {
  const me = await requireAdmin();
  const sb = await authClient();
  const { data } = await sb.auth.mfa.listFactors();
  for (const f of data?.all ?? []) {
    const { error } = await sb.auth.mfa.unenroll({ factorId: f.id });
    if (error) return { ok: false, error: error.message };
  }
  await audit(me, "account.mfa.off", "staff", me);
  revalidatePath("/admin/account/");
  return { ok: true, message: "Two-step login is off." };
}

/** At login: the code from the app, after the password. */
export async function verifyLoginCode(_: unknown, form: FormData): Promise<string | null> {
  const st = await currentStaff();
  if (!st) redirect("/admin/login/");
  const sb = await authClient();
  const { data } = await sb.auth.mfa.listFactors();
  const factor = data?.totp?.[0];
  if (!factor) redirect("/admin/");
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: String(form.get("code") ?? "").replace(/\D/g, "") });
  if (error) return "Wrong code. Try the newest code in your app.";
  await audit(st.email, "account.login.mfa", "staff", st.email);
  redirect("/admin/");
}
