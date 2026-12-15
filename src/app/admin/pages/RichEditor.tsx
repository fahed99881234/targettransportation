"use client";

import { useEffect, useRef, useState } from "react";
import { uploadImage } from "../actions";

type Props = { value: string; onChange: (html: string) => void };
type Tool = { label: string; title: string; command: string; arg?: string };

const TOOLS: Tool[] = [
  { label: "H2", title: "Section heading", command: "formatBlock", arg: "<h2>" },
  { label: "H3", title: "Sub heading", command: "formatBlock", arg: "<h3>" },
  { label: "¶", title: "Paragraph", command: "formatBlock", arg: "<p>" },
  { label: "B", title: "Bold", command: "bold" },
  { label: "I", title: "Italic", command: "italic" },
  { label: "• List", title: "Bullet list", command: "insertUnorderedList" },
  { label: "1. List", title: "Numbered list", command: "insertOrderedList" },
  { label: "Link", title: "Add link", command: "createLink" },
  { label: "Unlink", title: "Remove link", command: "unlink" },
  { label: "Clear", title: "Clear formatting", command: "removeFormat" },
  { label: "↶", title: "Undo", command: "undo" },
  { label: "↷", title: "Redo", command: "redo" },
];

/** Simple WYSIWYG editor (contentEditable) with an HTML source view. */
export default function RichEditor({ value, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState(false);
  const [busy, setBusy] = useState(false);

  // Load the initial HTML once (and when switching back from source view).
  useEffect(() => {
    if (!source && ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const sync = () => ref.current && onChange(ref.current.innerHTML);
  const cmd = (name: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(name, false, arg);
    sync();
  };

  async function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadImage(fd);
    setBusy(false);
    if (res.error || !res.url) return alert(res.error ?? "Upload failed");
    const alt = prompt("Describe the image (alt text, good for Google):", file.name.replace(/\.[a-z]+$/i, "").replace(/[-_]+/g, " ")) ?? "";
    cmd("insertHTML", `<img src="${res.url}" alt="${alt.replace(/"/g, "&quot;")}" loading="lazy">`);
  }

  function run(t: Tool) {
    if (t.command === "createLink") {
      const url = prompt("Link URL (e.g. /contact/ or https://…):");
      if (url) cmd("createLink", url);
    } else cmd(t.command, t.arg);
  }

  const btn = "rounded-md px-2.5 py-1.5 text-sm font-medium text-navy hover:bg-cream disabled:opacity-40";

  return (
    <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-black/10 bg-white p-2">
        {TOOLS.map((t) => (
          <button key={t.label} type="button" title={t.title} disabled={source} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t)} className={btn}>
            {t.label}
          </button>
        ))}
        <button type="button" disabled={source || busy} onClick={() => fileRef.current?.click()} className={btn}>
          {busy ? "Uploading…" : "🖼 Image"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onImage} />
        <button type="button" onClick={() => setSource((s) => !s)} className={`${btn} ml-auto border border-black/10`}>
          {source ? "Visual editor" : "HTML"}
        </button>
      </div>
      {source ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="block h-[520px] w-full p-4 font-mono text-xs text-navy outline-none"
          spellCheck={false}
        />
      ) : (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          onInput={sync}
          onBlur={sync}
          className="prose-content min-h-[520px] max-w-none p-6 outline-none"
        />
      )}
    </div>
  );
}
