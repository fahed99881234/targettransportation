import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { RateCard } from "@/lib/rates";
import { adminDb } from "@/lib/supabase";
import { getSettings } from "@/lib/tbms";
import { ConfirmButton } from "../../bookings/BookingControls";
import { deleteRate } from "../../tbms-actions";
import { Card, Notice } from "../../ui";
import RateForm from "../RateForm";

export default async function EditRate({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("pricing");
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = adminDb();
  const [{ data }, { data: fleet }, settings] = await Promise.all([
    db.from("rate_cards").select("*").eq("id", id).maybeSingle(),
    db.from("vehicles").select("id, name, category").eq("active", true).order("sort_order"),
    getSettings(),
  ]);
  if (!data) notFound();
  return (
    <div className="max-w-5xl">
      <Link href="/admin/pricing/" className="text-sm text-ink/60 hover:underline">← Rate list</Link>
      <h1 className="mb-6 mt-1 text-2xl font-bold">Edit price</h1>
      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      <Card>
        <RateForm rate={data as RateCard} fleet={fleet ?? []} defaultCurrency={settings.defaultCurrency} />
        <form action={deleteRate} className="mt-4 border-t border-black/5 pt-3 text-end">
          <input type="hidden" name="id" value={id} />
          <ConfirmButton message="Delete this price?" className="text-xs text-red-600 hover:underline">Delete price</ConfirmButton>
        </form>
      </Card>
    </div>
  );
}
