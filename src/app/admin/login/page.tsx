import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase";
import { missingSupabaseVars } from "@/lib/supabase-env";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  await connection();
  if (await currentAdmin()) redirect("/admin/bookings/");
  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="text-center text-2xl font-bold">Admin login</h1>
      {hasSupabase ? (
        <LoginForm />
      ) : (
        <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          <p>Supabase is not configured on this deployment. Missing:</p>
          <ul className="mt-2 list-disc ps-5">
            {missingSupabaseVars().map((m) => (
              <li key={m}><code>{m}</code></li>
            ))}
          </ul>
          <p className="mt-2">Add them in Vercel → Settings → Environment Variables (Production), then redeploy.</p>
        </div>
      )}
    </div>
  );
}
