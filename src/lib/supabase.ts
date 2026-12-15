import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** True when the Supabase environment variables are set. */
export const hasSupabase = Boolean(url && anonKey && serviceKey);

/** Public client (anon key, no cookies): reads published content under RLS. */
export function publicDb() {
  if (!url || !anonKey) throw new Error("Supabase is not configured");
  return createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Server-only client with the service role key: bypasses RLS. Never expose to the browser. */
export function adminDb() {
  if (!url || !serviceKey) throw new Error("Supabase is not configured");
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Auth client bound to the request cookies (admin login session). */
export async function authClient() {
  if (!url || !anonKey) throw new Error("Supabase is not configured");
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are refreshed by src/proxy.ts instead.
        }
      },
    },
  });
}
