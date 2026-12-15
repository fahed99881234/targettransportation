"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import SignaturePad from "@/components/SignaturePad";
import { uploadImage } from "../actions";

/** Company signature or stamp: draw it, or upload a photo/scan. Submitted as a hidden field. */
export default function SignatureField({ name, label, defaultValue, allowDraw = true }: { name: string; label: string; defaultValue: string; allowDraw?: boolean }) {
  const [value, setValue] = useState(defaultValue);
  const [mode, setMode] = useState<"view" | "draw">("view");
  const [drawn, setDrawn] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      <span className="block text-xs font-medium text-ink/70">{label}</span>
      {mode === "view" ? (
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <div className="flex h-24 w-56 items-center justify-center rounded-lg border border-black/10 bg-white p-2">
            {value ? <img src={value} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-ink/40">None</span>}
          </div>
          <div className="flex flex-col items-start gap-1.5 text-xs">
            {allowDraw && (
              <button type="button" onClick={() => setMode("draw")} className="rounded-lg border border-black/10 px-3 py-1.5 text-navy hover:bg-cream">
                ✍ Draw by hand
              </button>
            )}
            <label className="cursor-pointer rounded-lg border border-black/10 px-3 py-1.5 text-navy hover:bg-cream">
              {busy ? "Uploading…" : "Upload image (PNG)"}
              <input
                type="file"
                accept="image/png,image/webp,image/jpeg"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setBusy(true);
                  setErr("");
                  const fd = new FormData();
                  fd.append("file", f);
                  const r = await uploadImage(fd);
                  setBusy(false);
                  if (r.url) setValue(r.url);
                  else setErr(r.error ?? "Upload failed");
                }}
              />
            </label>
            {value && (
              <button type="button" onClick={() => setValue("")} className="text-red-600 hover:underline">
                Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-1 max-w-md">
          <SignaturePad onChange={setDrawn} hint="Sign here with mouse or finger" />
          <div className="mt-2 flex gap-2 text-xs">
            <button
              type="button"
              disabled={!drawn}
              onClick={() => {
                setValue(drawn);
                setMode("view");
              }}
              className="rounded-lg bg-navy px-3 py-1.5 font-medium text-white disabled:opacity-40"
            >
              Use this signature
            </button>
            <button type="button" onClick={() => setMode("view")} className="rounded-lg border border-black/10 px-3 py-1.5 text-navy">
              Cancel
            </button>
          </div>
        </div>
      )}
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
      <p className="mt-1 text-xs text-ink/50">Remember to press “Save settings” below.</p>
    </div>
  );
}
