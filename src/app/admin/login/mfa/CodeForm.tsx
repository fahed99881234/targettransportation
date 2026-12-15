"use client";

import { useActionState } from "react";
import { verifyLoginCode } from "../../staff-actions";

export default function CodeForm() {
  const [error, action, pending] = useActionState(verifyLoginCode, null);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl bg-white p-6 shadow-sm">
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        required
        autoFocus
        placeholder="123 456"
        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-center text-2xl tracking-[0.3em] outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
      />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button disabled={pending} className="btn-navy w-full disabled:opacity-60">{pending ? "Checking…" : "Continue"}</button>
    </form>
  );
}
