"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { expenseCategories } from "@/lib/expenses";
import { paymentMethods } from "@/lib/invoice";
import { addDays, currencies, riyadhToday, toMinor, type Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { audit } from "@/lib/tbms";

const s = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/.test(v) ? v : null);

export async function saveExpense(form: FormData) {
  const actor = await requireAdmin("expenses");
  const db = adminDb();
  const id = uuid(form.get("id"));
  const currency = (currencies as readonly string[]).includes(s(form.get("currency"))) ? (s(form.get("currency")) as Currency) : "SAR";
  const spentOn = s(form.get("spent_on"), 10);
  const category = s(form.get("category"), 30);
  const row = {
    spent_on: /^\d{4}-\d{2}-\d{2}$/.test(spentOn) ? spentOn : riyadhToday(),
    category: category in expenseCategories ? category : "other",
    amount_minor: toMinor(s(form.get("amount"), 30), currency),
    currency,
    vehicle_id: uuid(form.get("vehicle_id")),
    driver_id: uuid(form.get("driver_id")),
    paid_to: s(form.get("paid_to"), 120) || null,
    method: s(form.get("method"), 20) in paymentMethods ? s(form.get("method"), 20) : "cash",
    reference: s(form.get("reference"), 120) || null,
    notes: s(form.get("notes"), 1000) || null,
    updated_at: new Date().toISOString(),
  };
  const back = id ? `/admin/expenses/${id}/` : "/admin/expenses/";
  if (row.amount_minor <= 0) redirect(`${back}?error=${encodeURIComponent("Enter the amount.")}`);
  if (row.spent_on > addDays(riyadhToday(), 1)) redirect(`${back}?error=${encodeURIComponent("The date cannot be in the future.")}`);
  const res = id
    ? await db.from("expenses").update(row).eq("id", id).select("id").single()
    : await db.from("expenses").insert({ ...row, created_by: actor }).select("id").single();
  if (res.error) redirect(`${back}?error=${encodeURIComponent(res.error.message + (res.error.message.includes("expenses") ? " — run supabase/tbms.sql again." : ""))}`);
  await audit(actor, id ? "expense.update" : "expense.create", "expense", res.data!.id, { amount: row.amount_minor, category: row.category });
  revalidatePath("/admin/expenses/");
  redirect(`/admin/expenses/?saved=1&month=${row.spent_on.slice(0, 7)}`);
}

export async function deleteExpense(id: string) {
  const actor = await requireAdmin("expenses");
  await adminDb().from("expenses").delete().eq("id", id);
  await audit(actor, "expense.delete", "expense", id);
  revalidatePath("/admin/expenses/");
  redirect("/admin/expenses/");
}
