// Supabase settings, read from whichever variable names are present.
// The Vercel ↔ Supabase integration and the Supabase dashboard use different names
// (anon vs publishable key, service_role vs secret key, with or without NEXT_PUBLIC_).
// Server-only: these are read at request time, never sent to the browser.

function first(names: string[]): string | undefined {
  for (const n of names) {
    const v = process.env[n]?.trim();
    if (v) return v;
  }
  return undefined;
}

const URL_NAMES = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"];
const ANON_NAMES = [
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY",
  "SUPABASE_ANON_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
];
const SERVICE_NAMES = ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_KEY"];

export const supabaseUrl = first(URL_NAMES);
export const supabaseAnonKey = first(ANON_NAMES);
export const supabaseServiceKey = first(SERVICE_NAMES);

/** Names of the settings that are still missing (names only, never values). */
export function missingSupabaseVars(): string[] {
  const missing: string[] = [];
  if (!supabaseUrl) missing.push(URL_NAMES.join(" or "));
  if (!supabaseAnonKey) missing.push(ANON_NAMES.slice(0, 2).join(" or "));
  if (!supabaseServiceKey) missing.push(SERVICE_NAMES.slice(0, 2).join(" or "));
  return missing;
}
