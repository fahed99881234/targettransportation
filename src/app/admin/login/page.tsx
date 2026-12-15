import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase";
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
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          Supabase is not configured yet. Add the environment variables from <code>.env.example</code> and restart the site.
        </p>
      )}
    </div>
  );
}
