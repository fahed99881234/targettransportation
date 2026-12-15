import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { ExpenseRow } from "@/lib/expenses";
import type { Currency } from "@/lib/quote";
import { adminDb } from "@/lib/supabase";
import { ConfirmButton } from "../../bookings/BookingControls";
import { deleteExpense } from "../../expense-actions";
import { Card, fmtDate, Notice } from "../../ui";
import ExpenseForm from "../ExpenseForm";

export default async function EditExpense({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("expenses");
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = adminDb();
  const [{ data }, vehicles, drivers] = await Promise.all([
    db.from("expenses").select("*").eq("id", id).maybeSingle(),
    db.from("vehicles").select("id, name, plate").order("name"),
    db.from("drivers").select("id, name").order("name"),
  ]);
  if (!data) notFound();
  const e = data as ExpenseRow;
  return (
    <div>
      <Link href={`/admin/expenses/?month=${e.spent_on.slice(0, 7)}`} className="text-sm text-ink/60 hover:underline">← Expenses</Link>
      <h1 className="mb-1 mt-1 text-2xl font-bold">Edit expense</h1>
      <p className="mb-5 text-sm text-ink/60">Added {fmtDate(e.created_at, true)}{e.created_by ? ` by ${e.created_by}` : ""}</p>
      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      <Card>
        <ExpenseForm
          e={e}
          vehicles={(vehicles.data ?? []).map((v) => ({ id: v.id, label: `${v.name}${v.plate ? ` · ${v.plate}` : ""}` }))}
          drivers={(drivers.data ?? []) as { id: string; name: string }[]}
          currency={e.currency as Currency}
        />
        <form action={deleteExpense.bind(null, e.id)} className="mt-4 text-right">
          <ConfirmButton message="Delete this expense?" className="text-xs text-red-600 hover:underline">Delete expense</ConfirmButton>
        </form>
      </Card>
    </div>
  );
}
