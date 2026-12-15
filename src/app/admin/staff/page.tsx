import { requireAdmin } from "@/lib/auth";
import { roleHelp, roleLabel, type Role } from "@/lib/roles";
import { adminDb } from "@/lib/supabase";
import { ConfirmButton } from "../bookings/BookingControls";
import { removeStaff, saveStaff } from "../staff-actions";
import { btnPrimary, Card, fmtDate, inputCls, labelCls, Notice, PageHeader, SetupNeeded } from "../ui";

type StaffRow = { email: string; created_at: string; created_by: string | null; name: string; role: Role; active: boolean };
const assignable: Role[] = ["manager", "sales", "accounts", "dispatcher"];

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdmin("staff");
  const sp = await searchParams;
  const { data, error } = await adminDb().from("staff").select("*").order("name");
  const owners = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (error) {
    return (
      <div>
        <PageHeader title="Staff" />
        <SetupNeeded error={error.message} />
      </div>
    );
  }
  const rows = (data ?? []) as StaffRow[];
  return (
    <div>
      <PageHeader title="Staff & roles" subtitle="Who can log in to the admin, and what each person can open." />
      <div className="mb-4 space-y-3">
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
        {sp.saved && <Notice kind="success">{sp.saved}</Notice>}
      </div>

      <Card title="Add or update a person" className="mb-6">
        <form action={saveStaff} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelCls}>
            Email (their login)
            <input name="email" type="email" required className={inputCls} />
          </label>
          <label className={labelCls}>
            Name
            <input name="name" className={inputCls} />
          </label>
          <label className={labelCls}>
            Role
            <select name="role" defaultValue="sales" className={inputCls}>
              {assignable.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Password (new person, or to reset)
            <input name="password" type="password" minLength={10} autoComplete="new-password" className={inputCls} placeholder="leave empty to keep" />
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button className={btnPrimary}>Save</button>
          </div>
        </form>
        <ul className="mt-4 grid gap-1 text-xs text-ink/60 sm:grid-cols-2">
          {assignable.map((r) => <li key={r}><b>{roleLabel[r]}:</b> {roleHelp[r]}</li>)}
        </ul>
      </Card>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-black/5 text-left text-xs uppercase tracking-wider text-ink/55">
            <tr>
              <th className="px-4 py-3 font-medium">Person</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Added</th>
              <th className="px-4 py-3 text-right font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {owners.map((o) => (
              <tr key={o}>
                <td className="px-4 py-3"><span className="font-medium text-navy">{o}</span></td>
                <td className="px-4 py-3">Owner</td>
                <td className="px-4 py-3 text-xs text-ink/50">set in Vercel (ADMIN_EMAILS)</td>
                <td />
              </tr>
            ))}
            {rows.map((r) => (
              <tr key={r.email} className={r.active ? "" : "opacity-60"}>
                <td className="px-4 py-3">
                  <span className="block font-medium text-navy">{r.name || r.email}</span>
                  {r.name && <span className="block text-xs text-ink/50">{r.email}</span>}
                </td>
                <td className="px-4 py-3">
                  <form action={saveStaff} className="flex items-center gap-2">
                    <input type="hidden" name="email" value={r.email} />
                    <input type="hidden" name="name" value={r.name} />
                    <select name="role" defaultValue={r.role} className="rounded-lg border border-black/10 px-2 py-1 text-sm">
                      {assignable.map((x) => <option key={x} value={x}>{roleLabel[x]}</option>)}
                    </select>
                    <select name="active" defaultValue={r.active ? "on" : "off"} className="rounded-lg border border-black/10 px-2 py-1 text-sm">
                      <option value="on">Active</option>
                      <option value="off">Blocked</option>
                    </select>
                    <button className="text-xs text-gold-dark hover:underline">Update</button>
                  </form>
                </td>
                <td className="px-4 py-3 text-xs text-ink/50">{fmtDate(r.created_at)}{r.created_by ? ` by ${r.created_by}` : ""}</td>
                <td className="px-4 py-3 text-right">
                  <form action={removeStaff.bind(null, r.email)}>
                    <ConfirmButton message={`Remove ${r.email}? They will no longer be able to open the admin.`} className="text-xs text-red-600 hover:underline">Remove</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
