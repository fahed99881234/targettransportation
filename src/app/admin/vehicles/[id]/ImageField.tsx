"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { uploadImage } from "../../actions";

/** Image URL field with an upload button (uses the existing media bucket). */
export default function ImageField({ name, defaultValue, label = "Photo" }: { name: string; defaultValue: string; label?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div>
      <span className="block text-xs font-medium text-ink/70">{label}</span>
      <div className="mt-1 flex items-start gap-3">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
          {url ? <img src={url} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-ink/40">None</span>}
        </div>
        <div className="flex-1">
          <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" className="block w-full rounded-lg border border-black/10 px-3 py-2 text-sm" />
          <label className="mt-2 inline-block cursor-pointer rounded-lg border border-black/10 px-3 py-1.5 text-xs text-navy hover:bg-cream">
            {busy ? "Uploading…" : "Upload image"}
            <input
              type="file"
              accept="image/*"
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
                if (r.url) setUrl(r.url);
                else setErr(r.error ?? "Upload failed");
              }}
            />
          </label>
          {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
        </div>
      </div>
    </div>
  );
}
