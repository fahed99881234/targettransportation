"use client";

/* eslint-disable @next/next/no-img-element -- QR code data URL */
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { changeMyPassword, confirmMfa, disableMfa, startMfa } from "../staff-actions";

const input = "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export function PasswordForm() {
  const [res, action, pending] = useActionState(changeMyPassword, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs font-medium text-ink/70">
        New password
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className={input} />
      </label>
      <label className="block text-xs font-medium text-ink/70">
        Repeat new password
        <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={input} />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light disabled:opacity-60">Change password</button>
        {res && <span className={`text-sm ${res.ok ? "text-green-700" : "text-red-700"}`}>{res.ok ? res.message : res.error}</span>}
      </div>
      <p className="text-xs text-ink/50 sm:col-span-2">At least 10 characters, with letters and numbers.</p>
    </form>
  );
}

export function MfaSetup({ on }: { on: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [setup, setSetup] = useState<{ factorId: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (on && !setup)
    return (
      <div className="space-y-3">
        <p className="text-sm text-green-800">✓ Two-step login is <b>on</b>. A code from your authenticator app is asked after the password.</p>
        <button
          disabled={pending}
          onClick={() =>
            confirm("Turn off two-step login? Your account will only be protected by the password.") &&
            start(async () => {
              const r = await disableMfa();
              setMsg(r.ok ? { ok: true, text: r.message ?? "" } : { ok: false, text: r.error });
              router.refresh();
            })
          }
          className="text-sm text-red-600 hover:underline"
        >
          Turn off
        </button>
        {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
      </div>
    );

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink/70">
        Protect the admin even if someone learns your password. Install <b>Google Authenticator</b> or <b>Microsoft Authenticator</b> on your phone, then scan the code.
      </p>
      {!setup ? (
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await startMfa();
              if (r.ok) setSetup(r);
              else setMsg({ ok: false, text: r.error });
            })
          }
          className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light disabled:opacity-60"
        >
          {pending ? "…" : "Turn on two-step login"}
        </button>
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <img src={setup.qr} alt="QR code for the authenticator app" className="h-44 w-44 rounded-lg border border-black/10 bg-white p-2" />
          <div className="min-w-[220px] flex-1 space-y-3">
            <p className="text-sm text-ink/70">1. Scan this QR code in the app.<br />2. Type the 6-digit code it shows.</p>
            <p className="text-xs text-ink/50">Can&apos;t scan? Enter this key: <code className="break-all">{setup.secret}</code></p>
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={7} placeholder="123 456" className={`${input} max-w-[180px] text-center text-lg tracking-widest`} />
            <button
              disabled={pending || code.replace(/\D/g, "").length !== 6}
              onClick={() =>
                start(async () => {
                  const r = await confirmMfa(setup.factorId, code);
                  if (r.ok) {
                    setSetup(null);
                    setMsg({ ok: true, text: r.message ?? "" });
                    router.refresh();
                  } else setMsg({ ok: false, text: r.error });
                })
              }
              className="block rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light disabled:opacity-60"
            >
              Confirm and turn on
            </button>
          </div>
        </div>
      )}
      {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
    </div>
  );
}
