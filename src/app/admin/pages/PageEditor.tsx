"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Page } from "@/lib/content";
import { regions } from "@/lib/site";
import { deletePage, savePage, uploadImage, type PageInput } from "../actions";
import RichEditor from "./RichEditor";

const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

// FAQ answers are stored as HTML paragraphs and edited as plain text.
const answerToText = (html: string) =>
  html.replace(/<\/p>\s*<p>/g, "\n\n").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
const textToAnswer = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`)
    .join("");

type Props = { original: Page | null; initialType: "page" | "post" };

export default function PageEditor({ original, initialType }: Props) {
  const router = useRouter();
  const [p, setP] = useState<PageInput>(() => ({
    slug: original?.slug ?? "",
    type: original?.type ?? initialType,
    navTitle: original?.navTitle ?? "",
    heroTitle: original?.heroTitle ?? "",
    title: original?.title ?? "",
    heroImage: original?.heroImage ?? "",
    seoTitle: original?.seo.title ?? "",
    seoDescription: original?.seo.description ?? "",
    ogImage: original?.seo.ogImage ?? "",
    html: original?.html ?? "",
    faqs: (original?.faqs ?? []).map((f) => ({ q: f.q, a: answerToText(f.a) })),
    region: original?.region ?? "",
    menuOrder: original?.menuOrder ?? 100,
    published: original?.published ?? true,
    date: (original?.date ?? new Date().toISOString()).slice(0, 10),
  }));
  const [slugTouched, setSlugTouched] = useState(!!original);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const heroFile = useRef<HTMLInputElement>(null);

  const set = <K extends keyof PageInput>(k: K, v: PageInput[K]) => setP((x) => ({ ...x, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await savePage(original?.slug ?? null, { ...p, faqs: p.faqs.map((f) => ({ q: f.q, a: textToAnswer(f.a) })) });
    setSaving(false);
    if (!res.ok) return setMsg({ ok: false, text: res.error });
    setMsg({ ok: true, text: p.published ? "Saved and published. The live page updates within a few seconds." : "Saved as draft." });
    if (res.slug !== original?.slug) router.replace(`/admin/pages/${res.slug}/`);
    else router.refresh();
  }

  async function remove() {
    if (!original || !confirm(`Delete "/${original.slug}/" permanently? Google links to it will show "not found".`)) return;
    const res = await deletePage(original.slug);
    if (!res.ok) return setMsg({ ok: false, text: res.error });
    router.push("/admin/pages/");
  }

  async function uploadHero(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadImage(fd);
    if (res.error || !res.url) return alert(res.error ?? "Upload failed");
    set("heroImage", res.url);
  }

  const input = "mt-1 block w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";
  const label = "block text-sm font-medium text-navy";
  const card = "rounded-2xl bg-white p-5 shadow-sm";
  const seoTitleLen = (p.seoTitle || p.title).length;

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/pages/" className="text-sm text-ink/60 hover:underline">← All pages</Link>
          <h1 className="text-2xl font-bold">{original ? `Edit: ${original.navTitle || original.title}` : p.type === "post" ? "New blog post" : "New page"}</h1>
        </div>

        <div className={card}>
          <label className={label}>
            Title (main H1 heading on the page) *
            <input
              required
              className={`${input} text-base font-semibold`}
              value={p.title}
              onChange={(e) => {
                set("title", e.target.value);
                if (!slugTouched) set("slug", slugify(e.target.value));
              }}
            />
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Short name (menu, breadcrumbs)
              <input className={input} placeholder="e.g. Dammam to Riyadh Taxi" value={p.navTitle} onChange={(e) => set("navTitle", e.target.value)} />
            </label>
            <label className={label}>
              Small heading above the title
              <input className={input} placeholder="e.g. Dammam to Riyadh" value={p.heroTitle} onChange={(e) => set("heroTitle", e.target.value)} />
            </label>
          </div>
        </div>

        <div>
          <p className={`${label} mb-2`}>Page content</p>
          <RichEditor value={p.html} onChange={(html) => set("html", html)} />
        </div>

        <div className={card}>
          <div className="flex items-center justify-between">
            <p className={label}>FAQs (shown at the end, also sent to Google)</p>
            <button type="button" className="text-sm font-medium text-gold-dark hover:underline" onClick={() => set("faqs", [...p.faqs, { q: "", a: "" }])}>
              + Add question
            </button>
          </div>
          {p.faqs.length === 0 && <p className="mt-2 text-sm text-ink/50">No FAQs.</p>}
          <div className="mt-3 space-y-4">
            {p.faqs.map((f, i) => (
              <div key={i} className="rounded-xl border border-black/10 p-3">
                <input
                  className={input}
                  placeholder="Question"
                  value={f.q}
                  onChange={(e) => set("faqs", p.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                />
                <textarea
                  className={input}
                  rows={3}
                  placeholder="Answer"
                  value={f.a}
                  onChange={(e) => set("faqs", p.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                />
                <button type="button" className="mt-2 text-xs text-red-600 hover:underline" onClick={() => set("faqs", p.faqs.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <div className={card}>
          <label className="flex items-center gap-2 text-sm font-medium text-navy">
            <input type="checkbox" checked={p.published} onChange={(e) => set("published", e.target.checked)} className="h-4 w-4 accent-[#0f172a]" />
            Published (visible on the website)
          </label>
          {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
          <button disabled={saving} className="btn-gold mt-4 w-full disabled:opacity-60">{saving ? "Saving…" : "Save"}</button>
          {original?.published && (
            <a href={`/${original.slug}/`} target="_blank" className="mt-3 block text-center text-sm text-ink/60 hover:underline">View live page ↗</a>
          )}
        </div>

        <div className={`${card} space-y-4`}>
          <label className={label}>
            URL
            <div className="mt-1 flex items-center rounded-lg border border-black/10 text-sm">
              <span className="pl-3 text-ink/50">/</span>
              <input
                required
                className="w-full bg-transparent px-1 py-2 text-navy outline-none"
                value={p.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
              />
              <span className="pr-3 text-ink/50">/</span>
            </div>
            {original && p.slug !== original.slug && (
              <span className="mt-1 block text-xs text-amber-700">Changing the URL breaks old links and Google results to this page.</span>
            )}
          </label>
          <label className={label}>
            Type
            <select className={input} value={p.type} onChange={(e) => set("type", e.target.value as PageInput["type"])}>
              <option value="page">Page (service / route)</option>
              <option value="post">Blog post</option>
            </select>
          </label>
          {p.type === "page" ? (
            <>
              <label className={label}>
                Show in Services menu under
                <select className={input} value={p.region} onChange={(e) => set("region", e.target.value)}>
                  <option value="">Not in menu</option>
                  {regions.map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
              <label className={label}>
                Menu order (smaller = higher)
                <input type="number" className={input} value={p.menuOrder} onChange={(e) => set("menuOrder", Number(e.target.value))} />
              </label>
            </>
          ) : (
            <label className={label}>
              Publish date
              <input type="date" className={input} value={p.date} onChange={(e) => set("date", e.target.value)} />
            </label>
          )}
        </div>

        <div className={`${card} space-y-3`}>
          <p className={label}>Banner image</p>
          {p.heroImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.heroImage} alt="" className="aspect-video w-full rounded-lg object-cover" />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => heroFile.current?.click()} className="rounded-lg border border-black/10 px-3 py-1.5 text-sm hover:bg-cream">Upload</button>
            {p.heroImage && <button type="button" onClick={() => set("heroImage", "")} className="text-sm text-red-600 hover:underline">Remove</button>}
          </div>
          <input ref={heroFile} type="file" accept="image/*" hidden onChange={uploadHero} />
          <input className={input} placeholder="or paste image URL" value={p.heroImage} onChange={(e) => set("heroImage", e.target.value)} />
        </div>

        <div className={`${card} space-y-3`}>
          <p className={label}>Google (SEO)</p>
          <label className="block text-xs font-medium text-ink/70">
            SEO title <span className={seoTitleLen > 60 ? "text-amber-700" : ""}>({seoTitleLen}/60)</span>
            <input className={input} placeholder={p.title} value={p.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} />
          </label>
          <label className="block text-xs font-medium text-ink/70">
            Meta description <span className={p.seoDescription.length > 160 ? "text-amber-700" : ""}>({p.seoDescription.length}/160)</span>
            <textarea rows={3} className={input} value={p.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} />
          </label>
          <div className="rounded-lg border border-black/5 p-3">
            <p className="text-xs text-green-700">targettransportation.co › {p.slug || "…"}</p>
            <p className="truncate text-[15px] text-[#1a0dab]">{p.seoTitle || p.title || "Page title"}</p>
            <p className="line-clamp-2 text-xs text-ink/70">{p.seoDescription || "Add a meta description to control what Google shows."}</p>
          </div>
        </div>

        {original && (
          <button type="button" onClick={remove} className="w-full text-center text-sm text-red-600 hover:underline">
            Delete this page
          </button>
        )}
      </aside>
    </form>
  );
}
