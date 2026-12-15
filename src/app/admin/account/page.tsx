import { requireAdmin, currentStaff } from "@/lib/auth";
import { roleHelp, roleLabel } from "@/lib/roles";
import { Card, PageHeader } from "../ui";
import { MfaSetup, PasswordForm } from "./client";

export default async function AccountPage() {
  await requireAdmin();
  const me = (await currentStaff())!;
  return (
    <div className="max-w-3xl">
      <PageHeader title="My account" subtitle={`${me.email} · ${roleLabel[me.role]}`} />
      <div className="space-y-6">
        <Card title="Access">
          <p className="text-sm text-ink/70"><b>{roleLabel[me.role]}:</b> {roleHelp[me.role]}</p>
        </Card>
        <Card title="Two-step login">
          <MfaSetup on={me.mfaOn} />
        </Card>
        <Card title="Change password">
          <PasswordForm />
        </Card>
      </div>
    </div>
  );
}
