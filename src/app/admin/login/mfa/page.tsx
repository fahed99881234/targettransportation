import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentStaff } from "@/lib/auth";
import { signOut } from "../../actions";
import CodeForm from "./CodeForm";

export default async function MfaPage() {
  await connection();
  const st = await currentStaff();
  if (!st) redirect("/admin/login/");
  if (!st.mfaPending) redirect("/admin/");
  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="text-center text-2xl font-bold">Two-step login</h1>
      <p className="mt-2 text-center text-sm text-ink/60">Open your authenticator app (Google Authenticator, Microsoft Authenticator…) and enter the 6-digit code for {st.email}.</p>
      <CodeForm />
      <form action={signOut} className="mt-4 text-center">
        <button className="text-sm text-ink/60 hover:underline">Use another account</button>
      </form>
    </div>
  );
}
